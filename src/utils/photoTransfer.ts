import type { Router } from 'vue-router'
import type { PhotoSize } from './passportPhoto'

let pending: { file: File; size: PhotoSize } | undefined

export async function printPhoto(router: Router, blob: Blob, size: PhotoSize) {
  pending = { file: new File([blob], 'pas-foto.jpg', { type: 'image/jpeg' }), size }
  try {
    await router.push('/cetak')
  } finally {
    pending = undefined
  }
}

export function takePhoto() {
  const photo = pending
  pending = undefined
  return photo
}
