import { useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { errorMessage } from "@/lib/api"
import { logOut, signIn, useAdmin } from "@/lib/auth"
import { usePageTitle } from "@/lib/hooks"
import { ErrorNote } from "@/components/admin/ErrorNote"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Loader2 } from "lucide-react"

// The person closed the Google window, which is not an error.
const CANCELLED = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"]

export default function LoginPage() {
  usePageTitle("Committee sign-in")
  const admin = useAdmin()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  if (admin.status === "admin") return <Navigate to="/admin" replace />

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

  const waiting = busy || admin.status === "loading"

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <img src="/logo.png" alt="" className="mx-auto mb-2 h-14 w-auto" />
          <CardTitle className="text-xl">
            <h1>Committee sign-in</h1>
          </CardTitle>
          <CardDescription>
            For office bearers who update this site. Residents don't need to sign in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ErrorNote message={error || (admin.status === "error" ? admin.message : "")} />
          {admin.status === "not-admin" && (
            <p role="alert" className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-950">
              <b className="break-all">{admin.email}</b> is not an admin of this site. Ask an existing
              admin to add this email, or use another account.
            </p>
          )}
          {admin.status === "not-admin" ? (
            <Button size="lg" className="w-full" disabled={waiting} onClick={() => run(logOut)}>
              Use another account
            </Button>
          ) : (
            <Button size="lg" className="w-full" disabled={waiting} onClick={() => run(signIn)}>
              {waiting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign in with Google
            </Button>
          )}
          <div className="text-center">
            <Link to="/" className="inline-block py-2 text-sm text-muted-foreground hover:text-foreground">
              ← Back to homepage
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
