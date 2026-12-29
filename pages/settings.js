import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../components/Nav'
import { api } from '../lib/api'

const visibility = { lastName: 'Last name', gender: 'Gender', religion: 'Religion', interestedIn: 'Interested in', relationshipType: 'Relationship type', hometown: 'Hometown', pronouns: 'Pronouns', height: 'Height', ethnicity: 'Ethnicity', sexuality: 'Sexuality', intent: 'Looking for', job: 'Job', city: 'City and distance' }
const alerts = { likes: 'Likes and pokes', matches: 'Matches', messages: 'Messages', unlocks: 'Incognito unlocks' }

const forms = {
  email: { title: 'Change email', fields: [['contact', 'New email', 'email']] },
  phone: { title: 'Change phone', fields: [['contact', 'New phone, like +49…', 'tel']] },
  code: { title: 'Enter the code', fields: [['code', 'Code', 'text']] },
  support: { title: 'Contact support', fields: [['details', 'How can we help?', 'text']] },
  delete: { title: 'Delete account forever?', fields: [['confirm', 'Type DELETE', 'text']] }
}

export default function Settings({ toast }) {
  const router = useRouter()
  const [account, setAccount] = useState(null)
  const [profile, setProfile] = useState(null)
  const [blocked, setBlocked] = useState([])
  const [form, setForm] = useState('')
  const [values, setValues] = useState({})

  function load() {
    api('/account').then(setAccount).catch(error => toast(error.message))
    api('/profile').then(data => setProfile(data.profile)).catch(() => {})
    api('/safety/blocked').then(setBlocked).catch(() => {})
  }

  useEffect(load, [])

  async function run(path, method, body, message) {
    try {
      const data = await api(path, method, body)
      if (message) toast(message)
      load()
      return data
    } catch (error) {
      toast(error.message)
    }
  }

  function openForm(name) {
    setValues({})
    setForm(name)
    window.scrollTo(0, 0)
  }

  async function logout() {
    await api('/auth/logout', 'POST').catch(() => {})
    router.push('/')
  }

  async function logoutAll() {
    if (await run('/auth/logout-all', 'POST')) router.push('/')
  }

  async function submit(e) {
    e.preventDefault()
    if (form === 'email' || form === 'phone') {
      const data = await run('/auth/contact', 'POST', values)
      if (!data) return
      toast(data.testCode ? `Test code: ${data.testCode}` : 'Code sent')
      return setForm('code')
    }
    const requests = {
      code: ['/auth/contact/verify', 'POST', 'Saved'],
      support: ['/safety/support', 'POST', 'We got your message'],
      delete: ['/account', 'DELETE']
    }
    const [path, method, message] = requests[form]
    const data = await run(path, method, values, message)
    if (!data) return
    setForm('')
    if (form === 'delete') logout()
  }

  if (!account || !profile) return null
  const saveProfile = body => run('/profile', 'PUT', body)

  const check = (label, on, onChange) => <label key={label} className="field check"><input type="checkbox" checked={Boolean(on)} onChange={e => onChange(e.target.checked)} /> {label}</label>

  return (
    <>
      <Nav />
      <h1>Settings</h1>
      {form && (
        <form className="box" onSubmit={submit}>
          <h2>{forms[form].title}</h2>
          {forms[form].fields.map(([name, label, type]) => <label key={name} className="field">{label}<input type={type} value={values[name] || ''} onChange={e => setValues({ ...values, [name]: e.target.value })} required /></label>)}
          <button>{form === 'delete' ? 'Delete' : 'Save'}</button>
          <button type="button" onClick={() => setForm('')}>Cancel</button>
        </form>
      )}
      <div className="box">
        <h2>Account</h2>
        <div className="item"><span>{account.email}</span><button onClick={() => openForm('email')}>Change</button></div>
        <div className="item"><span>{account.phone}</span><button onClick={() => openForm('phone')}>Change</button></div>
        <div className="item"><span>Plan: {account.plan}</span><button onClick={() => run('/account/plan', 'PUT', { plan: account.plan === 'free' ? 'premium' : 'free' })}>{account.plan === 'free' ? 'Go premium' : 'Go free'}</button></div>
      </div>
      <div className="box">
        <h2>Discovery</h2>
        {check('Show me in Discover', profile.discoverable, discoverable => saveProfile({ discoverable }))}
        {check('Use my interests in Incognito', profile.anonymousDiscovery, anonymousDiscovery => saveProfile({ anonymousDiscovery }))}
      </div>
      <div className="box">
        <h2>Show on my profile</h2>
        {Object.keys(visibility).map(name => check(visibility[name], profile.visibility[name], on => saveProfile({ visibility: { [name]: on } })))}
      </div>
      <div className="box">
        <h2>Notifications</h2>
        {Object.keys(alerts).map(name => check(alerts[name], profile.notifications[name], on => run('/profile/notifications', 'PUT', { [name]: on })))}
      </div>
      {blocked.length > 0 && (
        <div className="box">
          <h2>Blocked people</h2>
          {blocked.map(person => <div key={person.userId} className="item"><span>{person.firstName}</span><button onClick={() => run('/safety/unblock', 'POST', { userId: person.userId }, 'Unblocked')}>Unblock</button></div>)}
        </div>
      )}
      <button onClick={() => openForm('support')}>Contact support</button>
      <button onClick={logout}>Log out</button>
      <button onClick={logoutAll}>Log out on all devices</button>
      <button onClick={() => openForm('delete')}>Delete account</button>
    </>
  )
}
