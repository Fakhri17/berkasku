import { compressJpeg, thumbnail } from './jpeg'

export type DocumentImage = {
  file: File
  preview: string
  rotation: number
}

export const compressionLevels = {
  Low: { quality: 92, hint: 'Jaga detail gambar dan teks kecil.' },
  Medium: { quality: 78, hint: 'Seimbang antara kualitas dan ukuran file.' },
  High: { quality: 55, hint: 'File lebih kecil, detail halus bisa berkurang.' },
}

export type CompressionOptions = {
  quality: number
  maxBytes?: number
}

export async function decodeDocumentImage(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  const jpg = [255, 216, 255]
  const png = [137, 80, 78, 71, 13, 10, 26, 10]
  const matches = (header: number[]) => header.every((value, index) => bytes[index] === value)
  const isJpeg = matches(jpg)
  if (!isJpeg && !matches(png)) {
    throw new Error('Format gambar tidak didukung.')
  }
  return { image: await createImageBitmap(file), type: isJpeg ? 'image/jpeg' : 'image/png' }
}

export async function readDocumentImage(file: File): Promise<DocumentImage> {
  const { image } = await decodeDocumentImage(file)
  try {
    const preview = URL.createObjectURL(await thumbnail(image))
    return { file, preview, rotation: 0 }
  } finally {
    image.close()
  }
}

export async function compressDocument(
  input: DocumentImage,
  { quality, maxBytes }: CompressionOptions,
  signal: AbortSignal,
) {
  const image = await createImageBitmap(input.file)
  try {
    return await compressJpeg(image, maxBytes, {
      rotation: input.rotation,
      maxQuality: quality,
      signal,
    })
  } finally {
    image.close()
  }
}

const sizeNumber = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']

export function fileSize(bytes: number) {
  let unit = 0
  while (bytes >= 1024 && unit < units.length - 1) {
    bytes /= 1024
    unit++
  }
  return `${sizeNumber.format(Math.min(bytes, 1023.99))} ${units[unit]}`
}
