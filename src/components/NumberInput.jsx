export default function NumberInput({ name, label, value, ...rest }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={name} name={name} type="number" inputMode="numeric" defaultValue={value ?? ''} className="w-full field" {...rest} />
    </div>
  )
}
