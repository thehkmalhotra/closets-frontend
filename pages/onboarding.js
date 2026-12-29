import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Picker from '../components/Picker'
import { api } from '../lib/api'

const pronouns = ['she', 'her', 'he', 'him', 'they', 'them']

export default function Onboarding({ toast }) {
  const router = useRouter()
  const [data, setData] = useState(null)
  const [form, setForm] = useState(null)
  const [savedCity, setSavedCity] = useState('')
  const [city, setCity] = useState('')
  const [spot, setSpot] = useState(null)
  const [address, setAddress] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api('/profile'), api('/profile/options')]).then(([{ profile }, data]) => {
      const one = name => data.options[name].includes(profile[name]) ? profile[name] : ''
      const many = (name, list) => (list || []).filter(value => data.options[name].includes(value))
      setData(data)
      if (profile.location?.coordinates) setSavedCity(profile.city || 'My location')
      setForm({
        firstName: profile.firstName || '', lastName: profile.lastName || '', job: profile.job || '', hometown: profile.hometown || '',
        dateOfBirth: profile.dateOfBirth?.slice(0, 10) || '', height: profile.height || '', genderDetail: profile.genderDetail || '',
        gender: one('gender'), sexuality: one('sexuality'), intent: one('intent'), relationshipType: one('relationshipType'),
        pronouns: profile.pronouns || [], ethnicity: many('ethnicity', profile.ethnicity), religion: many('religion', profile.religion),
        interestedIn: many('interestedIn', profile.preferences?.interestedIn)
      })
    }).catch(error => toast(error.message))
  }, [])

  function change(name, value) {
    setForm(old => ({ ...old, [name]: value }))
    setErrors(old => ({ ...old, [name]: '' }))
  }

  function chooseCity(name) {
    setCity(name)
    setSpot(null)
    setAddress('')
    setErrors(old => ({ ...old, place: '' }))
  }

  function locate() {
    if (!navigator.geolocation) return toast('Your browser can not share its location. Pick a city')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      chooseCity('')
      setSpot({ lat: coords.latitude, lng: coords.longitude })
    }, () => toast('Location access is blocked. Pick a city instead'), { timeout: 10000 })
  }

  function getPlace() {
    if (address.trim()) return { address }
    if (spot) return spot
    if (city) return data.cities.find(item => item.city === city)
    return {}
  }

  async function submit(e) {
    e.preventDefault()
    const adult = new Date()
    adult.setFullYear(adult.getFullYear() - 18)
    const found = {}
    if (!form.firstName.trim()) found.firstName = 'Enter your first name'
    if (!form.dateOfBirth) found.dateOfBirth = 'Enter your birthday'
    else if (new Date(form.dateOfBirth) > adult) found.dateOfBirth = 'You must be 18 or older'
    if (form.height && (form.height < 90 || form.height > 250)) found.height = 'Enter a height between 90 and 250 cm'
    if (!form.gender) found.gender = 'Pick your gender'
    if (!form.interestedIn.length) found.interestedIn = 'Pick at least one'
    if (!savedCity && !city && !spot && !address.trim()) found.place = 'Pick where you are'
    setErrors(found)
    if (Object.keys(found).length) return toast(Object.values(found)[0])

    setSaving(true)
    try {
      const { interestedIn, ...fields } = form
      await api('/profile/preferences', 'PUT', { interestedIn })
      const { completeness } = await api('/profile', 'PUT', { ...fields, ...getPlace() })
      router.push(completeness.active ? '/discover' : '/profile')
    } catch (error) {
      toast(error.message)
      setSaving(false)
    }
  }

  if (!form) return <p>Loading…</p>

  const input = (name, label, props) => (
    <label className="field">{label}
      <input value={form[name]} onChange={e => change(name, e.target.value)} {...props} />
      {errors[name] && <span className="error">{errors[name]}</span>}
    </label>
  )
  const picker = (name, title, options = data.options[name], max) => <Picker title={title} options={options} value={form[name]} max={max} error={errors[name]} onChange={value => change(name, value)} />
  const demoCity = data.demoPlace?.city

  return (
    <form onSubmit={submit} noValidate>
      <h1>Your details</h1>
      <p>Tap an option to select it and tap again to remove it. Only the first two boxes are required.</p>

      <div className="box">
        <h2>About you</h2>
        {input('firstName', 'First name', { maxLength: 40 })}
        {input('dateOfBirth', 'Birthday', { type: 'date' })}
        {picker('gender', 'Gender')}
        {picker('interestedIn', 'I want to meet')}
      </div>

      <div className="box">
        <h2>Location</h2>
        {savedCity && !city && !spot && !address && <p>Saved: {savedCity}. Pick another one to change it.</p>}
        {spot && <p>Using your current location.</p>}
        <Picker title={demoCity ? `City (the demo people are in ${demoCity})` : 'City'} options={data.cities.map(item => item.city)} value={city} onChange={chooseCity} error={errors.place} />
        <button type="button" onClick={locate}>Use my current location</button>
        {data.canSearchAddress && <label className="field">Or type an address<input value={address} onChange={e => { chooseCity(''); setAddress(e.target.value) }} /></label>}
      </div>

      <div className="box">
        <h2>Optional details</h2>
        {picker('intent', 'Looking for')}
        {picker('relationshipType', 'Relationship type')}
        {picker('sexuality', 'Sexuality')}
        {picker('pronouns', 'Pronouns (up to 4)', pronouns, 4)}
        {picker('ethnicity', 'Ethnicity')}
        {picker('religion', 'Religion')}
        {input('height', 'Height in cm', { type: 'number', inputMode: 'numeric' })}
        {input('lastName', 'Last name', { maxLength: 40 })}
        {input('genderDetail', 'More about your gender', { maxLength: 60 })}
        {input('job', 'Job', { maxLength: 60 })}
        {input('hometown', 'Hometown', { maxLength: 60 })}
      </div>
      <button className="main" disabled={saving}>{saving ? 'Saving…' : 'Save and continue'}</button>
    </form>
  )
}
