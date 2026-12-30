import { onUnmounted, ref, shallowRef } from 'vue'
import { decodeDocumentImage } from '@/utils/documents'

type Resize = (width: number, height: number) => { width: number; height: number }

async function readImage(file: File, resize?: Resize) {
  const { image } = await decodeDocumentImage(file)
  if (!resize) return image
  const { width, height } = resize(image.width, image.height)
  if (width === image.width && height === image.height) return image
  try {
    return await createImageBitmap(image, {
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: 'high',
    })
  } finally {
    image.close()
  }
}

export function useLocalImage(resize?: Resize) {
  const photo = shallowRef<ImageBitmap>()
  const loading = ref(false)
  const fileError = ref('')
  let disposed = false

  function clear() {
    photo.value?.close()
    photo.value = undefined
    fileError.value = ''
  }

  onUnmounted(() => {
    disposed = true
    clear()
  })

  async function open(files: File[]) {
    if (loading.value) return
    if (files.length !== 1) {
      fileError.value = 'Pilih satu gambar saja.'
      return
    }
    clear()
    loading.value = true
    try {
      const image = await readImage(files[0]!, resize)
      if (disposed) image.close()
      else photo.value = image
    } catch {
      fileError.value = 'Gambar tidak bisa dibuka. Pilih JPG atau PNG yang tidak rusak.'
    } finally {
      loading.value = false
    }
  }

  return { photo, loading, fileError, open, clear }
}
