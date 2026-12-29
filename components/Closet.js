import { useRef } from 'react'

export default function Closet({ pieces, selected, onSelect, onMove, onDrop }) {
  const board = useRef(null)
  const drag = useRef(null)

  function start(e, piece) {
    if (!onMove) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: piece._id, startX: e.clientX, startY: e.clientY, x: piece.x, y: piece.y }
    onSelect(piece._id)
  }

  function move(e) {
    if (!drag.current) return
    const box = board.current.getBoundingClientRect()
    const { id, startX, startY, x, y } = drag.current
    const limit = value => Math.max(0, Math.min(100, value))
    onMove(id, { x: limit(x + (e.clientX - startX) / box.width * 100), y: limit(y + (e.clientY - startY) / box.height * 100) })
  }

  function end() {
    if (!drag.current) return
    drag.current = null
    onDrop()
  }

  return (
    <div className={`closet ${onMove ? 'editing' : ''}`} ref={board}>
      {pieces.map(piece => (
        <img
          key={piece._id} src={piece.image} alt={piece.text || piece.tags[0] || 'Outfit piece'} draggable={false}
          className={selected === piece._id ? 'selected' : ''}
          style={{ left: `${piece.x}%`, top: `${piece.y}%`, width: `${piece.size}%`, transform: `translate(-50%, -50%) rotate(${piece.turn}deg)` }}
          onPointerDown={e => start(e, piece)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        />
      ))}
    </div>
  )
}
