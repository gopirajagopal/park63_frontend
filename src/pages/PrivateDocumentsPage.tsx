import { useState } from "react"
import { Link } from "react-router-dom"
import { api, errorMessage } from "@/lib/api"
import { logOut, useReader } from "@/lib/auth"
import { useLoad, usePageTitle } from "@/lib/hooks"
import { DocumentList } from "@/components/DocumentList"
import { LoadError } from "@/components/LoadError"
import { PageHero } from "@/components/PageHero"
import { SignInCard } from "@/components/SignInCard"
import { ErrorNote } from "@/components/admin/ErrorNote"
import { Button } from "@/components/ui/button"

export default function PrivateDocumentsPage() {
  const reader = useReader()
  return (
    <div>
      <PageHero
        eyebrow="Resource Centre"
        title="Private documents"
        description="SOPs and other internal files, for people the committee has added"
      />
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        {reader.status === "allowed" ? (
          <PrivateList key={reader.email} email={reader.email} />
        ) : (
          <div className="flex justify-center">
            <SignInCard
              access={reader}
              title={<h2>Sign in to view</h2>}
              description="Use the Google account that the committee has added for you."
              refused="has not been added yet. Ask the committee to add this email, or use another account."
            >
              <div className="text-center">
                <Link
                  to="/documents"
                  className="inline-block py-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Public documents
                </Link>
              </div>
            </SignInCard>
          </div>
        )}
      </div>
    </div>
  )
}

function PrivateList({ email }: { email: string }) {
  usePageTitle("Private documents")
  const { data, error, reload } = useLoad(api.documents.listPrivate)
  const [logoutError, setLogoutError] = useState("")
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">
          Signed in as <b className="break-all">{email}</b>. If Google Drive says you need access, open
          the file with this same account.
        </p>
        <Button
          variant="outline"
          onClick={() => logOut().catch((e) => setLogoutError(errorMessage(e)))}
        >
          Sign out
        </Button>
      </div>
      <ErrorNote message={logoutError} />
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : data.length === 0 ? (
        <p className="text-muted-foreground">No private documents yet.</p>
      ) : (
        <DocumentList documents={data} />
      )}
    </div>
  )
}
