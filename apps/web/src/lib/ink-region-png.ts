/**
 * ZNE-004: the last step of a region export. The picture's content is decided in core (`regionImages`); this
 * turns one cropped SVG into PNG bytes with the browser's canvas and saves it. A browser without a canvas gets
 * a refusal the screen shows, never a broken file.
 */
import type { RegionImage } from '@learning-hub/core/zones/index'

export async function svgToPngBlob(
  image: Pick<RegionImage, 'svg' | 'width' | 'height'>,
): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([image.svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('image'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, image.width, image.height)
    ctx.drawImage(img, 0, 0, image.width, image.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function saveBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
