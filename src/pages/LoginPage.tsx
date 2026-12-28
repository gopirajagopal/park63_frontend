import { Link, Navigate } from "react-router-dom"
import { useAdmin } from "@/lib/auth"
import { usePageTitle } from "@/lib/hooks"
import { SignInCard } from "@/components/SignInCard"

export default function LoginPage() {
  usePageTitle("Committee sign-in")
  const admin = useAdmin()
  if (admin.status === "allowed") return <Navigate to="/admin" replace />

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <SignInCard
        access={admin}
        title={<h1>Committee sign-in</h1>}
        description="For office bearers who update this site. Residents don't need to sign in here."
        refused="is not an admin of this site. Ask an existing admin to add this email, or use another account."
      >
        <div className="text-center">
          <Link to="/" className="inline-block py-2 text-sm text-muted-foreground hover:text-foreground">
            ← Back to homepage
          </Link>
        </div>
      </SignInCard>
    </main>
  )
}
