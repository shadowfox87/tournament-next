import { Error as ErrorView } from '@omega/error'
import { Header } from '@ui/header'

/**
 * What an editor-only page returns to anyone else. Return it: never throw `notFound()` or `forbidden()` there.
 * `app/loading.tsx` is already on screen when the session answers, and a thrown refusal is drawn by the client bundle,
 * so the loading screen stayed forever whenever that didn't load. Returned, it comes in the HTML like any page.
 */
export const Forbidden = () => (
  <>
    <Header />
    <main className="min-h-dvh bg-space-000 pt-16">
      <ErrorView errorCode={403} />
    </main>
  </>
)
