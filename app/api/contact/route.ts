import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { createRequestLogger } from '@/lib/logger';
import { sendEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

const ContactSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().max(80).optional().default(''),
  email: z.string().trim().email().max(200),
  subject: z.string().trim().max(120).optional().default(''),
  message: z.string().trim().min(10).max(5000),
});

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_HOUR = 5;

/** Contact submissions are user input and end up in an HTML email. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

/**
 * POST /api/contact — the contact form previously had no submit handler at all,
 * so clicking "Send Message" did nothing. This delivers to OPS_ALERT_EMAIL and
 * reports honestly when email is not configured rather than faking success.
 */
export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, 'api.contact');
  try {
    const ip = getClientIp(req);
    const limited = checkRateLimit(`contact:${ip}`, {
      windowMs: WINDOW_MS,
      max: MAX_PER_HOUR,
    });
    if (!limited.allowed) {
      return NextResponse.json(
        { error: 'Too many messages from this address. Please try again later.' },
        { status: 429 }
      );
    }

    const parsed = ContactSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            'Please provide your name, a valid email address, and a message of at least 10 characters.',
        },
        { status: 400 }
      );
    }

    const { firstName, lastName, email, subject, message } = parsed.data;

    const to = process.env.OPS_ALERT_EMAIL;
    if (!process.env.RESEND_API_KEY || !to) {
      log.warn('contact_not_configured', {});
      return NextResponse.json(
        {
          error:
            'The contact form is not configured on this deployment (no mail provider). Please email us directly.',
          code: 'EMAIL_NOT_CONFIGURED',
        },
        { status: 503 }
      );
    }

    const sender = `${firstName} ${lastName}`.trim();
    const delivered = await sendEmail({
      to,
      subject: `Contact form: ${subject || 'no subject'}`,
      html: `
        <h2>Contact form submission</h2>
        <table style="border-collapse:collapse">
          <tr><td style="padding:4px 8px;font-weight:bold">From</td><td style="padding:4px 8px">${escapeHtml(sender)}</td></tr>
          <tr><td style="padding:4px 8px;font-weight:bold">Email</td><td style="padding:4px 8px">${escapeHtml(email)}</td></tr>
          <tr><td style="padding:4px 8px;font-weight:bold">Topic</td><td style="padding:4px 8px">${escapeHtml(subject || '(none)')}</td></tr>
        </table>
        <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
      `,
    });

    if (!delivered) {
      return NextResponse.json(
        { error: 'Your message could not be sent right now. Please try again later.', code: 'SEND_FAILED' },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    log.error('contact_failed', { err: e?.message || e });
    return NextResponse.json(
      { error: 'Could not send your message. Please try again.' },
      { status: 500 }
    );
  }
}
