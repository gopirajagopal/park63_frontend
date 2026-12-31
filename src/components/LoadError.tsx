import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

/** Tells visitors that loading failed, instead of looking like an empty page. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="rounded-2xl" role="alert">
      <CardContent className="py-10 text-center">
        <p className="font-medium">This could not be loaded</p>
        <p className="mt-1 text-muted-foreground">{message}</p>
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </CardContent>
    </Card>
  )
}
