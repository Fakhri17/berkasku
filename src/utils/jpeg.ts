type JpegOptions = {
  maxQuality: number
  minimum?: number
  signal: AbortSignal
  dpi?: number
}

export type JpegResult = { blob: Blob } | { blob: null; minimumBytes: number }

const minQuality = 45

function smallestScale(source: ImageBitmap) {
  const long = Math.max(source.width, source.height)
  const short = Math.min(source.width, source.height)
  return Math.min(1, Math.max(1100 / long, 640 / short))
}

function draw(source: ImageBitmap, scale: number, rotation: number) {
  const canvas = document.createElement('canvas')
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))
  const swap = rotation % 180 !== 0
  canvas.width = swap ? height : width
  canvas.height = swap ? width : height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Canvas tidak tersedia.')

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, -width / 2, -height / 2, width, height)
  return canvas
}

async function encode(canvas: HTMLCanvasElement, quality: number, dpi?: number) {
  const jpeg = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.size && blob.type === 'image/jpeg') resolve(blob)
        else reject(new Error('Gambar tidak bisa diproses.'))
      },
      'image/jpeg',
      quality / 100,
    )
  })
  if (dpi === undefined) return jpeg

  // Canvas biasanya menulis 96 DPI. Ganti header JFIF sebelum memeriksa batas byte.
  const prefix = new Uint8Array(await jpeg.slice(0, 12).arrayBuffer())
  const marker = String.fromCharCode(...prefix.slice(6, 11))
  const hasDensityHeader =
    (prefix[3] === 0xe0 && marker === 'JFIF\0') || (prefix[3] === 0xe1 && marker === 'Exif\0')
  const start = hasDensityHeader ? 4 + prefix[4]! * 256 + prefix[5]! : 2
  const header = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0,
  ])
  const data = new DataView(header.buffer)
  data.setUint16(14, dpi)
  data.setUint16(16, dpi)
  return new Blob([header, jpeg.slice(start)], { type: jpeg.type })
}

export async function thumbnail(source: ImageBitmap) {
  const scale = Math.min(1, 160 / Math.max(source.width, source.height))
  return encode(draw(source, scale, 0), 80)
}

export async function minimumDocumentJpeg(source: ImageBitmap, rotation: number) {
  const canvas = draw(source, smallestScale(source), rotation)
  try {
    return await encode(canvas, minQuality)
  } finally {
    canvas.width = 0
  }
}

export async function fitJpeg(
  canvas: HTMLCanvasElement,
  maxBytes: number | undefined,
  { maxQuality, minimum = minQuality, signal, dpi }: JpegOptions,
): Promise<JpegResult> {
  if (maxBytes !== undefined && (!Number.isSafeInteger(maxBytes) || maxBytes < 1)) {
    throw new RangeError('Batas ukuran tidak valid.')
  }
  signal.throwIfAborted()
  const highest = await encode(canvas, maxQuality, dpi)
  if (maxBytes === undefined || highest.size <= maxBytes) return { blob: highest }

  signal.throwIfAborted()
  let best = await encode(canvas, minimum, dpi)
  if (best.size > maxBytes) return { blob: null, minimumBytes: best.size }
  let low = minimum + 1
  let high = maxQuality - 1
  while (low <= high) {
    signal.throwIfAborted()
    const mid = Math.floor((low + high) / 2)
    const candidate = await encode(canvas, mid, dpi)
    if (candidate.size <= maxBytes) {
      best = candidate
      low = mid + 1
    } else {
      high = mid - 1
    }
  }
  return { blob: best }
}

export async function compressJpeg(
  source: ImageBitmap,
  maxBytes: number | undefined,
  options: { rotation: number; maxQuality: number; signal: AbortSignal },
): Promise<JpegResult> {
  const floor = smallestScale(source)
  let scale = 1

  while (true) {
    options.signal.throwIfAborted()
    const canvas = draw(source, scale, options.rotation)
    try {
      const result = await fitJpeg(canvas, maxBytes, {
        ...options,
        minimum: scale === floor ? minQuality : Math.min(60, options.maxQuality),
      })
      if (result.blob || scale === floor || maxBytes === undefined) return result
      scale = Math.max(floor, scale * Math.min(0.95, Math.sqrt(maxBytes / result.minimumBytes)))
    } finally {
      canvas.width = 0
    }
  }
}
