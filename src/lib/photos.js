import 'server-only'

const MAX_PHOTO_BYTES = 4 * 1024 * 1024

export const STORY_BUCKET = 'story-images'
export const storyPhotoUrl = (path) => `${process.env.SUPABASE_URL}/storage/v1/object/public/${STORY_BUCKET}/${path}`

// Checks the file's first bytes, because its name and declared type can be wrong.
function photoType(bytes) {
  const ascii = (start, end) => String.fromCharCode(...bytes.slice(start, end))
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return ['image/jpeg', 'jpg']
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return ['image/png', 'png']
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return ['image/webp', 'webp']
  return null
}

// Hidden details, such as the location, are kept in Exif or XMP blocks. The browser removes them before
// sending a photo (lib/shrink-photo.js), so finding one means that this step was skipped.
const hiddenBlocks = {
  jpg: ['Exif\0\0', 'http://ns.adobe.com/xap/'],
  png: ['eXIf', 'XML:com.adobe.xmp', 'Raw profile type'],
  webp: ['EXIF', 'XMP '],
}
const hasHiddenDetails = (bytes, extension) => hiddenBlocks[extension].some((block) => Buffer.from(bytes.buffer).includes(block, 0, 'latin1'))

export const hasFile = (file) => file instanceof File && file.size > 0

// Stores a photo under a random name in `folder`. Returns { path } or { problem }.
export async function storePhoto(supabase, bucket, folder, file) {
  if (!hasFile(file)) return { problem: 'Choose a photo' }
  if (file.size > MAX_PHOTO_BYTES) return { problem: 'The photo must be 4 MB or smaller' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = photoType(bytes)
  if (!type) return { problem: 'Use a JPG, PNG or WebP photo' }

  const [contentType, extension] = type
  if (hasHiddenDetails(bytes, extension)) return { problem: 'The photo was not ready. Please choose it again.' }
  const path = `${folder}/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType, cacheControl: '31536000' })
  if (error) {
    console.error('Upload error:', error)
    return { problem: 'The photo could not be uploaded. Please try again.' }
  }
  return { path }
}
