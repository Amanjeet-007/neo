import { Container } from "./container";
import { ScrollToTop } from "./scroll-to-top";

/** Shown instantly on navigation while the server renders the next page. */
export function PageLoading() {
  return (
    <Container className="py-16">
      <ScrollToTop />
      <div role="status" className="animate-pulse space-y-4">
        <span className="sr-only">Loading…</span>
        <div className="h-4 w-20 rounded-full bg-surface-2" />
        <div className="h-10 w-2/3 max-w-sm rounded-xl bg-surface-2" />
        <div className="h-4 w-full max-w-xl rounded-full bg-surface-2" />
        <div className="grid gap-5 pt-8 md:grid-cols-2 lg:grid-cols-3">
          <div className="h-56 rounded-3xl bg-surface-2" />
          <div className="hidden h-56 rounded-3xl bg-surface-2 md:block" />
          <div className="hidden h-56 rounded-3xl bg-surface-2 lg:block" />
        </div>
      </div>
    </Container>
  );
}
