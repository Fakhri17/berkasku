import { computed, onUnmounted, reactive, ref, shallowRef, watch, watchEffect } from 'vue'
import { decodeDocumentImage } from '@/utils/documents'
import {
  drawBlock,
  exportDocument,
  renderDocument,
  type Block,
  type Watermark,
} from '@/utils/watermark'

function point(event: PointerEvent) {
  const bounds = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
    y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
  }
}

export function useWatermark() {
  const source = shallowRef<Awaited<ReturnType<typeof decodeDocumentImage>>>()
  const canvas = ref<HTMLCanvasElement>()
  const mark = reactive<Watermark>({
    text: 'Hanya untuk lamaran kerja',
    size: 3,
    color: '#171717',
    transparency: 60,
    angle: -30,
    tiled: true,
  })
  const blocks = ref<Block[]>([])
  const drawing = ref(false)
  const draft = ref<Block>()
  const zoom = ref(1)
  const busy = ref(false)
  const error = ref('')
  const result = ref<{ url: string; size: number }>()
  const format = computed(() => (source.value?.type === 'image/png' ? 'PNG' : 'JPG'))
  const canSave = computed(
    () =>
      !!source.value &&
      !busy.value &&
      !draft.value &&
      (!!mark.text.trim() || !!blocks.value.length),
  )
  let start: { id: number; x: number; y: number } | undefined
  let disposed = false

  function clearResult() {
    if (result.value) URL.revokeObjectURL(result.value.url)
    result.value = undefined
  }

  function cancelBlock() {
    start = undefined
    draft.value = undefined
  }

  function clearImage() {
    cancelBlock()
    clearResult()
    source.value?.image.close()
    source.value = undefined
    blocks.value = []
    zoom.value = 1
    drawing.value = false
    error.value = ''
  }

  onUnmounted(() => {
    disposed = true
    clearImage()
  })

  async function pickImage(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file || busy.value) return
    clearImage()
    busy.value = true
    try {
      const decoded = await decodeDocumentImage(file)
      if (disposed) decoded.image.close()
      else source.value = decoded
    } catch {
      error.value = 'Gambar tidak bisa dibuka. Pilih file JPG atau PNG yang tidak rusak.'
    } finally {
      busy.value = false
    }
  }

  function beginBlock(event: PointerEvent) {
    if (!drawing.value || busy.value || start || event.button !== 0) return
    canvas.value?.setPointerCapture(event.pointerId)
    start = { id: event.pointerId, ...point(event) }
    updateBlock(event)
  }

  function updateBlock(event: PointerEvent) {
    if (event.pointerId !== start?.id) return
    const { x, y } = point(event)
    draft.value = {
      left: Math.min(start.x, x),
      top: Math.min(start.y, y),
      right: Math.max(start.x, x),
      bottom: Math.max(start.y, y),
    }
  }

  function finishBlock(event: PointerEvent) {
    if (event.pointerId !== start?.id) return
    updateBlock(event)
    const box = draft.value
    if (box && box.right > box.left && box.bottom > box.top) blocks.value.push(box)
    cancelBlock()
  }

  watch([mark, blocks], clearResult, { deep: true })
  watchEffect(
    () => {
      if (!canvas.value || !source.value) return
      const ctx = renderDocument(canvas.value, source.value.image, mark, blocks.value, true)
      if (draft.value) drawBlock(ctx, draft.value)
    },
    { flush: 'post' },
  )

  async function download() {
    if (!source.value || !canSave.value) return
    busy.value = true
    error.value = ''
    try {
      if (!result.value) {
        const { image, type } = source.value
        const blob = await exportDocument(image, type, mark, blocks.value)
        if (disposed) return
        result.value = { url: URL.createObjectURL(blob), size: blob.size }
      }
      const link = document.createElement('a')
      link.href = result.value.url
      link.download = `berkasku-watermark.${format.value.toLowerCase()}`
      link.click()
    } catch {
      error.value = 'Gambar gagal disimpan. Coba gunakan gambar dengan resolusi lebih kecil.'
    } finally {
      busy.value = false
    }
  }

  return {
    source,
    canvas,
    mark,
    blocks,
    drawing,
    draft,
    zoom,
    busy,
    error,
    result,
    format,
    canSave,
    pickImage,
    clearImage,
    beginBlock,
    updateBlock,
    finishBlock,
    cancelBlock,
    download,
  }
}
