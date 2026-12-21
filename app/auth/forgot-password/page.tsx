/**
 * Legacy route kept so old links do not 404.
 *
 * This page used to fake a password reset: it called setTimeout() and showed a
 * success screen without ever sending an email. /auth/forgot is the real
 * implementation (it calls supabase.auth.resetPasswordForEmail) and is what the
 * sign-in page links to.
 */
import { redirect } from "next/navigation"

export default function ForgotPasswordRedirect() {
  redirect("/auth/forgot")
}
