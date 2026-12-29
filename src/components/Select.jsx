// options: [[value, text]]. Set `anyLabel` to offer an empty choice.
export default function Select({ name, label, options, value, anyLabel }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <select id={name} name={name} defaultValue={value} className="w-full field">
        {anyLabel && <option value="">{anyLabel}</option>}
        {options.map(([optionValue, text]) => <option key={optionValue} value={optionValue}>{text}</option>)}
      </select>
    </div>
  )
}
