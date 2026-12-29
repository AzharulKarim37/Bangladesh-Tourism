import Icon from './Icon'
import { readStory } from '@/lib/place-story'

// The history of a place, a local legend and interesting facts. Shows nothing without a story.
export default function PlaceStory({ place }) {
  const story = readStory(place)
  if (!story) return null
  const { paragraphs, legend, facts, sources } = story
  return (
    <section id="story" className="mt-10 scroll-mt-14">
      <h2 className="mb-4 text-2xl font-bold">The story of {place.name}</h2>
      <div className="max-w-prose space-y-4 text-lg leading-relaxed">
        {paragraphs.map((text, index) => <p key={index}>{text}</p>)}
      </div>

      {(legend.length > 0 || facts.length > 0) && (
        <div className={`mt-6 grid gap-4 ${legend.length && facts.length ? 'md:grid-cols-2' : ''}`}>
          {legend.length > 0 && (
            <div className="rounded-2xl bg-brand-50 p-5">
              <h3 className="mb-2 flex items-center gap-2 text-lg font-bold"><Icon name="book" />What people tell</h3>
              <div className="space-y-2">{legend.map((text, index) => <p key={index}>{text}</p>)}</div>
              <p className="mt-3 text-sm">A legend or local belief, not proven history.</p>
            </div>
          )}
          {facts.length > 0 && (
            <div className="rounded-2xl bg-brand-50 p-5">
              <h3 className="mb-2 flex items-center gap-2 text-lg font-bold"><Icon name="star" />Did you know?</h3>
              <ul className="list-disc space-y-2 pl-5">{facts.map((text) => <li key={text}>{text}</li>)}</ul>
            </div>
          )}
        </div>
      )}

      {sources.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-medium text-brand-800">Sources</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {sources.map(({ name, url }) => (
              <li key={name + url} className="break-words">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="underline">{name}</a> : name}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
