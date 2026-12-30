import { computed, onUnmounted, ref, shallowRef, watch, watchEffect } from 'vue'
import {
  backgrounds,
  exportPhoto,
  photoPixels,
  photoSizes,
  renderPhoto,
  sourceDpi,
  type PhotoSize,
} from '@/utils/passportPhoto'
import { usePhotoCrop } from './usePhotoCrop'

export function usePassportPhoto() {
  const photo = shallowRef<ImageBitmap>()
  const mask = shallowRef<HTMLCanvasElement>()
  const canvas = ref<HTMLCanvasElement>()
  const size = ref<PhotoSize>(photoSizes[1])
  const resolution = ref('Otomatis')
  const background = ref<keyof typeof backgrounds>('Asli')
  const maxBytes = ref<number | null>()
  const loading = ref('')
  const error = ref('')
  const outputError = ref('')
  const output = ref<{ url: string; bytes: number; dpi: number; blob: Blob }>()
  const busy = computed(() => !!loading.value)
  const crop = usePhotoCrop(photo, size)
  const settings = computed(() => {
    if (!photo.value) return
    return {
      photo: photo.value,
      size: size.value,
      position: { ...crop.position },
      color: backgrounds[background.value],
      mask: mask.value,
    }
  })
  const availableDpi = computed(() =>
    photo.value ? Math.round(sourceDpi(photo.value, size.value, crop.position.zoom)) : 300,
  )
  const targetDpi = computed(() =>
    resolution.value === 'Otomatis' ? Math.max(300, Math.min(600, availableDpi.value)) : 300,
  )
  const dpi = computed(() => output.value?.dpi ?? targetDpi.value)
  const pixels = computed(() => photoPixels(size.value, dpi.value))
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
      if (canvas.value && settings.value) renderPhoto(canvas.value, settings.value)
    },
    { flush: 'post' },
  )

  watch(
    [settings, crop.dragging, maxBytes, busy, targetDpi],
    ([current, dragging, limit, loading, density], _, onCleanup) => {
      output.value = undefined
      outputError.value = ''
      if (!current || limit === null || loading || dragging) return
      const encoding = new AbortController()
      const timer = window.setTimeout(async () => {
        try {
          const result = await exportPhoto(current, density, limit, encoding.signal)
          if (encoding.signal.aborted) return
          if (!result.blob) {
            const minimum = Math.ceil(result.minimumBytes / 1024)
            outputError.value = `Agar foto tetap 300 DPI, naikkan batas ke ${minimum} KB atau lebih.`
            return
          }
          output.value = {
            blob: result.blob,
            url: URL.createObjectURL(result.blob),
            bytes: result.blob.size,
            dpi: result.dpi,
          }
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
    resolution,
    availableDpi,
    dpi,
    pixels,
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
