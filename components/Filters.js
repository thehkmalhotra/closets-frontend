import { useEffect, useState } from 'react'
import Picker from './Picker'
import { api } from '../lib/api'

export default function Filters({ onClose, toast }) {
  const [values, setValues] = useState(null)
  const [options, setOptions] = useState(null)

  useEffect(() => {
    Promise.all([api('/profile'), api('/profile/options')]).then(([{ profile }, data]) => {
      const { preferences } = profile
      setOptions(data.options)
      setValues({ ...preferences, intents: preferences.intents.filter(intent => data.options.intent.includes(intent)) })
    }).catch(error => toast(error.message))
  }, [])

  async function save(e) {
    e.preventDefault()
    try {
      await api('/profile/preferences', 'PUT', values)
      onClose(true)
    } catch (error) {
      toast(error.message)
    }
  }

  if (!values) return null
  const { dealbreakers } = values
  const change = (name, value) => setValues({ ...values, [name]: value })
  const changeBreaker = (name, value) => change('dealbreakers', { ...dealbreakers, [name]: value })
  const number = (label, value, onChange, min, max) => <label className="field">{label}<input type="number" min={min} max={max} value={value} onChange={e => onChange(e.target.value)} required /></label>

  return (
    <form className="box" onSubmit={save}>
      <h2>Filters</h2>
      <Picker title="Interested in" options={options.interestedIn} value={values.interestedIn} onChange={value => change('interestedIn', value)} />
      {number('Maximum distance (km)', values.maxDistance, value => change('maxDistance', value), 1, 500)}
      {number('Minimum age', values.ageMin, value => change('ageMin', value), 18, 100)}
      {number('Maximum age', values.ageMax, value => change('ageMax', value), 18, 100)}
      {number('Minimum height (cm)', dealbreakers.minHeight, value => changeBreaker('minHeight', value), 90, 250)}
      {number('Maximum height (cm)', dealbreakers.maxHeight, value => changeBreaker('maxHeight', value), 90, 250)}
      <p>Leave the lists below empty to see everyone.</p>
      <Picker title="Looking for" options={options.intent} value={values.intents} onChange={value => change('intents', value)} />
      <Picker title="Sexuality" options={options.sexuality} value={dealbreakers.sexualities} onChange={value => changeBreaker('sexualities', value)} />
      <Picker title="Relationship type" options={options.relationshipType} value={dealbreakers.relationshipTypes} onChange={value => changeBreaker('relationshipTypes', value)} />
      <Picker title="Religion" options={options.religion} value={dealbreakers.religions} onChange={value => changeBreaker('religions', value)} />
      <button className="main">Save</button>
      <button type="button" onClick={() => onClose(false)}>Cancel</button>
    </form>
  )
}
