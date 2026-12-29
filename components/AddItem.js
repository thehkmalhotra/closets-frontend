import { useEffect, useRef, useState } from 'react'
import Picker from './Picker'
import Camera from './Camera'
import { api } from '../lib/api'

const kinds = { music: ['song', 'artist'], movies: ['movie'], books: ['book'], places: ['place'] }
const prompts = ["I'm in my element when", 'My perfect Sunday', 'A small thing about me', 'I laugh the most when', 'We will get along if']

export default function AddItem({ type, onClose, onSaved, toast }) {
  const [kind, setKind] = useState(kinds[type]?.[0])
  const [text, setText] = useState('')
  const [results, setResults] = useState([])
  const [allTags, setAllTags] = useState([])
  const [tags, setTags] = useState([])
  const [prompt, setPrompt] = useState(prompts[0])
  const [file, setFile] = useState(null)
  const [recording, setRecording] = useState(false)
  const [saving, setSaving] = useState(false)
  const recorder = useRef(null)

  useEffect(() => {
    if (type === 'gallery') api('/blocks/tags').then(data => setAllTags(data.gallery)).catch(() => {})
    return () => recorder.current?.stream.getTracks().forEach(track => track.stop())
  }, [type])

  async function save(body) {
    setSaving(true)
    try {
      onSaved(await api(`/blocks/${type}/items`, 'POST', body))
    } catch (error) {
      toast(error.message)
      setSaving(false)
    }
  }

  function saveForm(fields, upload, back) {
    const form = new FormData()
    for (const name in fields) form.append(name, fields[name])
    if (upload) form.append('file', upload)
    if (back) form.append('back', back)
    save(form)
  }

  async function search(e) {
    e.preventDefault()
    try {
      const found = await api(`/entities/search?kind=${kind}&q=${encodeURIComponent(text)}`)
      setResults(found)
      if (!found.length) toast('Nothing found. You can add it yourself')
    } catch (error) {
      toast(error.message)
    }
  }

  async function addManually() {
    try {
      const entity = await api('/entities', 'POST', { kind, title: text })
      save({ entityId: entity._id })
    } catch (error) {
      toast(error.message)
    }
  }

  async function takePhoto(photo) {
    if (!file) return setFile(photo)
    try {
      const { captureToken } = await api('/blocks/live/start')
      saveForm({ captureToken }, file, photo)
    } catch (error) {
      toast(error.message)
    }
  }

  async function record() {
    if (recording) {
      recorder.current.stop()
      return setRecording(false)
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const parts = []
      recorder.current = new MediaRecorder(stream)
      recorder.current.ondataavailable = e => parts.push(e.data)
      recorder.current.onstop = () => {
        setFile(new Blob(parts, { type: recorder.current.mimeType }))
        stream.getTracks().forEach(track => track.stop())
      }
      recorder.current.start()
      setRecording(true)
    } catch {
      toast('Allow the microphone to record an answer')
    }
  }

  return (
    <div className="box">
      <h2>Add to {type}</h2>

      {kinds[type] && (
        <form onSubmit={search}>
          {kinds[type].length > 1 && kinds[type].map(name => <label key={name}><input type="radio" name="kind" checked={kind === name} onChange={() => { setKind(name); setResults([]) }} /> {name} </label>)}
          <label className="field">Title<input autoFocus maxLength={80} value={text} onChange={e => setText(e.target.value)} required /></label>
          <button>Search</button>
          <button type="button" disabled={!text.trim() || saving} onClick={addManually}>Add without searching</button>
          {results.map(entity => (
            <div key={entity._id} className="item">
              {entity.image && <img src={entity.image} alt="" />}
              <span>{entity.title}<small>{entity.creator || entity.address || entity.year}</small></span>
              <button type="button" disabled={saving} onClick={() => save({ entityId: entity._id })}>Add</button>
            </div>
          ))}
        </form>
      )}

      {type === 'gallery' && (
        <>
          <label className="field">Photo<input type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} /></label>
          <label className="field">Name<input maxLength={80} value={text} onChange={e => setText(e.target.value)} /></label>
          <Picker title="Tags" options={allTags} value={tags} onChange={setTags} />
          <button disabled={!file || saving} onClick={() => saveForm({ tags, text }, file)}>{saving ? 'Uploading…' : 'Add'}</button>
        </>
      )}

      {type === 'live' && (
        <>
          <p>{file ? 'Now a photo with the back camera' : 'First, a photo with the front camera'}</p>
          <Camera key={file ? 'back' : 'front'} facing={file ? 'environment' : 'user'} label={saving ? 'Uploading…' : file ? 'Take back photo' : 'Take front photo'} disabled={saving} onPhoto={takePhoto} toast={toast} />
        </>
      )}

      {type === 'prompts' && (
        <>
          <label className="field">Prompt<select value={prompt} onChange={e => setPrompt(e.target.value)}>{prompts.map(item => <option key={item}>{item}</option>)}</select></label>
          <label className="field">Answer<input maxLength={300} value={text} onChange={e => setText(e.target.value)} /></label>
          <button onClick={record}>{recording ? 'Stop recording' : 'Record audio instead'}</button>
          {file && <audio controls src={URL.createObjectURL(file)} />}
          <button disabled={saving || recording || (!text.trim() && !file)} onClick={() => saveForm({ prompt, text }, file)}>Add</button>
        </>
      )}

      {['social', 'poke'].includes(type) && (
        <>
          <label className="field">{type === 'social' ? 'Post link' : 'Your poke text'}<input autoFocus maxLength={type === 'poke' ? 120 : 500} value={text} onChange={e => setText(e.target.value)} /></label>
          <button disabled={saving || !text.trim()} onClick={() => save(type === 'social' ? { url: text } : { text })}>Add</button>
        </>
      )}

      <button onClick={onClose}>Close</button>
    </div>
  )
}
