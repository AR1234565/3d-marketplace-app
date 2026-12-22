/**
 * Strip shown at the top of every page when NEXT_PUBLIC_DEMO_MODE=true.
 *
 * A portfolio demo that pretends to be a live product is a lie the first visitor
 * discovers for themselves; saying it up front is what turns "unfinished" into
 * "scoped".
 */
export function DemoBanner() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return null

  return (
    <div className="w-full border-b border-border bg-muted/60 px-4 py-2 text-center text-xs text-muted-foreground">
      <span className="font-medium text-foreground">Portfolio demo.</span>{" "}
      Seeded catalogue, shared login accounts, Stripe test mode, data resets periodically.{" "}
      <a
        href="https://github.com/AR1234565/3d-marketplace-app"
        className="underline underline-offset-2 hover:text-foreground"
        target="_blank"
        rel="noreferrer"
      >
        Source on GitHub
      </a>
    </div>
  )
}
