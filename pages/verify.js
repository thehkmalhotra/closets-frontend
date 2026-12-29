import { useEffect, useState } from 'react'
import ContactForm from '../components/ContactForm'
import { api, goNext } from '../lib/api'
import { useRouter } from 'next/router'

export default function Verify({ toast }) {
  const router = useRouter()
  const [missing, setMissing] = useState(null)

  useEffect(() => {
    api('/auth/me').then(status => {
      if (!status.loggedIn) router.push('/')
      else if (status.missing) setMissing(status.missing)
      else goNext(status)
    }).catch(error => toast(error.message))
  }, [])

  async function cancel() {
    await api('/auth/logout', 'POST').catch(() => {})
    router.push('/')
  }

  if (!missing) return null
  const title = missing === 'email' ? 'Verify your email' : 'Verify your phone number'
  return <ContactForm type={missing} title={title} sendPath="/auth/contact" verifyPath="/auth/contact/verify" onBack={cancel} toast={toast} />
}
