import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision'
import simdLoader from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import simdBinary from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import loader from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url'
import binary from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url'

export async function portraitMask(photo: ImageBitmap, signal: AbortSignal) {
  const simd = await FilesetResolver.isSimdSupported()
  signal.throwIfAborted()
  const segmenter = await ImageSegmenter.createFromOptions(
    {
      wasmLoaderPath: simd ? simdLoader : loader,
      wasmBinaryPath: simd ? simdBinary : binary,
    },
    {
      baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}selfie_segmenter.tflite` },
      runningMode: 'IMAGE',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    },
  )

  try {
    signal.throwIfAborted()
    const scale = Math.min(1, 768 / Math.max(photo.width, photo.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(photo.width * scale))
    canvas.height = Math.max(1, Math.round(photo.height * scale))
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(photo, 0, 0, canvas.width, canvas.height)

    const result = segmenter.segment(canvas)
    try {
      const mask = result.confidenceMasks?.[0]
      if (!mask) return null
      const confidence = mask.getAsFloat32Array()
      canvas.width = mask.width
      canvas.height = mask.height
      const pixels = ctx.createImageData(mask.width, mask.height)
      let foreground = 0
      for (let i = 0; i < confidence.length; i++) {
        const alpha = Math.min(1, Math.max(0, (confidence[i]! - 0.3) / 0.45))
        pixels.data[4 * i + 3] = 255 * alpha * alpha * (3 - 2 * alpha)
        if (alpha > 0.5) foreground++
      }
      if (foreground < confidence.length * 0.01) return null
      ctx.putImageData(pixels, 0, 0)
      return canvas
    } finally {
      result.close()
    }
  } finally {
    segmenter.close()
  }
}
