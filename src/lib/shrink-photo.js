// Makes a photo small enough to upload, in the browser. Drawing it again also removes hidden
// details, such as where it was taken, that phones store inside photos.
const LONGEST_SIDE = 2000
const QUALITY = 0.85

export async function shrinkPhoto(file) {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const context = canvas.getContext('2d')
  // JPEG has no transparency, so see-through parts become white.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', QUALITY) })
  if (!blob) throw new Error('The photo could not be prepared')
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' })
}
