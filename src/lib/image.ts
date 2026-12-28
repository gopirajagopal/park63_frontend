/**
 * About 120 KB a photo. The free plan sends 10 GB a month from the database, so
 * small photos decide how many people can visit.
 */
export const MAX_IMAGE_CHARS = 160_000
const MAX_SIDE = 1080

const STORE = "park63-photos"
const MAX_KEPT = 80

/**
 * Keeps photos on the visitor's device, so each is downloaded only once. A photo
 * never changes under the same id, so a kept copy is never out of date.
 */
export async function keptPhoto(id: string, load: () => Promise<string | null>) {
  const key = `/photo/${id}`
  // Missing in private windows of some browsers. The site works without it.
  const store = await globalThis.caches?.open(STORE).catch(() => undefined)
  const found = await store?.match(key).catch(() => undefined)
  if (found) return found.text()
  const data = await load()
  if (data && store) {
    try {
      const keys = await store.keys()
      if (keys.length >= MAX_KEPT) await store.delete(keys[0])
      await store.put(key, new Response(data))
    } catch {
      // The device is full. Nothing to do.
    }
  }
  return data
}

/**
 * Shrinks a photo and re-encodes it as JPEG. Re-encoding also means only real
 * pictures get through, whatever the file claims to be, and drops location data.
 */
export async function prepareImage(file: File): Promise<string> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error("This file could not be read as a photo. Please use a JPEG or PNG.")
  }
  let side = Math.min(MAX_SIDE, Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")!
  for (; side >= 320; side = Math.floor(side * 0.75)) {
    const scale = side / Math.max(bitmap.width, bitmap.height)
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    ctx.fillStyle = "#fff" // transparent areas would otherwise turn black
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.8, 0.65, 0.5]) {
      const data = canvas.toDataURL("image/jpeg", quality)
      if (data.length <= MAX_IMAGE_CHARS) return data
    }
  }
  // Small originals skip the loop above.
  if (Math.max(bitmap.width, bitmap.height) < 320) {
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0)
    return canvas.toDataURL("image/jpeg", 0.9)
  }
  throw new Error("This photo is too detailed to save. Please try a smaller one.")
}
