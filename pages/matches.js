import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../components/Nav'
import { api } from '../lib/api'

const words = { like: 'liked you', double_like: 'double liked you', comment: 'commented', message: 'wrote to you', poke: 'poked you' }

export default function Matches({ toast }) {
  const router = useRouter()
  const [likes, setLikes] = useState(null)
  const [matches, setMatches] = useState([])
  const [sent, setSent] = useState([])

  function load() {
    api('/interactions/incoming').then(setLikes).catch(error => toast(error.message))
    api('/interactions/sent').then(setSent).catch(() => {})
    api('/matches').then(setMatches).catch(() => {})
  }

  useEffect(() => {
    load()
    api('/notifications/read', 'PUT').catch(() => {})
  }, [])

  async function run(path, body, message) {
    try {
      const data = await api(path, 'POST', body)
      toast(data.match ? "It's a match!" : message)
      load()
    } catch (error) {
      toast(error.message)
    }
  }

  return (
    <>
      <Nav />
      <h1>Matches</h1>
      {matches.map(match => (
        <div key={match._id} className="item">
          <span>{match.person.firstName}</span>
          <button onClick={() => router.push(`/chat/${match._id}`)}>Open chat</button>
        </div>
      ))}
      {!matches.length && <p>No matches yet.</p>}

      <h1>People who liked you</h1>
      {likes?.map(({ person, interactions }) => (
        <div key={person.userId} className="item">
          {person.image && <img src={person.image} alt="" />}
          <span>{person.firstName}, {person.age}
            {interactions.map(({ _id, action, message, context }) => <small key={_id}>{words[action]}{context?.type && ` · ${context.type}: ${context.title}`}{message && ` · “${message}”`}</small>)}
          </span>
          <button onClick={() => router.push(`/user/${person.userId}`)}>View</button>
          <button onClick={() => run('/interactions', { toUserId: person.userId, action: 'like' }, 'Liked')}>Like back</button>
          <button onClick={() => run(`/interactions/${interactions[0]._id}/reject`, undefined, 'Dismissed')}>Dismiss</button>
        </div>
      ))}
      {likes?.length === 0 && <p>No one new yet.</p>}

      <h1>Sent by you</h1>
      {sent.map(item => (
        <div key={item._id} className="item">
          <span>{item.firstName}<small>{item.action.replace('_', ' ')}{item.context?.type && ` · ${item.context.type}: ${item.context.title}`}{item.message && ` · “${item.message}”`}</small></span>
          <button onClick={() => run(`/interactions/${item._id}/undo`, undefined, 'Undone')}>Undo</button>
        </div>
      ))}
      {!sent.length && <p>Nothing waiting.</p>}
    </>
  )
}
