import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../components/Nav'
import AddItem from '../components/AddItem'
import MusicServices from '../components/MusicServices'
import { api } from '../lib/api'

const types = {
  outfit: 'Closet', music: 'Music', live: 'Live photo', movies: 'Movies', prompts: 'Prompts',
  books: 'Books', places: 'Favourite places', gallery: 'Food & travel', social: 'Social posts', poke: 'Custom poke'
}

export default function Profile({ toast }) {
  const router = useRouter()
  const [data, setData] = useState(null)
  const [adding, setAdding] = useState(null)

  const load = () => api('/profile').then(setData).catch(error => toast(error.message))

  useEffect(() => {
    load()
    const result = new URLSearchParams(window.location.search).get('music')
    if (result) toast(result === 'ok' ? 'Your music is connected' : 'The music service did not connect. Please try again')
  }, [])

  if (!data) return <Nav />
  const { profile, blocks, completeness, age } = data

  async function run(path, method, body) {
    try {
      await api(path, method, body)
      load()
    } catch (error) {
      toast(error.message)
    }
  }

  function saved({ completeness: now }) {
    setAdding(null)
    toast(now.active && !completeness.active ? 'Discovery is open' : 'Added to your profile')
    load()
  }

  return (
    <>
      <Nav />
      <h1>{profile.firstName ? `${profile.firstName}, ${age}` : 'Profile'}</h1>
      <p>{profile.city}</p>
      <button onClick={() => router.push('/onboarding')}>Edit details</button>
      <div className="box">
        <h2>Profile {completeness.score}% complete</h2>
        <progress max="100" value={completeness.score}></progress>
        {completeness.missing.length > 0 && <p>Missing details: {completeness.missing.join(', ')}</p>}
        {completeness.active
          ? <p>Discovery is open. <button onClick={() => router.push('/discover')}>Start discovering</button></p>
          : <p>Reach {completeness.needed}% to open discovery. Try adding: {completeness.suggestions.map(type => types[type]).join(', ')}.</p>}
      </div>

      {Object.keys(types).map(type => {
        const block = blocks.find(item => item.type === type)
        return (
          <div key={type} className="box">
            <h2>{types[type]}</h2>
            {block?.items.map(item => (
              <div key={item._id} className="item">
                {(item.image || item.entities[0]?.image) && <img src={item.image || item.entities[0].image} alt="" />}
                {item.backImage && <img src={item.backImage} alt="" />}
                <span>{item.entities[0]?.title || item.text || item.transcript || item.url || item.tags.join(', ') || 'Item'}<small>{item.entities[0]?.creator || item.prompt}</small></span>
                <button onClick={() => run(`/blocks/${type}/items/${item._id}`, 'DELETE')}>Remove</button>
              </div>
            ))}
            {adding === type
              ? <AddItem type={type} onClose={() => setAdding(null)} onSaved={saved} toast={toast} />
              : <button onClick={() => type === 'outfit' ? router.push('/closet') : setAdding(type)}>{type === 'outfit' ? 'Open closet' : 'Add'}</button>}
            {block?.items.length > 0 && <>
              <label><input type="checkbox" checked={block.visible} onChange={e => run(`/blocks/${type}`, 'PUT', { visible: e.target.checked })} /> Visible </label>
              <label><input type="checkbox" checked={block.anonymous} onChange={e => run(`/blocks/${type}`, 'PUT', { anonymous: e.target.checked })} /> Use in Incognito</label>
            </>}
          </div>
        )
      })}
      <MusicServices onChange={load} toast={toast} />
    </>
  )
}
