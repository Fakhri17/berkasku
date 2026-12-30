import { fitJpeg } from './jpeg'

export const photoSizes = [
  { label: '2×3', width: 2, height: 3 },
  { label: '3×4', width: 3, height: 4 },
  { label: '4×6', width: 4, height: 6 },
] as const

export const backgrounds = {
  Asli: '',
  Merah: '#e71926',
  Biru: '#1264ca',
  Putih: '#ffffff',
}

export type PhotoSize = (typeof photoSizes)[number]
type PhotoSettings = {
  photo: ImageBitmap
  size: PhotoSize
  position: { x: number; y: number; zoom: number }
  color: string
  mask?: HTMLCanvasElement
}

export function photoPixels(size: PhotoSize, dpi: number) {
  return {
    width: Math.round((size.width * dpi) / 2.54),
    height: Math.round((size.height * dpi) / 2.54),
  }
}

export function sourceDpi(photo: ImageBitmap, size: PhotoSize, zoom: number) {
  return (Math.min(photo.width / size.width, photo.height / size.height) * 2.54) / zoom
}

export function cropBounds(photo: ImageBitmap, size: PhotoSize, zoom: number) {
  const scale = Math.max(size.width / photo.width, size.height / photo.height) * zoom
  return {
    width: (photo.width * scale) / size.width,
    height: (photo.height * scale) / size.height,
  }
}

export function renderPhoto(
  canvas: HTMLCanvasElement,
  { photo, size, position, color, mask }: PhotoSettings,
  dpi = 300,
) {
  const pixels = photoPixels(size, dpi)
  canvas.width = pixels.width
  canvas.height = pixels.height
  const ctx = canvas.getContext('2d')!
  const bounds = cropBounds(photo, size, position.zoom)
  const width = bounds.width * pixels.width
  const height = bounds.height * pixels.height
  const left = (0.5 + position.x) * pixels.width - width / 2
  const top = (0.5 + position.y) * pixels.height - height / 2
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo, left, top, width, height)
  if (color && mask) {
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mask, left, top, width, height)
  }
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = color && mask ? color : '#ffffff'
  ctx.fillRect(0, 0, pixels.width, pixels.height)
}

export async function exportPhoto(
  settings: PhotoSettings,
  dpi: number,
  maxBytes: number | undefined,
  signal: AbortSignal,
) {
  const canvas = document.createElement('canvas')
  try {
    renderPhoto(canvas, settings, dpi)
    const result = await fitJpeg(canvas, maxBytes, {
      maxQuality: 100,
      minimum: dpi > 300 ? 72 : undefined,
      dpi,
      signal,
    })
    if (result.blob || dpi === 300) return { ...result, dpi }

    signal.throwIfAborted()
    renderPhoto(canvas, settings)
    const standard = await fitJpeg(canvas, maxBytes, { maxQuality: 100, dpi: 300, signal })
    return { ...standard, dpi: 300 }
  } finally {
    canvas.width = 0
  }
}
