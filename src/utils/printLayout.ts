import type { PhotoSize } from './passportPhoto'

export const papers = [
  { label: '3R', width: 89, height: 127 },
  { label: '4R', width: 102, height: 152 },
  { label: 'A4', width: 210, height: 297 },
] as const

export type Paper = (typeof papers)[number]
export type Placement = { x: number; y: number; size: PhotoSize }
export type Order = { size: PhotoSize; count: number }
const margin = 5
const gap = 3

export function capacity(paper: Paper, size: PhotoSize) {
  const fit = (space: number, cm: number) =>
    Math.floor((space - 2 * margin + gap) / (10 * cm + gap))
  return fit(paper.width, size.width) * fit(paper.height, size.height)
}

export function printLayout(paper: Paper, orders: Order[]) {
  const sheets: Placement[][] = []
  const sorted = [...orders].sort((a, b) => b.size.height - a.size.height)
  for (const { size, count } of sorted) {
    if (!Number.isInteger(count) || count < 0 || count > 100) return []
    const width = size.width * 10
    const height = size.height * 10
    for (let i = 0; i < count; i++) {
      let placed = false
      for (const sheet of sheets) {
        const xs = new Set([margin, ...sheet.map((p) => p.x + p.size.width * 10 + gap)])
        const ys = new Set([margin, ...sheet.map((p) => p.y + p.size.height * 10 + gap)])
        for (const y of [...ys].sort((a, b) => a - b)) {
          if (y + height > paper.height - margin) break
          for (const x of [...xs].sort((a, b) => a - b)) {
            if (x + width > paper.width - margin) break
            const overlaps = sheet.some(
              (p) =>
                x < p.x + p.size.width * 10 + gap &&
                x + width + gap > p.x &&
                y < p.y + p.size.height * 10 + gap &&
                y + height + gap > p.y,
            )
            if (overlaps) continue
            sheet.push({ x, y, size })
            placed = true
            break
          }
          if (placed) break
        }
        if (placed) break
      }
      if (!placed) sheets.push([{ x: margin, y: margin, size }])
    }
  }
  return sheets
}
