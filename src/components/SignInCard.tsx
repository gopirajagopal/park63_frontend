import { useState, type ReactNode } from "react"
import { errorMessage } from "@/lib/api"
import { logOut, signIn, type Access } from "@/lib/auth"
import { ErrorNote } from "@/components/admin/ErrorNote"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2 } from "lucide-react"

// The person closed the Google window, which is not an error.
const CANCELLED = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"]

export function SignInCard({
  access,
  title,
  description,
  refused,
  children,
}: {
  access: Access
  title: ReactNode
  description: string
  /** Shown after the email of someone who isn't on the list. */
  refused?: string
  children?: ReactNode
}) {
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setError("")
    setBusy(true)
    try {
      await action()
    } catch (e) {
      if (!CANCELLED.includes((e as { code?: string }).code ?? "")) setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const waiting = busy || access.status === "loading"

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <img src="/logo.png" alt="" className="mx-auto mb-2 h-14 w-auto" />
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ErrorNote message={error || (access.status === "error" ? access.message : "")} />
        {access.status === "refused" && (
          <p role="alert" className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-950">
            <b className="break-all">{access.email}</b> {refused}
          </p>
        )}
        {access.status === "refused" ? (
          <Button size="lg" className="w-full" disabled={waiting} onClick={() => run(logOut)}>
            Use another account
          </Button>
        ) : (
          <Button size="lg" className="w-full" disabled={waiting} onClick={() => run(signIn)}>
            {waiting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign in with Google
          </Button>
        )}
        {children}
      </CardContent>
    </Card>
  )
}
