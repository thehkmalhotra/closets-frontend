import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../../components/Nav'
import PersonView from '../../components/PersonView'
import { api } from '../../lib/api'

export default function User({ toast }) {
  const router = useRouter()
  const { id } = router.query
  const [person, setPerson] = useState(null)

  useEffect(() => {
    if (!id) return
    api(`/profile/${id}`).then(setPerson).catch(error => {
      toast(error.message)
      router.back()
    })
  }, [id])

  return (
    <>
      <Nav />
      {person && <PersonView person={person} onPass={() => router.back()} toast={toast} />}
    </>
  )
}
