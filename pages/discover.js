import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Nav from '../components/Nav'
import Filters from '../components/Filters'
import PersonView from '../components/PersonView'
import { api } from '../lib/api'

export default function Discover({ toast }) {
  const router = useRouter()
  const [people, setPeople] = useState(null)
  const [index, setIndex] = useState(0)
  const [passed, setPassed] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const person = people?.[index]

  function load() {
    setPassed(null)
    api('/discover').then(list => {
      setIndex(0)
      setPeople(list)
    }).catch(error => {
      toast(error.message)
      if (error.message.startsWith('Complete')) router.push('/profile')
    })
  }

  useEffect(load, [])

  function next(interactionId) {
    setPassed(interactionId || null)
    setIndex(index + 1)
  }

  async function undo() {
    try {
      await api(`/interactions/${passed}/undo`, 'POST')
      setPassed(null)
      setIndex(index - 1)
    } catch (error) {
      toast(error.message)
    }
  }

  function closeFilters(changed) {
    setShowFilters(false)
    if (changed) load()
  }

  return (
    <>
      <Nav />
      <h1>Discover</h1>
      <button onClick={() => setShowFilters(!showFilters)}>Filters</button>
      <button disabled={!passed} onClick={undo}>Undo last pass</button>
      <button disabled={!person} onClick={() => next()}>Next person</button>
      {showFilters && <Filters onClose={closeFilters} toast={toast} />}
      {person && <p>Person {index + 1} of {people.length}, best match first</p>}
      {person && <PersonView key={person.userId} person={person} onPass={next} toast={toast} />}
      {people && !person && <p>No one else right now. Try wider filters. <button onClick={load}>Load again</button></p>}
    </>
  )
}
