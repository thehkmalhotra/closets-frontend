import { useEffect, useState } from 'react'
import { api } from '../lib/api'

const names = { spotify: 'Spotify', apple: 'Apple Music', youtube: 'YouTube Music' }

export default function MusicServices({ onChange, toast }) {
  const [services, setServices] = useState([])
  const [apple, setApple] = useState(null)
  const [busy, setBusy] = useState('')

  const load = () => api('/music').then(setServices).catch(error => toast(error.message))

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    if (!services.find(service => service.name === 'apple')?.ready || apple) return
    async function start() {
      try {
        const { developerToken } = await api('/music/apple/token')
        setApple(await window.MusicKit.configure({ developerToken, app: { name: 'MIA', build: '1.0' } }))
      } catch {
        toast('Apple Music could not start')
      }
    }
    if (window.MusicKit) return void start()
    const script = document.createElement('script')
    script.src = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js'
    document.addEventListener('musickitloaded', start, { once: true })
    document.head.appendChild(script)
  }, [services])

  async function run(name, job, message) {
    setBusy(name)
    try {
      await job()
      if (message) toast(message)
      load()
      onChange()
    } catch (error) {
      toast(error.message || 'This did not work. Please try again')
    }
    setBusy('')
  }

  function connect(name) {
    if (name !== 'apple') return run(name, async () => { window.location.href = (await api(`/music/${name}/login`)).url })
    if (!apple) return toast('Apple Music is still loading')
    run(name, async () => {
      const musicUserToken = await apple.authorize()
      await api('/music/apple/connect', 'POST', { musicUserToken })
    }, 'Apple Music connected')
  }

  return (
    <div className="box">
      <h2>Connect music</h2>
      {services.map(({ name, ready, connected }) => (
        <div key={name} className="item">
          <span>{names[name]}<small>{connected ? 'Connected' : ready ? 'Ready to connect' : 'Needs keys in the backend .env file'}</small></span>
          {connected && <button disabled={busy === name} onClick={() => run(name, () => api(`/music/${name}/sync`, 'POST'), 'Music updated')}>Sync</button>}
          {connected
            ? <button disabled={busy === name} onClick={() => run(name, () => api(`/music/${name}`, 'DELETE'), 'Disconnected')}>Remove</button>
            : <button disabled={!ready || busy === name} onClick={() => connect(name)}>Connect</button>}
        </div>
      ))}
    </div>
  )
}
