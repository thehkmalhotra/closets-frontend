import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { api, goNext } from '../lib/api'

export default function Welcome({ toast }) {
  const router = useRouter()

  useEffect(() => {
    if (window.location.search.includes('error')) toast('That login did not work. Please try again')
    api('/auth/me').then(status => status.loggedIn && goNext(status)).catch(error => toast(error.message))
  }, [])

  const social = provider => { window.location.href = `/api/auth/${provider}` }

  return (
    <>
      <h1>Closets test app</h1>
      <p>Sign up as yourself, or log in as a demo person like lea@demo.local. The code is always 000000.</p>
      <button className="main" onClick={() => router.push('/signup')}>Sign up with phone</button>
      <button onClick={() => social('google')}>Google</button>
      <button onClick={() => social('apple')}>Apple</button>
      <button onClick={() => router.push('/login')}>Log in</button>
      <p><a href="/admin">Admin panel</a></p>
    </>
  )
}
