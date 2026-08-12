import { supabase } from './supabase'

const BUCKET = 'media'

// Upload a file to the private media bucket under a folder prefix.
// Returns the stored object path (persist this in the row), or throws.
export async function uploadToMedia(file: File, prefix: string): Promise<string> {
  const safe = file.name.replace(/[^\w.\-]+/g, '_')
  const path = `${prefix}/${Date.now()}_${safe}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) throw error
  return path
}

// Turn a stored object path into a temporary signed URL for viewing/download.
export async function signedMediaUrl(path: string, expiresInSec = 3600): Promise<string | null> {
  if (!path) return null
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresInSec)
  if (error) return null
  return data?.signedUrl ?? null
}

// Open a stored file in a new tab via a fresh signed URL.
export async function openMediaFile(path: string) {
  const url = await signedMediaUrl(path)
  if (url) window.open(url, '_blank', 'noopener,noreferrer')
}
