import { useEffect, useRef, useState } from 'react'

export default function Camera({ facing = 'environment', label, onPhoto, disabled, toast }) {
  const video = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let stream
    let closed = false
    setReady(false)
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } } }).then(camera => {
      stream = camera
      if (closed) return camera.getTracks().forEach(track => track.stop())
      video.current.srcObject = camera
    }).catch(() => toast('Allow the camera to take a photo'))
    return () => {
      closed = true
      stream?.getTracks().forEach(track => track.stop())
    }
  }, [facing])

  function take() {
    const canvas = document.createElement('canvas')
    canvas.width = video.current.videoWidth
    canvas.height = video.current.videoHeight
    canvas.getContext('2d').drawImage(video.current, 0, 0)
    canvas.toBlob(onPhoto, 'image/jpeg', 0.9)
  }

  return (
    <>
      <video ref={video} autoPlay playsInline muted onLoadedData={() => setReady(true)}></video>
      <button type="button" disabled={disabled || !ready} onClick={take}>{label}</button>
    </>
  )
}
