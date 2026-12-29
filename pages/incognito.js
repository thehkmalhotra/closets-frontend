import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../components/Nav'
import { api } from '../lib/api'

const categories = ['All', 'Music', 'Movies', 'Books', 'Fashion', 'Food', 'Travel', 'Places']

export default function Incognito({ toast }) {
  const router = useRouter()
  const [cards, setCards] = useState(null)
  const [category, setCategory] = useState('All')
  const [unlocks, setUnlocks] = useState({ unlocked: 0, revealsLeft: 0 })
  const [reveal, setReveal] = useState(null)
  const [loaded, setLoaded] = useState(0)

  const loadUnlocks = () => api('/incognito/unlocks').then(setUnlocks).catch(() => {})
  const load = () => api('/incognito' + (category === 'All' ? '' : `?category=${category}`)).then(list => {
    setCards(list)
    setLoaded(Date.now())
  }).catch(error => {
    toast(error.message)
    if (error.message.startsWith('Complete')) router.push('/profile')
  })

  useEffect(() => { load() }, [category])
  useEffect(() => { loadUnlocks() }, [])

  useEffect(() => {
    const opened = {}
    const report = id => {
      const dwellTime = Math.round((Date.now() - opened[id]) / 1000)
      delete opened[id]
      if (dwellTime > 2) api(`/incognito/cards/${id}`, 'POST', { action: 'dwell', dwellTime }).catch(() => {})
    }
    const watcher = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) opened[target.dataset.card] = Date.now()
      else if (opened[target.dataset.card]) report(target.dataset.card)
    }), { threshold: 0.9 })
    document.querySelectorAll('[data-card]').forEach(card => watcher.observe(card))
    return () => {
      watcher.disconnect()
      Object.keys(opened).forEach(report)
    }
  }, [loaded])

  async function act(card, action) {
    try {
      const { state } = await api(`/incognito/cards/${card._id}`, 'POST', { action })
      setCards(old => action === 'skip' ? old.filter(item => item._id !== card._id) : old.map(item => item._id === card._id ? { ...item, state } : item))
      loadUnlocks()
    } catch (error) {
      toast(error.message)
    }
  }

  async function revealMatch() {
    try {
      setReveal(await api('/incognito/reveal', 'POST'))
      loadUnlocks()
    } catch (error) {
      toast(error.message)
    }
  }

  return (
    <>
      <Nav />
      <h1>Incognito</h1>
      <p>Like things without seeing who added them. When you share enough with someone, a match unlocks.</p>
      <div className="box">
        <h2>{unlocks.unlocked} {unlocks.unlocked === 1 ? 'match' : 'matches'} unlocked</h2>
        <button disabled={!unlocks.unlocked} onClick={revealMatch}>Reveal one ({unlocks.revealsLeft} left this week)</button>
        {reveal && (
          <div className="item">
            <span>{reveal.firstName}, {reveal.age}<small>You both like: {reveal.shared.map(item => item.title).join(', ')}</small></span>
            <button onClick={() => router.push(`/user/${reveal.userId}`)}>View profile</button>
          </div>
        )}
      </div>
      <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(name => <option key={name}>{name}</option>)}</select>
      <button onClick={load}>Load more</button>
      {cards?.map(card => (
        <div key={card._id} className="item" data-card={card._id}>
          {card.image && <img src={card.image} alt="" />}
          <span>{card.title}<small>{card.category}{card.subtitle && ` · ${card.subtitle}`}</small></span>
          {card.state === 'liked'
            ? <button onClick={() => act(card, 'undo')}>Undo like</button>
            : <><button onClick={() => act(card, 'like')}>Like</button><button onClick={() => act(card, 'skip')}>Skip</button></>}
        </div>
      ))}
      {cards?.length === 0 && <p>Nothing new here.</p>}
    </>
  )
}
