import { shrink } from "@/lib/image"

export const MAX_PAGES = 10
const PAGE_SIDE = 1600
/** About 225 KB a page, which keeps small print readable. */
const PAGE_CHARS = 300_000
const COVER_SIDE = 640
const COVER_CHARS = 80_000

export const isPdf = (file: File) =>
  file.type === "application/pdf" || /\.pdf$/i.test(file.name)

/**
 * Turns a PDF into pictures, one per page, plus a small cover of the first page.
 * Pictures open on every phone, and are smaller to send than most PDFs.
 */
export async function pdfToPictures(file: File): Promise<{ cover: string; pages: string[] }> {
  // Loaded only when an admin picks a PDF, so it costs visitors nothing.
  const [pdfjs, { default: PdfWorker }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs?worker"),
  ])
  const port = new PdfWorker()
  const worker = pdfjs.PDFWorker.create({ port })
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), worker })
  try {
    const pdf = await task.promise.catch((e: { name?: string }) => {
      throw new Error(
        e?.name === "PasswordException"
          ? "This PDF has a password. Save a copy without one and try again."
          : "This file could not be read as a PDF."
      )
    })
    if (pdf.numPages > MAX_PAGES) {
      throw new Error(
        `This PDF has ${pdf.numPages} pages and the limit is ${MAX_PAGES}. Put it in Google Drive and add it under Documents.`
      )
    }
    const pages: string[] = []
    let cover = ""
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const { width, height } = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: PAGE_SIDE / Math.max(width, height) })
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(viewport.width))
      canvas.height = Math.max(1, Math.round(viewport.height))
      await page.render({ canvas, viewport, background: "#fff" }).promise
      const picture = shrink(canvas, PAGE_SIDE, PAGE_CHARS)
      if (n === 1) cover = shrink(canvas, COVER_SIDE, COVER_CHARS) ?? ""
      if (!picture || !cover) throw new Error(`Page ${n} of this PDF is too detailed to save.`)
      pages.push(picture)
      canvas.width = canvas.height = 0 // frees memory on phones
    }
    return { cover, pages }
  } finally {
    await task.destroy()
    worker.destroy()
    port.terminate()
  }
}
