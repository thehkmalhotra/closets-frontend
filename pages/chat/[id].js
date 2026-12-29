import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../../components/Nav'
import { api } from '../../lib/api'

const reasons = ['Spam or fake profile', 'Rude or harassing', 'Inappropriate content', 'Under 18', 'Something else']

export default function Chat({ toast }) {
  const router = useRouter()
  const { id } = router.query
  const [chat, setChat] = useState(null)
  const [text, setText] = useState('')
  const [reason, setReason] = useState(reasons[0])
  const list = useRef(null)
  const count = chat?.messages.length

  const load = () => api(`/matches/${id}`).then(setChat).catch(error => {
    toast(error.message)
    if (error.message.includes('not available')) router.push('/messages')
  })

  useEffect(() => {
    if (!id) return
    load()
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [id])

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [count])

  async function send(file) {
    if (!file && !text.trim()) return
    const form = new FormData()
    if (file) form.append('file', file)
    else form.append('text', text)
    try {
      await api(`/matches/${id}/messages`, 'POST', form)
      if (!file) setText('')
      load()
    } catch (error) {
      toast(error.message)
    }
  }

  async function run(path, method, body, message) {
    try {
      await api(path, method, body)
      toast(message)
      router.push('/messages')
    } catch (error) {
      toast(error.message)
    }
  }

  if (!chat) return null
  const { person, messages } = chat
  const time = date => new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const status = message => message.readAt ? ' · Read' : message.deliveredAt ? ' · Delivered' : ' · Sent'

  return (
    <>
      <Nav />
      <h1>{person.firstName} <small>{person.online ? 'Online' : 'Offline'}</small></h1>
      <p>{chat.context?.type ? `Started with ${chat.context.type}: ${chat.context.title}` : 'You matched'}</p>
      <div className="chat" ref={list}>
        {messages.map(message => {
          const mine = message.from !== person.userId
          return (
            <p key={message._id} className={mine ? 'mine' : ''}>
              {message.context?.type && <small>{message.context.type} · {message.context.title}</small>}
              {message.image && <img src={message.image} alt="Shared" />}
              {message.text}
              <small>{time(message.createdAt)}{mine && status(message)}</small>
            </p>
          )
        })}
      </div>
      <form onSubmit={e => { e.preventDefault(); send() }}>
        <label className="field">Your message<input autoComplete="off" maxLength={1000} value={text} onChange={e => setText(e.target.value)} /></label>
        <button>Send</button>
        <label>Send a photo <input type="file" accept="image/*" onChange={e => { send(e.target.files[0]); e.target.value = '' }} /></label>
      </form>
      <div className="box">
        <button onClick={() => router.push(`/user/${person.userId}`)}>View profile</button>
        <button onClick={() => run(`/matches/${id}/archive`, 'PUT', { archived: true }, 'Archived')}>Archive</button>
        <button onClick={() => run(`/matches/${id}/unmatch`, 'POST', undefined, 'Unmatched')}>Unmatch</button>
        <button onClick={() => run('/safety/block', 'POST', { userId: person.userId }, 'Blocked')}>Block</button>
        <br />
        <select aria-label="Report reason" value={reason} onChange={e => setReason(e.target.value)}>{reasons.map(item => <option key={item}>{item}</option>)}</select>
        <button onClick={() => run('/safety/report', 'POST', { userId: person.userId, reason }, 'Thank you. We will look into it')}>Report</button>
      </div>
    </>
  )
}
