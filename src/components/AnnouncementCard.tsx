import { Link } from "react-router-dom"
import type { Announcement } from "@/lib/api"
import { formatDate } from "@/lib/format"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { StoredImage } from "@/components/StoredImage"
import { ArrowRight, Pin } from "lucide-react"

export function AnnouncementCard({ announcement: a }: { announcement: Announcement }) {
  return (
    <Link to={`/announcements/${a.id}`} className="group block h-full">
      <Card
        className={`card-lift h-full overflow-hidden rounded-2xl p-0 ${
          a.is_pinned ? "border-emerald-600/60 ring-1 ring-emerald-600/20" : ""
        }`}
      >
        {a.image_id && (
          <div className="img-zoom">
            <StoredImage id={a.image_id} alt="" className={`h-44 w-full object-cover ${a.pages?.length ? "object-top" : ""}`} />
          </div>
        )}
        <CardHeader className="pt-5">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="font-display text-lg font-semibold leading-snug">
              {a.is_pinned && (
                <Pin className="mr-1 inline h-4 w-4 text-emerald-700" />
              )}
              {a.title}
            </CardTitle>
            <Badge variant="secondary" className="shrink-0 capitalize">
              {a.category}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {formatDate(a.created_at)}
            {!!a.pages?.length && ` · PDF, ${a.pages.length} ${a.pages.length === 1 ? "page" : "pages"}`}
          </p>
        </CardHeader>
        <CardContent className="pb-5">
          <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {a.content}
          </p>
          <span className="mt-3 inline-flex items-center text-sm font-medium text-emerald-700 opacity-0 transition-opacity group-hover:opacity-100">
            Read more <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </span>
        </CardContent>
      </Card>
    </Link>
  )
}
