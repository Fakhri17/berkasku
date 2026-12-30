export const maxPages = 500

export function selectedPages(text: string, count: number, turns: number[]) {
  return pageSelection(text, count)?.map((index, position) => ({
    index,
    turn: turns[position] ?? 0,
  }))
}

export function pageSelection(text: string, count: number) {
  const indices: number[] = []
  for (const part of (text.trim() || `1-${count}`).split(',')) {
    const match = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(part.trim())
    if (!match) return
    const first = Number(match[1])
    const last = Number(match[2] ?? first)
    if (Math.min(first, last) < 1 || Math.max(first, last) > count) return
    if (indices.length + Math.abs(last - first) + 1 > maxPages) return
    for (let page = first; ; page += first < last ? 1 : -1) {
      indices.push(page - 1)
      if (page === last) break
    }
  }
  return indices
}
