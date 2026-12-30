export const dpi = 300

function pixels(cm: number) {
  return Math.round((cm * dpi) / 2.54)
}

export const photoSizes = [
  { label: '2×3', width: pixels(2), height: pixels(3) },
  { label: '3×4', width: pixels(3), height: pixels(4) },
  { label: '4×6', width: pixels(4), height: pixels(6) },
] as const

export const backgrounds = {
  Asli: '',
  Merah: '#e71926',
  Biru: '#1264ca',
  Putih: '#ffffff',
}

export type PhotoSize = (typeof photoSizes)[number]

export function cropBounds(photo: ImageBitmap, size: PhotoSize, zoom: number) {
  const scale = Math.max(size.width / photo.width, size.height / photo.height) * zoom
  return {
    width: (photo.width * scale) / size.width,
    height: (photo.height * scale) / size.height,
  }
}

export function renderPhoto(
  canvas: HTMLCanvasElement,
  photo: ImageBitmap,
  size: PhotoSize,
  position: { x: number; y: number; zoom: number },
  color: string,
  mask?: HTMLCanvasElement,
) {
  canvas.width = size.width
  canvas.height = size.height
  const ctx = canvas.getContext('2d')!
  const bounds = cropBounds(photo, size, position.zoom)
  const width = bounds.width * size.width
  const height = bounds.height * size.height
  const left = (0.5 + position.x) * size.width - width / 2
  const top = (0.5 + position.y) * size.height - height / 2
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo, left, top, width, height)
  if (color && mask) {
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mask, left, top, width, height)
  }
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = color && mask ? color : '#ffffff'
  ctx.fillRect(0, 0, size.width, size.height)
}
