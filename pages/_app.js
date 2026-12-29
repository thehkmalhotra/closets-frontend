import '../styles/globals.css'
import Head from 'next/head'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/router'

export default function App({ Component, pageProps }) {
  const { asPath, pathname } = useRouter()
  const [message, setMessage] = useState('')
  const toast = useCallback(text => setMessage(text), [])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 6000)
    return () => clearTimeout(timer)
  }, [message, asPath])

  return (
    <main className={pathname.startsWith('/admin') ? 'wide' : ''}>
      <Head>
        <title>Closets test</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
      </Head>
      {message && <div className="message" role="status">{message}<button onClick={() => setMessage('')}>Close</button></div>}
      <Component {...pageProps} toast={toast} />
    </main>
  )
}
