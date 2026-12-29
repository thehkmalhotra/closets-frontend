import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'

const links = [['Discover', '/discover'], ['Incognito', '/incognito'], ['Matches', '/matches'], ['Messages', '/messages'], ['Alerts', '/alerts'], ['Profile', '/profile'], ['Closet', '/closet'], ['Settings', '/settings']]

export default function Nav() {
  const { pathname } = useRouter()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    api('/notifications').then(data => setUnread(data.unread)).catch(() => {})
  }, [pathname])

  return (
    <nav>
      {links.map(([name, href]) => <Link key={href} href={href} className={pathname === href ? 'on' : ''}>{name}{href === '/alerts' && pathname !== href && unread > 0 && ` (${unread})`}</Link>)}
    </nav>
  )
}
