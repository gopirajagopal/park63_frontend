/** Photos live in the database, where one record can hold at most 1 MB. */
export const MAX_IMAGE_CHARS = 600_000
const MAX_SIDE = 1280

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
    for (const quality of [0.82, 0.65]) {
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
