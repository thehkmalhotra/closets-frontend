import { useState } from 'react'
import { api, goNext } from '../lib/api'

export default function ContactForm({ type, title, sendPath, verifyPath, onBack, toast }) {
  const [country, setCountry] = useState('+91')
  const [value, setValue] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(null)
  const contact = type === 'phone' ? '+' + country.replace(/[^0-9]/g, '') + value.replace(/[^0-9]/g, '').replace(/^0/, '') : value.trim()

  async function send(e) {
    e.preventDefault()
    try {
      setSent(await api(sendPath, 'POST', { contact }))
    } catch (error) {
      toast(error.message)
    }
  }

  async function verify(e) {
    e.preventDefault()
    try {
      const status = await api(verifyPath, 'POST', { contact, code })
      setSent(null)
      setValue('')
      setCode('')
      goNext(status)
    } catch (error) {
      toast(error.message)
    }
  }

  if (sent) {
    return (
      <form onSubmit={verify}>
        <h1>Enter the code</h1>
        <p>Sent to {contact}.{sent.testCode && <> Test code: <b>{sent.testCode}</b></>}</p>
        <label className="field">Code<input inputMode="numeric" maxLength={6} autoFocus value={code} onChange={e => setCode(e.target.value)} required /></label>
        <button className="main">Verify</button>
        <button type="button" onClick={() => setSent(null)}>Back</button>
      </form>
    )
  }

  return (
    <form onSubmit={send}>
      <h1>{title}</h1>
      {type === 'phone' && <label className="field">Country code<input value={country} onChange={e => setCountry(e.target.value)} required /></label>}
      <label className="field">{{ phone: 'Phone number', email: 'Email', any: 'Email, or phone with country code' }[type]}
        <input type={type === 'email' ? 'email' : 'text'} value={value} onChange={e => setValue(e.target.value)} required />
      </label>
      <button className="main">Send code</button>
      <button type="button" onClick={onBack}>Back</button>
    </form>
  )
}
