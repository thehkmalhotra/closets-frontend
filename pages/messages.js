import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../components/Nav'
import { api } from '../lib/api'
import { timeAgo } from '../lib/format'

export default function Messages({ toast }) {
  const router = useRouter()
  const [chats, setChats] = useState(null)
  const [search, setSearch] = useState('')
  const [archived, setArchived] = useState(false)

  useEffect(() => {
    const load = () => api('/matches').then(setChats).catch(error => toast(error.message))
    load()
    api('/notifications/read', 'PUT').catch(() => {})
    const timer = setInterval(load, 10000)
    return () => clearInterval(timer)
  }, [])

  const shown = (chats || []).filter(chat => chat.archived === archived && chat.person.firstName.toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <Nav />
      <h1>Messages</h1>
      <input placeholder="Search" value={search} onChange={e => setSearch(e.target.value)} />
      <button onClick={() => setArchived(!archived)}>{archived ? 'Show active' : 'Show archived'}</button>
      {shown.map(chat => (
        <div key={chat._id} className="item">
          <span><b>{chat.person.firstName}</b> {chat.unread > 0 && `(${chat.unread} new)`}<small>{chat.lastMessage || 'No messages yet'} · {timeAgo(chat.lastMessageAt)}</small></span>
          <button onClick={() => router.push(`/chat/${chat._id}`)}>Open</button>
        </div>
      ))}
      {chats && !shown.length && <p>No conversations here yet.</p>}
    </>
  )
}
