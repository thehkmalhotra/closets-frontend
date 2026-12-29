import { useEffect, useState } from 'react'
import Link from 'next/link'
import Nav from '../components/Nav'
import { api } from '../lib/api'
import { timeAgo } from '../lib/format'

export default function Alerts({ toast }) {
  const [list, setList] = useState(null)

  useEffect(() => {
    api('/notifications').then(data => {
      setList(data.list)
      return api('/notifications/read', 'PUT')
    }).catch(error => toast(error.message))
  }, [])

  return (
    <>
      <Nav />
      <h1>Alerts</h1>
      {list?.map(item => (
        <div key={item._id} className="item">
          <span>{item.read ? item.text : <b>{item.text}</b>}<small>{timeAgo(item.createdAt)}</small></span>
          {item.link && <Link href={item.link}>Open</Link>}
        </div>
      ))}
      {list?.length === 0 && <p>Likes, matches, messages and unlocks will show up here.</p>}
    </>
  )
}
