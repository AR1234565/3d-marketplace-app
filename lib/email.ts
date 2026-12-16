import { Resend } from "resend";
import { createLogger } from "@/lib/logger";

const log = createLogger("email");

let resendClient: Resend | null = null;

function getResend(): Resend | null {
  if (resendClient) return resendClient;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  resendClient = new Resend(apiKey);
  return resendClient;
}

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

/**
 * Fire-and-forget transactional email. Degrades gracefully (logs + no-op) when
 * RESEND_API_KEY isn't set, same pattern as Stripe features degrading when
 * STRIPE_SECRET_KEY is unset — never throws into the caller's request path.
 */
export async function sendEmail({ to, subject, html }: SendEmailParams): Promise<boolean> {
  const resend = getResend();
  if (!resend) {
    log.warn("email_skipped_not_configured", { to, subject });
    return false;
  }

  const from = process.env.EMAIL_FROM || "onboarding@resend.dev";

  try {
    const { error } = await resend.emails.send({ from, to, subject, html });
    if (error) {
      log.error("email_send_failed", { err: error.message, to, subject });
      return false;
    }
    return true;
  } catch (err: any) {
    log.error("email_send_exception", { err: err?.message, to, subject });
    return false;
  }
}

interface ReceiptLineItem {
  title: string;
  priceCents: number;
  quantity: number;
}

/**
 * Order confirmation + receipt, sent once per completed checkout. Called from the
 * Stripe webhook right after complete_stripe_checkout succeeds, using data already
 * in scope there (no extra DB round-trip).
 */
export async function sendOrderReceiptEmail(params: {
  to: string;
  orderId: string;
  items: ReceiptLineItem[];
  totalAmountCents: number;
}): Promise<void> {
  const { to, orderId, items, totalAmountCents } = params;

  const rows = items
    .map(
      (item) => `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #eee;">${item.title}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">$${((item.priceCents * item.quantity) / 100).toFixed(2)}</td>
        </tr>`
    )
    .join("");

  const html = `
    <h2>Thanks for your purchase!</h2>
    <p>Order <strong>${orderId}</strong> is confirmed. Your downloads are available now from your <a href="${process.env.NEXT_PUBLIC_APP_URL || ""}/orders/${orderId}">order page</a>.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <thead>
        <tr>
          <th style="text-align:left;padding:8px;border-bottom:2px solid #333;">Item</th>
          <th style="text-align:center;padding:8px;border-bottom:2px solid #333;">Qty</th>
          <th style="text-align:right;padding:8px;border-bottom:2px solid #333;">Price</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p style="text-align:right;font-size:1.1em;"><strong>Total: $${(totalAmountCents / 100).toFixed(2)}</strong></p>
    <p style="color:#666;font-size:0.9em;">This is your receipt for this purchase — keep it for your records.</p>
  `;

  await sendEmail({ to, subject: `Order confirmed — receipt for order ${orderId.slice(0, 8)}`, html });
}

/**
 * Ops alert for failures that need a human to look (webhook, checkout, download).
 * Sent to OPS_ALERT_EMAIL; no-op if that's unset even when Resend itself is configured,
 * so alerting can be enabled independently of other transactional email use.
 */
export async function sendOpsAlert(subject: string, details: Record<string, unknown>): Promise<void> {
  const to = process.env.OPS_ALERT_EMAIL;
  if (!to) {
    log.warn("ops_alert_skipped_no_recipient", { subject });
    return;
  }

  const rows = Object.entries(details)
    .map(([key, value]) => `<tr><td style="padding:4px 8px;font-weight:bold;">${key}</td><td style="padding:4px 8px;">${String(value)}</td></tr>`)
    .join("");

  await sendEmail({
    to,
    subject: `[ALERT] ${subject}`,
    html: `<h2>${subject}</h2><table>${rows}</table>`,
  });
}
