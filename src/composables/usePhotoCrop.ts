import { reactive, ref, watch, type Ref } from 'vue'
import { cropBounds, type PhotoSize } from '@/utils/passportPhoto'

function clamp(value: number, limit: number) {
  return Math.max(-limit, Math.min(limit, value))
}

export function usePhotoCrop(photo: Ref<ImageBitmap | undefined>, size: Ref<PhotoSize>) {
  const position = reactive({ x: 0, y: 0, zoom: 1 })
  const dragging = ref(false)
  const pointers = new Map<number, PointerEvent>()

  function move(dx: number, dy: number) {
    if (!photo.value) return
    const bounds = cropBounds(photo.value, size.value, position.zoom)
    position.x = clamp(position.x + dx, Math.max(0, (bounds.width - 1) / 2))
    position.y = clamp(position.y + dy, Math.max(0, (bounds.height - 1) / 2))
  }

  function zoom(value: number) {
    const next = Math.min(3, Math.max(1, value))
    const ratio = next / position.zoom
    position.zoom = next
    move(position.x * (ratio - 1), position.y * (ratio - 1))
  }

  function pointerDown(event: PointerEvent) {
    if (event.button !== 0 || pointers.size >= 2) return
    const canvas = event.currentTarget as HTMLCanvasElement
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, event)
    dragging.value = true
  }

  function pointerMove(event: PointerEvent) {
    const last = pointers.get(event.pointerId)
    if (!last) return
    const canvas = event.currentTarget as HTMLCanvasElement
    const other = [...pointers.values()].find((p) => p.pointerId !== event.pointerId)
    if (other) {
      const distance = (p: PointerEvent) =>
        Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY)
      zoom((position.zoom * distance(event)) / Math.max(1, distance(last)))
    }
    move(
      (event.clientX - last.clientX) / canvas.clientWidth / pointers.size,
      (event.clientY - last.clientY) / canvas.clientHeight / pointers.size,
    )
    pointers.set(event.pointerId, event)
  }

  function pointerUp(event: PointerEvent) {
    pointers.delete(event.pointerId)
    dragging.value = pointers.size > 0
  }

  function reset() {
    pointers.clear()
    dragging.value = false
    Object.assign(position, { x: 0, y: 0, zoom: 1 })
  }

  watch(photo, reset)
  watch(size, () => move(0, 0))

  return { position, dragging, zoom, move, pointerDown, pointerMove, pointerUp, reset }
}
