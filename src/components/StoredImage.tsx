import { useEffect, useState } from "react"
import { api } from "@/lib/api"

/** Shows a photo kept in the database, with a plain block while it loads. */
export function StoredImage({
  id,
  alt,
  className,
  style,
}: {
  id: string
  alt: string
  className?: string
  style?: React.CSSProperties
}) {
  const [loaded, setLoaded] = useState<{ id: string; src: string | null } | null>(null)

  useEffect(() => {
    let active = true
    const show = (src: string | null) => active && setLoaded({ id, src })
    api.images.get(id).then(show, () => show(null))
    return () => {
      active = false
    }
  }, [id])

  const src = loaded?.id === id ? loaded.src : null
  if (!src) return <div className={`bg-emerald-700/10 ${className ?? ""}`} style={style} />
  return <img src={src} alt={alt} className={className} style={style} />
}
