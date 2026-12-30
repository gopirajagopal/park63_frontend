import { useCallback } from "react"
import { Link, useParams } from "react-router-dom"
import { api } from "@/lib/api"
import { useLoad, usePageTitle } from "@/lib/hooks"
import { formatDate, formatDateTime } from "@/lib/format"
import { whatsappLink } from "@/lib/share"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { LoadError } from "@/components/LoadError"
import { StoredImage } from "@/components/StoredImage"
import { ArrowLeft, CalendarClock, MessageCircle, Pin, Tag } from "lucide-react"

export default function AnnouncementDetailPage() {
  const { id } = useParams<{ id: string }>()
  const load = useCallback(async () => ({ item: await api.announcements.get(id!) }), [id])
  const { data, error, reload, loading } = useLoad(load)
  const item = data?.item
  usePageTitle(item?.title ?? "Announcement")

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-muted-foreground sm:px-6">
        Loading…
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <LoadError message={error} onRetry={reload} />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-muted-foreground">Announcement not found.</p>
            <Button asChild variant="outline" className="mt-4">
              <Link to="/announcements">
                <ArrowLeft className="mr-1 h-4 w-4" /> Back to announcements
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Button asChild variant="ghost" size="sm" className="mb-8 -ml-2 rounded-full text-muted-foreground hover:text-emerald-800">
        <Link to="/announcements">
          <ArrowLeft className="mr-1 h-4 w-4" /> All announcements
        </Link>
      </Button>

      <div className="animate-fade-up flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="rounded-full capitalize">
          <Tag className="mr-1 h-3 w-3" /> {item.category}
        </Badge>
        {item.is_pinned && (
          <Badge className="rounded-full bg-emerald-700">
            <Pin className="mr-1 h-3 w-3" /> Pinned
          </Badge>
        )}
      </div>

      <h1
        className="font-display animate-fade-up mt-4 break-words text-3xl font-semibold leading-tight tracking-tight sm:text-5xl"
        style={{ animationDelay: "0.08s" }}
      >
        {item.title}
      </h1>

      <div
        className="animate-fade-up mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground"
        style={{ animationDelay: "0.15s" }}
      >
        <span className="flex items-center gap-1.5">
          <CalendarClock className="h-4 w-4" />
          Published {formatDateTime(item.created_at)}
        </span>
        {item.updated_at &&
          formatDate(item.updated_at) !== formatDate(item.created_at) && (
            <span className="flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4" />
              Updated {formatDateTime(item.updated_at)}
            </span>
          )}
      </div>

      {item.pages?.length ? (
        <div className="mt-8 space-y-4">
          {item.pages.map((page, i) => (
            <StoredImage
              key={page}
              id={page}
              alt={`Page ${i + 1} of ${item.pages!.length}`}
              className="min-h-60 w-full rounded-lg border shadow-sm"
            />
          ))}
        </div>
      ) : item.image_id && (
        <StoredImage
          id={item.image_id}
          alt=""
          className="animate-fade-up mt-8 max-h-[520px] w-full rounded-2xl object-contain shadow-lg shadow-emerald-900/10"
          style={{ animationDelay: "0.2s" }}
        />
      )}

      <Separator className="my-8" />

      <div className="prose-neutral max-w-none">
        <p className="whitespace-pre-wrap break-words text-lg leading-relaxed text-foreground/90">
          {item.content}
        </p>
      </div>

      <Button asChild variant="outline" size="lg" className="mt-8 rounded-full">
        <a href={whatsappLink(item)} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="mr-1 h-4 w-4" /> Share on WhatsApp
        </a>
      </Button>
    </article>
  )
}
