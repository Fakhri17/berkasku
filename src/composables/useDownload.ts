import { onUnmounted, shallowRef, ref, watch } from 'vue'

type ExportFile = { file: Blob; detail: string; preview?: Blob }
export type Download = { file: Blob; url: string; bytes: number; detail: string; preview?: string }

export class ExportError extends Error {}

export function useDownload(settings: () => unknown) {
  const result = shallowRef<Download>()
  const error = ref('')
  const exporting = ref(false)
  let job: AbortController | undefined

  function reset() {
    job?.abort()
    job = undefined
    exporting.value = false
    error.value = ''
    const previous = result.value
    if (previous) {
      URL.revokeObjectURL(previous.url)
      if (previous.preview && previous.preview !== previous.url) {
        URL.revokeObjectURL(previous.preview)
      }
      result.value = undefined
    }
  }

  watch(settings, reset, { deep: true })
  onUnmounted(reset)

  async function prepare(create: (signal: AbortSignal) => Promise<ExportFile>) {
    reset()
    job = new AbortController()
    const { signal } = job
    exporting.value = true
    try {
      const { file, detail, preview } = await create(signal)
      if (signal.aborted) return
      const url = URL.createObjectURL(file)
      result.value = {
        file,
        url,
        bytes: file.size,
        detail,
        preview: preview === file ? url : preview && URL.createObjectURL(preview),
      }
    } catch (cause) {
      if (!signal.aborted) {
        error.value =
          cause instanceof ExportError
            ? cause.message
            : 'Hasil gagal dibuat. Coba file lebih kecil atau kurangi jumlah halaman.'
      }
    } finally {
      if (!signal.aborted) exporting.value = false
    }
  }

  return { result, error, exporting, prepare }
}
