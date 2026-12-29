const linesOf = (text) => (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean)

// The story of a place, or null when nothing has been written.
// Each source is a name, then its web address. Lines without an address are shown as plain text.
export function readStory({ history, legend, fun_facts: facts, story_sources: sources }) {
  if (!history && !legend && !facts) return null
  return {
    paragraphs: linesOf(history),
    legend: linesOf(legend),
    facts: linesOf(facts),
    sources: linesOf(sources).map((line) => {
      const url = line.match(/https?:\/\/\S+$/)?.[0] ?? null
      return { name: (url ? line.slice(0, -url.length).trim() : line) || url, url }
    }),
  }
}
