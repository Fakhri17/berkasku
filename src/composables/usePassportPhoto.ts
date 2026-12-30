import { computed, onUnmounted, ref, shallowRef, watch, watchEffect } from 'vue'
import { compressJpeg } from '@/utils/jpeg'
import { backgrounds, dpi, photoSizes, renderPhoto, type PhotoSize } from '@/utils/passportPhoto'
import { usePhotoCrop } from './usePhotoCrop'

export function usePassportPhoto() {
  const photo = shallowRef<ImageBitmap>()
  const mask = shallowRef<HTMLCanvasElement>()
  const canvas = ref<HTMLCanvasElement>()
  const size = ref<PhotoSize>(photoSizes[1])
  const background = ref<keyof typeof backgrounds>('Asli')
  const maxBytes = ref<number | null>()
  const loading = ref('')
  const error = ref('')
  const outputError = ref('')
  const output = ref<{ url: string; bytes: number }>()
  const busy = computed(() => !!loading.value)
  const crop = usePhotoCrop(photo, size)
  const controller = new AbortController()
  const { signal } = controller

  function clearPhoto() {
    photo.value?.close()
    photo.value = undefined
    mask.value = undefined
    background.value = 'Asli'
    error.value = ''
  }

  onUnmounted(() => {
    controller.abort()
    clearPhoto()
  })

  async function pickPhoto(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file || busy.value) return
    clearPhoto()
    loading.value = 'Membuka foto…'
    try {
      if (file.type && !/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) {
        throw new Error('Format tidak didukung.')
      }
      const bitmap = await createImageBitmap(file)
      if (signal.aborted) bitmap.close()
      else photo.value = bitmap
    } catch {
      error.value = 'Foto tidak bisa dibuka. Coba gunakan foto JPG atau PNG.'
    } finally {
      loading.value = ''
    }
  }

  async function setBackground(name: keyof typeof backgrounds) {
    if (!photo.value || busy.value) return
    error.value = ''
    if (name === 'Asli' || mask.value) {
      background.value = name
      return
    }
    loading.value = 'Menghapus latar di perangkatmu…'
    try {
      const { portraitMask } = await import('@/utils/portraitMask')
      const result = await portraitMask(photo.value, signal)
      if (signal.aborted) return
      if (!result) {
        error.value = 'Orang tidak terdeteksi. Coba foto yang lebih terang dengan wajah yang jelas.'
        return
      }
      mask.value = result
      background.value = name
    } catch {
      error.value = 'Latar gagal dihapus. Coba lagi atau gunakan latar asli.'
    } finally {
      loading.value = ''
    }
  }

  watchEffect(
    () => {
      if (canvas.value && photo.value) {
        renderPhoto(
          canvas.value,
          photo.value,
          size.value,
          crop.position,
          backgrounds[background.value],
          mask.value,
        )
      }
    },
    { flush: 'post' },
  )

  watch(
    [photo, size, background, crop.position, crop.dragging, maxBytes, busy],
    (_, __, onCleanup) => {
      output.value = undefined
      outputError.value = ''
      const limit = maxBytes.value
      if (!photo.value || limit === null || busy.value || crop.dragging.value) return
      const encoding = new AbortController()
      const timer = window.setTimeout(async () => {
        if (!canvas.value) return
        try {
          const result = await compressJpeg(canvas.value, limit, {
            allowResize: false,
            dpi,
            signal: encoding.signal,
          })
          if (encoding.signal.aborted) return
          if (!result.blob) {
            const minimum = Math.ceil(result.minimumBytes / 1024)
            outputError.value = `Agar foto tetap 300 DPI, naikkan batas ke ${minimum} KB atau lebih.`
            return
          }
          output.value = { url: URL.createObjectURL(result.blob), bytes: result.blob.size }
        } catch {
          if (!encoding.signal.aborted) outputError.value = 'JPG gagal dibuat. Coba foto lain.'
        }
      }, 150)
      onCleanup(() => {
        window.clearTimeout(timer)
        encoding.abort()
        if (output.value) URL.revokeObjectURL(output.value.url)
      })
    },
  )

  return {
    photo,
    canvas,
    crop,
    size,
    background,
    maxBytes,
    loading,
    busy,
    output,
    outputError,
    error,
    pickPhoto,
    clearPhoto,
    setBackground,
  }
}
