import Icon from './Icon'

// foods: from readFoods()
export default function FoodList({ foods }) {
  return (
    <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {foods.map(({ name, note }, index) => (
        <li key={index} className="flex gap-3 ">
          <Icon name="food" className="mt-0.5 size-5 text-bloom-600" />
          <span className="min-w-0 break-words"><strong className="font-semibold">{name}</strong>{note && <>: {note}</>}</span>
        </li>
      ))}
    </ul>
  )
}
