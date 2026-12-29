import { useEffect, useRef, useState } from 'react'
import Nav from '../components/Nav'
import Picker from '../components/Picker'
import Closet from '../components/Closet'
import Camera from '../components/Camera'
import { api } from '../lib/api'

export default function ClosetPage({ toast }) {
  const [pieces, setPieces] = useState(null)
  const [selected, setSelected] = useState(null)
  const [adding, setAdding] = useState(false)
  const [camera, setCamera] = useState(false)
  const [allTags, setAllTags] = useState([])
  const [tags, setTags] = useState([])
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const latest = useRef([])
  latest.current = pieces || []
  const piece = pieces?.find(item => item._id === selected)

  const show = block => setPieces((block?.items || []).map(item => ({ ...item, x: item.x ?? 50, y: item.y ?? 50, size: item.size ?? 45, turn: item.turn ?? 0 })))

  useEffect(() => {
    api('/profile').then(({ blocks }) => show(blocks.find(block => block.type === 'outfit'))).catch(error => toast(error.message))
    api('/blocks/tags').then(data => setAllTags(data.outfit)).catch(() => {})
  }, [])

  const save = list => api('/blocks/outfit/layout', 'PUT', { items: list.map(({ _id, x, y, size, turn }) => ({ _id, x, y, size, turn })) }).catch(error => toast(error.message))
  const move = (id, changes) => setPieces(old => old.map(item => item._id === id ? { ...item, ...changes } : item))

  function change(changes) {
    const list = pieces.map(item => item._id === selected ? { ...item, ...changes } : item)
    setPieces(list)
    save(list)
  }

  function bringToFront() {
    const list = [...pieces.filter(item => item._id !== selected), piece]
    setPieces(list)
    save(list)
  }

  function closeForm() {
    setAdding(false)
    setCamera(false)
    setTags([])
    setName('')
  }

  async function add(photo, source) {
    if (!photo) return
    setSaving(true)
    const form = new FormData()
    form.append('source', source)
    form.append('text', name)
    form.append('tags', tags)
    form.append('file', photo)
    try {
      const { block } = await api('/blocks/outfit/items', 'POST', form)
      show(block)
      setSelected(block.items.at(-1)._id)
      closeForm()
    } catch (error) {
      toast(error.message)
    }
    setSaving(false)
  }

  async function remove() {
    try {
      const { block } = await api(`/blocks/outfit/items/${selected}`, 'DELETE')
      show(block)
      setSelected(null)
    } catch (error) {
      toast(error.message)
    }
  }

  if (!pieces) return null
  const saveNow = () => save(latest.current)
  return (
    <>
      <Nav />
      <h1>Closet</h1>
      <p>Photograph one item at a time. The background is removed, then drag it anywhere.</p>
      <Closet pieces={pieces} selected={selected} onSelect={setSelected} onMove={move} onDrop={saveNow} />
      {piece && (
        <div className="box">
          <label className="field">Size<input type="range" min="10" max="100" value={piece.size} onChange={e => move(selected, { size: +e.target.value })} onPointerUp={saveNow} onKeyUp={saveNow} /></label>
          <label className="field">Turn<input type="range" min="-180" max="180" value={piece.turn} onChange={e => move(selected, { turn: +e.target.value })} onPointerUp={saveNow} onKeyUp={saveNow} /></label>
          <button onClick={bringToFront}>To front</button>
          <button onClick={() => change({ x: 50, y: 50, turn: 0 })}>Reset</button>
          <button onClick={remove}>Remove</button>
        </div>
      )}

      {!adding && <button onClick={() => setAdding(true)}>Add a piece</button>}
      {adding && (
        <div className="box">
          <h2>Add one piece</h2>
          <label className="field">Name (optional)<input maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
          <Picker title="Style" options={allTags} value={tags} onChange={setTags} />
          {camera
            ? <Camera label="Take photo" disabled={saving} onPhoto={photo => add(photo, 'camera')} toast={toast} />
            : <button disabled={saving} onClick={() => setCamera(true)}>Open camera</button>}
          <label className="field">Or choose a photo<input type="file" accept="image/*" disabled={saving} onChange={e => add(e.target.files[0], 'upload')} /></label>
          {saving && <p>Removing background…</p>}
          <button disabled={saving} onClick={closeForm}>Close</button>
        </div>
      )}
    </>
  )
}
