import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Closet from './Closet'
import Table from './Table'
import { api } from '../lib/api'
import { percent } from '../lib/format'

const names = { outfit: 'Closet', music: 'Music', live: 'Live photo', movies: 'Movies', prompts: 'Prompts', books: 'Books', places: 'Places', gallery: 'Food & travel', social: 'Social posts', poke: 'Poke' }
const words = { compatibility: 'Compatibility', relevance: 'Matches what you like lately', quality: 'Complete profile', activity: 'Recently active', sameIntent: 'Looking for the same', likedYou: 'Liked you', alreadySeen: 'Seen this week', diversity: 'Too similar to others' }

export default function PersonView({ person, onPass, toast }) {
  const router = useRouter()
  const [liked, setLiked] = useState({})
  const [compose, setCompose] = useState(null)
  const [text, setText] = useState('')
  const [match, setMatch] = useState(null)
  const [skipped, setSkipped] = useState([])
  const busy = useRef(false)
  const page = useRef(null)

  useEffect(() => {
    const start = Date.now()
    const seen = {}
    const opened = {}
    const close = id => {
      if (opened[id]) seen[id] = (seen[id] || 0) + Date.now() - opened[id]
      delete opened[id]
    }
    const watcher = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) opened[target.dataset.block] = Date.now()
      else close(target.dataset.block)
    }), { threshold: 0.6 })
    page.current.querySelectorAll('[data-block]').forEach(section => watcher.observe(section))
    return () => {
      watcher.disconnect()
      Object.keys(opened).forEach(close)
      const report = (time, blockId) => time > 2000 && api('/interactions', 'POST', { toUserId: person.userId, action: 'dwell', dwellTime: Math.round(time / 1000), blockId }).catch(() => {})
      report(Date.now() - start)
      Object.keys(seen).forEach(id => report(seen[id], id))
    }
  }, [person.userId])

  async function send(action, block, item, message) {
    if (busy.current) return
    busy.current = true
    try {
      const data = await api('/interactions', 'POST', { toUserId: person.userId, action, blockId: block?._id, itemId: item?._id, message })
      setCompose(null)
      setText('')
      if (data.match) setMatch(data.match)
      else toast({ like: 'Liked', poke: 'Poked', skip: block ? 'Noted' : 'Passed' }[action] || 'Sent')
      return data
    } catch (error) {
      toast(error.message)
    } finally {
      busy.current = false
    }
  }

  async function like(block, item) {
    const key = item?._id || block?._id || 'profile'
    if (!liked[key]) {
      const data = await send('like', block, item)
      if (data) setLiked({ ...liked, [key]: data.interaction._id })
      return
    }
    try {
      await api(`/interactions/${liked[key]}/undo`, 'POST')
      setLiked({ ...liked, [key]: null })
    } catch (error) {
      toast(error.message)
    }
  }

  async function skipItem(block, item) {
    if (await send('skip', block, item)) setSkipped([...skipped, item._id])
  }

  async function pass() {
    const data = await send('skip')
    if (data) onPass(data.interaction._id)
  }

  const itemName = item => item.entities[0]?.title || item.text || item.transcript || item.prompt || item.tags.join(', ') || 'Photo'
  const facts = [
    person.genderDetail || person.gender, person.pronouns?.join('/'), person.height && `${person.height} cm`, person.sexuality, person.job,
    person.hometown && `From ${person.hometown}`, person.intent, person.relationshipType, person.religion?.join(', '),
    person.ethnicityDetail || person.ethnicity?.join(', '), person.interestedIn && `Wants to meet ${person.interestedIn.join(', ')}`
  ].filter(Boolean)

  if (match) {
    return (
      <div className="box">
        <h2>It's a match with {person.firstName}!</h2>
        <button onClick={() => router.push(`/chat/${match._id}`)}>Open chat</button>
        <button onClick={() => onPass()}>Continue</button>
      </div>
    )
  }

  const composer = (
    <form className="box" onSubmit={e => { e.preventDefault(); send(compose?.action, compose?.block, compose?.item, text) }}>
      <label className="field">Action
        <select value={compose?.action} onChange={e => setCompose({ ...compose, action: e.target.value })}>
          {compose?.action === 'poke' ? <option value="poke">Poke</option> : <>
            <option value="comment">Comment</option>
            <option value="message">Message</option>
            <option value="double_like">Double like</option>
          </>}
        </select>
      </label>
      <label className="field">Text<input autoFocus maxLength={1000} value={text} onChange={e => setText(e.target.value)} /></label>
      <button>Send</button>
      <button type="button" onClick={() => setCompose(null)}>Cancel</button>
    </form>
  )

  return (
    <div ref={page}>
      <div className="box">
        <h2>{person.firstName}, {person.age}</h2>
        <p>{[person.city, person.distance && `${person.distance} km away`, person.affinity !== undefined && `${person.affinity}% compatible`].filter(Boolean).join(' · ')}</p>
        <p>{facts.join(' · ')}</p>
        <button onClick={pass}>Pass</button>
        <button className="main" onClick={() => like()}>{liked.profile ? 'Undo like' : 'Like profile'}</button>
        <button onClick={() => setCompose({ action: 'message' })}>Message</button>
        {person.why && (
          <details>
            <summary>Why this person?</summary>
            <p>{person.why.surprise ? 'A random surprise, to show you something new.' : 'Picked by the ranking.'}</p>
            <p>In common: {person.why.shared.join(', ') || 'nothing exact yet'}</p>
            <Table head={['Compatibility', 'Score']} rows={[['Exact overlap', percent(person.why.exact)], ['Semantic similarity', percent(person.why.semantic)], ['Behavioural similarity', percent(person.why.behavioural)]]} />
            <Table head={['Ranking points', '']} rows={Object.entries(person.why.ranking).map(([name, value]) => [words[name], value.toFixed(3)])} />
          </details>
        )}
        {compose && !compose.block && composer}
      </div>
      {person.blocks.map(block => (
        <div key={block._id} className="box" data-block={block._id}>
          <h2>{names[block.type]}</h2>
          {block.type === 'outfit' && block.items.some(item => item.cutout) && <Closet pieces={block.items.filter(item => item.cutout)} />}
          {block.items.map(item => (
            <div key={item._id} className="item">
              {(item.image || item.entities[0]?.image) && <img src={item.image || item.entities[0].image} alt="" />}
              {item.backImage && <img src={item.backImage} alt="" />}
              <span>
                {item.url || item.entities[0]?.url ? <a href={item.url || item.entities[0].url} target="_blank" rel="noreferrer">{item.url ? `${item.platform} post` : itemName(item)}</a> : itemName(item)}
                <small>{item.prompt || item.entities[0]?.creator || item.tags.join(', ')}</small>
                {item.audio && <audio controls src={item.audio} />}
              </span>
              {block.type === 'poke'
                ? <button onClick={() => setCompose({ block, item, action: 'poke' })}>Poke</button>
                : <>
                    <button onClick={() => like(block, item)}>{liked[item._id] ? 'Undo like' : 'Like'}</button>
                    <button onClick={() => setCompose({ block, item, action: 'comment' })}>Write</button>
                    <button disabled={skipped.includes(item._id)} onClick={() => skipItem(block, item)}>Not for me</button>
                  </>}
              {compose?.item === item && composer}
            </div>
          ))}
          {block.type !== 'poke' && <button onClick={() => like(block)}>{liked[block._id] ? 'Undo section like' : 'Like whole section'}</button>}
        </div>
      ))}
    </div>
  )
}
