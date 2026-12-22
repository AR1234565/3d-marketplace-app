"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { supabaseClient } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"

/**
 * One-click demo sign-in.
 *
 * These are real accounts with public credentials, created by
 * scripts/create-demo-users.py. Rendered only when NEXT_PUBLIC_DEMO_MODE=true so
 * a production deployment never shows them.
 */
const ACCOUNTS = [
  {
    label: "Enter as buyer",
    hint: "browse, favourite, buy with a Stripe test card",
    email: "demo.buyer@tvs-cube.dev",
    password: "DemoBuyer123!",
  },
  {
    label: "Enter as creator",
    hint: "6 published models, analytics, upload flow",
    email: "demo.creator@tvs-cube.dev",
    password: "DemoCreator123!",
  },
]

export function DemoLoginPanel() {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return null

  const signIn = async (account: (typeof ACCOUNTS)[number]) => {
    setBusy(account.email)
    setError("")
    const { error: signInError } = await supabaseClient.auth.signInWithPassword({
      email: account.email,
      password: account.password,
    })
    if (signInError) {
      setError(signInError.message)
      setBusy(null)
      return
    }
    router.push("/dashboard")
    router.refresh()
  }

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
      <div>
        <p className="text-sm font-medium">Just looking? Skip the sign-up.</p>
        <p className="text-xs text-muted-foreground">
          Shared demo accounts. Data resets periodically and payments use Stripe test mode.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {ACCOUNTS.map((account) => (
          <Button
            key={account.email}
            variant="outline"
            className="h-auto flex-col items-start gap-0.5 py-2 text-left"
            disabled={busy !== null}
            onClick={() => signIn(account)}
          >
            <span className="text-sm font-medium">
              {busy === account.email ? "Signing in…" : account.label}
            </span>
            <span className="text-[11px] font-normal text-muted-foreground">{account.hint}</span>
          </Button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
