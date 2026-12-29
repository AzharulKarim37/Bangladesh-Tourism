'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { PHOTO_BUCKET, adminClient, slugify } from '@/lib/admin'
import { parentColumns, destinationSchema, idSchema, recordSchemas } from '@/lib/admin-schemas'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'
import { storePhoto } from '@/lib/photos'

const refreshSite = () => revalidatePath('/', 'layout')

// ---------- Destinations ----------

async function saveTags(supabase, destinationId, names) {
  if (names.length) {
    const { error } = await supabase.from('tags')
      .upsert(names.map((name) => ({ name })), { onConflict: 'name', ignoreDuplicates: true })
    if (error) return error
  }
  const { data: tags, error: tagError } = await supabase.from('tags').select('id').in('name', names)
  if (tagError) return tagError

  const { error: clearError } = await supabase.from('destination_tags').delete().eq('destination_id', destinationId)
  if (clearError || !tags.length) return clearError
  const { error } = await supabase.from('destination_tags')
    .insert(tags.map((tag) => ({ destination_id: destinationId, tag_id: tag.id })))
  return error
}

// id is null for a new destination.
export async function saveDestination(id, previousState, formData) {
  const supabase = await adminClient()
  const result = destinationSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const { tags, ...values } = result.data
  // The address of a page never changes, so links and bookmarks keep working.
  const query = id === null
    ? supabase.from('destinations').insert({ ...values, slug: slugify(values.name) })
    : supabase.from('destinations').update(values).eq('id', idSchema.parse(id))
  const { data: place, error } = await query.select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })

  const tagError = await saveTags(supabase, place.id, tags)
  refreshSite()
  if (id === null) redirect(`/admin/destinations/${place.id}`)
  if (tagError) return failed(formData, { error: 'The place was saved, but its interests were not. Please save again.' })
  return saved()
}

export async function deleteDestination(id) {
  const supabase = await adminClient()
  const placeId = idSchema.parse(id)
  const { data: photos } = await supabase.from('destination_images').select('url').eq('destination_id', placeId)
  const { error } = await supabase.from('destinations').delete().eq('id', placeId)
  if (error?.code === '23503') {
    return { error: 'This place has bookings or is part of a trip plan. Untick "Published" to hide it instead.' }
  }
  if (error) return { error: databaseError(error) }

  await removeFiles(supabase, photos ?? [])
  refreshSite()
  redirect('/admin/destinations')
}

// ---------- Attractions, hotels, transport, journeys, categories, tips and contacts ----------

function recordSchema(table) {
  if (!Object.hasOwn(recordSchemas, table)) throw new Error('Unknown table')
  return recordSchemas[table]
}

// id is null for a new record. parentId is only used by tables that belong to a destination or a route.
export async function saveRecord(table, id, parentId, previousState, formData) {
  const supabase = await adminClient()
  const result = recordSchema(table).safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  let values = result.data
  if (id === null) {
    if (parentColumns[table]) values = { ...values, [parentColumns[table]]: idSchema.parse(parentId) }
    if (table === 'local_steps') {
      const { data: last } = await supabase.from('local_steps').select('position')
        .eq('local_route_id', values.local_route_id).order('position', { ascending: false }).limit(1).maybeSingle()
      values = { ...values, position: (last?.position ?? 0) + 1 }
    }
    if (table === 'categories') values = { ...values, slug: slugify(values.name) }
  }
  const { error } = id === null
    ? await supabase.from(table).insert(values)
    : await supabase.from(table).update(values).eq('id', idSchema.parse(id)).select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })

  refreshSite()
  return saved(id === null ? 'Added.' : 'Saved.')
}

export async function deleteRecord(table, id) {
  const supabase = await adminClient()
  recordSchema(table)
  const { error } = await supabase.from(table).delete().eq('id', idSchema.parse(id))
  if (error) return { error: databaseError(error) }
  refreshSite()
  return {}
}

// ---------- Photos ----------

function removeFiles(supabase, photos) {
  const paths = photos.map(({ url }) => url.split(`/${PHOTO_BUCKET}/`)[1]).filter(Boolean)
  return paths.length ? supabase.storage.from(PHOTO_BUCKET).remove(paths) : null
}

const photoSchema = z.object({
  alt_text: z.string().trim().min(1, 'Describe the photo').max(200, 'Use at most 200 characters'),
  credit: z.string().trim().max(200, 'Use at most 200 characters').transform((value) => value || null),
})

// The chosen spot, or null for the whole destination. Fails when the spot belongs to another place.
async function readSpot(supabase, destinationId, formData) {
  const value = formData.get('attraction_id')
  if (!value) return null
  const { data } = await supabase.from('attractions').select('id')
    .eq('id', idSchema.parse(value)).eq('destination_id', destinationId).maybeSingle()
  if (!data) throw new Error('This spot belongs to another place')
  return data.id
}

export async function savePhotoSpot(imageId, previousState, formData) {
  const supabase = await adminClient()
  const { data: photo } = await supabase.from('destination_images').select('id, destination_id').eq('id', idSchema.parse(imageId)).maybeSingle()
  if (!photo) return { error: 'This photo was deleted.' }
  const spot = await readSpot(supabase, photo.destination_id, formData)
  const { error } = await supabase.from('destination_images').update({ attraction_id: spot }).eq('id', photo.id)
  if (error) return { error: databaseError(error) }
  refreshSite()
  return { notice: 'Saved.' }
}

export async function uploadPhoto(destinationId, previousState, formData) {
  const supabase = await adminClient()
  const placeId = idSchema.parse(destinationId)
  const result = photoSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const spot = await readSpot(supabase, placeId, formData)
  const { path, problem } = await storePhoto(supabase, PHOTO_BUCKET, placeId, formData.get('file'))
  if (problem) return failed(formData, { fields: { file: [problem] } })

  const bucket = supabase.storage.from(PHOTO_BUCKET)
  const { count } = await supabase.from('destination_images')
    .select('*', { count: 'exact', head: true }).eq('destination_id', placeId).eq('is_cover', true)
  const { error } = await supabase.from('destination_images').insert({
    ...result.data, destination_id: placeId, url: bucket.getPublicUrl(path).data.publicUrl, is_cover: !count,
    ...(spot && { attraction_id: spot }),
  })
  if (error) {
    await bucket.remove([path])
    return failed(formData, { error: databaseError(error) })
  }
  refreshSite()
  return saved('Photo added.')
}

export async function makeCover(destinationId, imageId) {
  const supabase = await adminClient()
  const placeId = idSchema.parse(destinationId)
  const photos = () => supabase.from('destination_images')
  const { error } = await photos().update({ is_cover: true }).eq('id', idSchema.parse(imageId)).eq('destination_id', placeId)
  if (error) return { error: databaseError(error) }
  const { error: otherError } = await photos().update({ is_cover: false }).eq('destination_id', placeId).neq('id', imageId)
  refreshSite()
  return otherError ? { error: databaseError(otherError) } : {}
}

export async function deletePhoto(imageId) {
  const supabase = await adminClient()
  const { data: photo, error } = await supabase
    .from('destination_images').delete().eq('id', idSchema.parse(imageId)).select('url, destination_id, is_cover').maybeSingle()
  if (error) return { error: databaseError(error) }
  if (photo) await removeFiles(supabase, [photo])

  // Another photo takes over if the cover was deleted.
  if (photo?.is_cover) {
    const { data: next } = await supabase.from('destination_images')
      .select('id').eq('destination_id', photo.destination_id).order('id').limit(1).maybeSingle()
    if (next) await supabase.from('destination_images').update({ is_cover: true }).eq('id', next.id)
  }
  refreshSite()
  return {}
}

// ---------- Users ----------

const userSchema = z.object({ id: z.uuid(), role: z.enum(['user', 'admin']), is_active: z.boolean() })

export async function updateUser(id, role, isActive) {
  const supabase = await adminClient()
  const user = userSchema.parse({ id, role, is_active: isActive })
  const { error } = await supabase.rpc('admin_update_user', {
    user_id: user.id, new_role: user.role, new_is_active: user.is_active,
  })
  if (error?.code === '23514') return { error: 'You cannot change your own access.' }
  if (error) return { error: databaseError(error) }
  refreshSite()
  return {}
}
