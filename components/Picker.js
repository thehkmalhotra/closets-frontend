export default function Picker({ title, options, value, onChange, max, error }) {
  const many = Array.isArray(value)

  function pick(option) {
    if (!many) return onChange(value === option ? '' : option)
    if (value.includes(option)) return onChange(value.filter(item => item !== option))
    if (!max || value.length < max) onChange([...value, option])
  }

  return (
    <fieldset className="picker">
      <legend>{title}</legend>
      {options.map(option => <button key={option} type="button" aria-pressed={many ? value.includes(option) : value === option} onClick={() => pick(option)}>{option}</button>)}
      {error && <span className="error">{error}</span>}
    </fieldset>
  )
}
