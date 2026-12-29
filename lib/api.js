import Router from 'next/router'

export async function api(path, method = 'GET', body) {
  const isForm = body instanceof FormData
  const headers = body && !isForm ? { 'Content-Type': 'application/json' } : {}

  let res, data
  try {
    res = await fetch('/api' + path, { method, headers, body: isForm ? body : body && JSON.stringify(body) })
    data = await res.json()
  } catch {
    throw new Error('Can not reach the backend. Check that it is running and BACKEND_URL is right')
  }
  if (res.status === 401) Router.push(path.startsWith('/admin') ? '/admin/login' : '/')
  if (data.missing && res.status === 403) Router.push('/verify')
  if (!res.ok) throw new Error(data.message)
  return data
}

export function goNext({ missing, onboarded }) {
  if (missing) Router.push('/verify')
  else Router.push(onboarded ? '/discover' : '/onboarding')
}
