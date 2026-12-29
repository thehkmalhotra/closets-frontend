import { useState } from 'react'
import { useRouter } from 'next/router'
import { api, goNext } from '../lib/api'

export default function TestLogin({ toast }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const provider = router.query.provider === 'apple' ? 'apple' : 'google'

  async function submit(e) {
    e.preventDefault()
    try {
      goNext(await api(`/auth/test/${provider}`, 'POST', { email }))
    } catch (error) {
      toast(error.message)
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>Test {provider === 'apple' ? 'Apple' : 'Google'} login</h1>
      <label className="field">Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <button>Continue</button>
      <button type="button" onClick={() => router.push('/')}>Back</button>
    </form>
  )
}
