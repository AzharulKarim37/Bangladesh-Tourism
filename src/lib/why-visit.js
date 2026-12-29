// Reasons to visit, one on each line: a short title, a colon, then one sentence. The title may be left out.
export function readReasons(text) {
  return (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const [, title, rest] = line.match(/^([^:]{1,60}):\s+(.+)$/) ?? []
    return title ? { title, text: rest } : { title: null, text: line }
  })
}
