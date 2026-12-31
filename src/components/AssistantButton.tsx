import { lazy, Suspense, useState } from "react"
import { MessageCircleQuestion } from "lucide-react"

const Assistant = lazy(() => import("@/components/Assistant"))

/** The chat loads only when someone opens it, then keeps the conversation. */
export function AssistantButton() {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  return (
    <>
      {!open && (
        <button
          onClick={() => {
            setUsed(true)
            setOpen(true)
          }}
          className="fixed right-4 bottom-4 z-40 flex h-12 items-center gap-2 rounded-full bg-emerald-800 px-5 text-sm font-medium text-white shadow-lg hover:bg-emerald-900"
        >
          <MessageCircleQuestion className="h-5 w-5" /> Ask Park63
        </button>
      )}
      {used && (
        <Suspense fallback={null}>
          <Assistant open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
