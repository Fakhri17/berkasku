export type Point = { x: number; y: number }
export type Corners = [Point, Point, Point, Point]
export type ScanFilter = 'Warna' | 'Abu-abu' | 'Teks'
export type ScanShape = 'Otomatis' | 'A4' | 'KTP'
export type ScanOptions = {
  corners: Corners
  filter: ScanFilter
  shape: ScanShape
  brightness?: number
  contrast?: number
}
export type ScanJob = ScanOptions & { source: ImageData }

export function fullFrame(): Corners {
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ]
}

export function validFrame(corners: Corners) {
  return corners.every((a, index) => {
    const b = corners[(index + 1) % 4]!
    const c = corners[(index + 2) % 4]!
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 0.002
  })
}

export function boundedSize(width: number, height: number) {
  const scale = Math.min(1, 3000 / Math.max(width, height), Math.sqrt(6000000 / (width * height)))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function scanSize(
  corners: Corners,
  source: { width: number; height: number },
  shape: ScanShape,
) {
  const distance = (a: Point, b: Point) =>
    Math.hypot((a.x - b.x) * source.width, (a.y - b.y) * source.height)
  const [a, b, c, d] = corners
  let width = Math.max(distance(a, b), distance(d, c))
  let height = Math.max(distance(b, c), distance(a, d))
  if (shape !== 'Otomatis') {
    const ratio = shape === 'A4' ? 297 / 210 : 85.6 / 53.98
    if (width >= height) height = width / ratio
    else width = height / ratio
  }
  return boundedSize(width, height)
}

function sharpenText({ data, width, height }: ImageData) {
  // Rata-rata lokal menjaga kontras huruf saat sebagian kertas terkena bayangan.
  const stride = width + 1
  const sums = new Uint32Array(stride * (height + 1))
  const radius = Math.max(8, Math.round(Math.min(width, height) / 40))
  for (let y = 0; y < height; y++) {
    let row = 0
    for (let x = 0; x < width; x++) {
      row += data[(y * width + x) * 4]!
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1]! + row
    }
  }
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - radius)
    const bottom = Math.min(height, y + radius + 1)
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - radius)
      const right = Math.min(width, x + radius + 1)
      const sum =
        sums[bottom * stride + right]! -
        sums[top * stride + right]! -
        sums[bottom * stride + left]! +
        sums[top * stride + left]!
      const mean = sum / ((bottom - top) * (right - left))
      const i = (y * width + x) * 4
      const value = data[i]! < Math.max(55, mean * 0.88) ? 0 : 255
      data[i] = data[i + 1] = data[i + 2] = value
    }
  }
}

export function rectify({ source, corners, shape, filter, brightness = 0, contrast = 0 }: ScanJob) {
  if (!validFrame(corners)) throw new Error('Sudut tidak valid.')
  const { width, height } = scanSize(corners, source, shape)
  const output = new ImageData(width, height)
  const [a, b, c, d] = corners
  // Pemetaan proyektif dari persegi satuan ke empat sudut foto sumber.
  const dx = a.x - b.x + c.x - d.x
  const dy = a.y - b.y + c.y - d.y
  const det = (b.x - c.x) * (d.y - c.y) - (d.x - c.x) * (b.y - c.y)
  const g = (dx * (d.y - c.y) - dy * (d.x - c.x)) / det
  const h = (dy * (b.x - c.x) - dx * (b.y - c.y)) / det
  const sx = (1 + g) * b.x - a.x
  const sy = (1 + g) * b.y - a.y
  const tx = (1 + h) * d.x - a.x
  const ty = (1 + h) * d.y - a.y
  const pixels = source.data
  const dest = output.data
  const gain = 1 + contrast / 100
  const bias = 128 * (1 - gain) + brightness
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width
      const w = 1 + g * u + h * v
      const px = Math.max(
        0,
        Math.min(source.width - 1, ((a.x + sx * u + tx * v) * source.width) / w - 0.5),
      )
      const py = Math.max(
        0,
        Math.min(source.height - 1, ((a.y + sy * u + ty * v) * source.height) / w - 0.5),
      )
      const ix = Math.floor(px)
      const iy = Math.floor(py)
      const fx = px - ix
      const fy = py - iy
      const start = (iy * source.width + ix) * 4
      const right = ix + 1 < source.width ? 4 : 0
      const down = iy + 1 < source.height ? source.width * 4 : 0
      const i = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel++) {
        const j = start + channel
        const sample =
          (pixels[j]! * (1 - fx) + pixels[j + right]! * fx) * (1 - fy) +
          (pixels[j + down]! * (1 - fx) + pixels[j + down + right]! * fx) * fy
        dest[i + channel] = sample * gain + bias
      }
      if (filter !== 'Warna') {
        const gray = dest[i]! * 0.299 + dest[i + 1]! * 0.587 + dest[i + 2]! * 0.114
        dest[i] = dest[i + 1] = dest[i + 2] = gray
      }
      dest[i + 3] = 255
    }
  }
  if (filter === 'Teks') sharpenText(output)
  return output
}
