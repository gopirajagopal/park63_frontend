import { api } from "@/lib/api"
import { formatDate } from "@/lib/format"
import { useLoad } from "@/lib/hooks"

const MONTH_MS = 30 * 24 * 60 * 60 * 1000
const load = async () => {
  const at = await api.backup.last()
  return { at, due: !at || Date.now() - new Date(at).getTime() > MONTH_MS }
}

/** The free plan has no automatic backups, so remind the admins every month. */
export function BackupReminder({ hasContent }: { hasContent: boolean }) {
  const { data } = useLoad(load)
  if (!hasContent || !data?.due) return null
  return (
    <p role="status" className="mb-4 rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-950">
      {data.at ? `The last backup was on ${formatDate(data.at)}.` : "No backup has been taken yet."}{" "}
      Please download one in Settings.
    </p>
  )
}
