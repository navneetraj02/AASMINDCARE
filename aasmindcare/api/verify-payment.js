const crypto = require('crypto');
const nodemailer = require('nodemailer');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function verifySignedToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;

  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseFormBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    const params = new URLSearchParams(req.body);
    return {
      action: params.get('action') || '',
      token: params.get('token') || '',
    };
  }
  return {};
}

function pageShell(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} - AAS MIND CARE</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:'Segoe UI',Arial,sans-serif;background:linear-gradient(180deg,#ebe3fd 0%,#faf7ff 100%);color:#2d2654;">
  <div style="width:100%;max-width:520px;background:#ffffff;border:1px solid #e4dcfb;border-radius:22px;padding:30px 28px;box-shadow:0 24px 50px -20px rgba(74,54,148,0.28);">
    ${bodyHtml}
  </div>
</body>
</html>`;
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  const secret = process.env.APPROVAL_SECRET;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const adminEmail = process.env.ADMIN_EMAIL || smtpUser || 'aasmindcare@gmail.com';
  const siteUrl = (process.env.SITE_URL || 'https://aasmindcare.vercel.app').replace(/\/+$/, '');

  if (!secret || !smtpUser || !smtpPass) {
    return res.status(503).send(
      pageShell(
        'Configuration Missing',
        '<h2 style="margin:0 0 10px;color:#b43259;">Server Not Configured</h2><p>Please set SMTP_USER, SMTP_PASS, and APPROVAL_SECRET in Vercel Environment Variables.</p>'
      )
    );
  }

  const input = req.method === 'POST' ? parseFormBody(req) : req.query || {};
  const action = input.action === 'reject' ? 'reject' : input.action === 'confirm' ? 'confirm' : '';
  const token = input.token || '';

  if (!action) {
    return res.status(400).send(pageShell('Invalid Action', '<h2>Invalid verification action.</h2>'));
  }

  const payload = verifySignedToken(token, secret);
  if (!payload) {
    return res.status(403).send(
      pageShell(
        'Invalid or Expired Link',
        '<h2 style="margin:0 0 10px;color:#b43259;">Invalid or Expired Link</h2><p>This verification link could not be validated or has expired.</p>'
      )
    );
  }

  // Two-step confirmation on GET so email link scanners cannot accidentally trigger emails
  if (req.method === 'GET') {
    const isConfirm = action === 'confirm';
    const heading = isConfirm ? 'Confirm This Payment?' : 'Mark Payment as Not Received?';
    const btnColor = isConfirm ? '#2f9e62' : '#d1436b';
    const btnLabel = isConfirm
      ? 'Yes, Confirm &amp; Send Confirmation Email'
      : 'Yes, Send Payment Not Received Email';

    return res.status(200).send(
      pageShell(
        heading,
        `
        <h2 style="margin:0 0 8px;color:${btnColor};">${heading}</h2>
        <p style="font-size:14px;color:#59527a;margin:0 0 16px;">
          Review the details below before sending the final email to <strong>${escapeHtml(payload.email)}</strong>.
        </p>
        <div style="background:#f8f5ff;border:1px solid #e7e0fb;border-radius:14px;padding:14px 16px;font-size:14px;line-height:1.65;margin-bottom:20px;">
          <div><strong>Ref ID:</strong> ${escapeHtml(payload.refId)}</div>
          <div><strong>Client:</strong> ${escapeHtml(payload.name)} (${escapeHtml(payload.phone)})</div>
          <div><strong>Item:</strong> ${escapeHtml(payload.item)}</div>
          <div><strong>Amount:</strong> ₹${escapeHtml(payload.amount)}</div>
          <div><strong>UTR / Txn ID:</strong> ${escapeHtml(payload.utr)}</div>
          ${payload.date ? `<div><strong>Date &amp; Time:</strong> ${escapeHtml(payload.date)} &middot; ${escapeHtml(payload.time)}</div>` : ''}
        </div>
        <form method="POST" action="/api/verify-payment">
          <input type="hidden" name="action" value="${escapeHtml(action)}" />
          <input type="hidden" name="token" value="${escapeHtml(token)}" />
          <button type="submit" style="width:100%;padding:13px 18px;border:none;border-radius:999px;background:${btnColor};color:#ffffff;font-weight:700;font-size:15px;cursor:pointer;">
            ${btnLabel}
          </button>
        </form>
        `
      )
    );
  }

  if (req.method !== 'POST') {
    return res.status(405).send(pageShell('Method Not Allowed', '<h2>Method not allowed.</h2>'));
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const retryParams = new URLSearchParams({
    type: payload.type || 'appointment',
    item: payload.item || '',
    amount: payload.amount || '',
    date: payload.date || '',
    time: payload.time || '',
    mode: payload.mode || '',
  }).toString();
  const retryUrl = `${siteUrl}/payment.html?${retryParams}`;

  const summaryRows = [
    ['Reference ID', payload.refId],
    ['Selected Item', payload.item],
    ['Amount', `₹${payload.amount}`],
    payload.date ? ['Date', payload.date] : null,
    payload.time ? ['Time Slot', payload.time] : null,
    payload.mode ? ['Session Mode', payload.mode] : null,
    payload.duration ? ['Duration', payload.duration] : null,
    ['UTR / Transaction ID', payload.utr],
    payload.termsAgreed ? ['Terms & Conditions', `Agreed (${payload.termsAgreedAt || 'confirmed at booking'})`] : null,
  ]
    .filter(Boolean)
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;font-weight:600;color:#4a3f72;width:42%;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;color:#2d2654;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join('');

  try {
    if (action === 'confirm') {
      const clientHtml = `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#faf8ff;border:1px solid #d5f0df;border-radius:16px;padding:24px;color:#2d2654;">
          <h2 style="margin:0 0 6px;color:#218752;">Payment Verified &amp; Booking Confirmed</h2>
          <p style="margin:0 0 16px;font-size:14px;color:#4e476e;line-height:1.6;">
            Hello ${escapeHtml(payload.name)}, your payment has been verified and your booking with <strong>Aas Mind Care</strong> is now <strong>confirmed</strong>.
          </p>
          <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4f2e9;font-size:14px;margin-bottom:18px;">
            ${summaryRows}
          </table>
          <p style="font-size:13px;color:#59527a;margin:0;">
            For rescheduling or questions, reply to this email or reach us at
            <a href="mailto:aasmindcare@gmail.com" style="color:#6344cc;font-weight:600;">aasmindcare@gmail.com</a>.
          </p>
          <p style="font-size:12px;color:#7e759e;margin:16px 0 0;">&copy; 2026 Aas Mind Care &middot; Dr. Sukhpreet Kaur, Consultant Psychologist</p>
        </div>
      `;

      await Promise.all([
        transporter.sendMail({
          from: `"AAS MIND CARE" <${smtpUser}>`,
          to: payload.email,
          replyTo: adminEmail,
          subject: `Confirmed: ${payload.item} — Aas Mind Care (Ref: ${payload.refId})`,
          html: clientHtml,
        }),
        transporter.sendMail({
          from: `"AAS MIND CARE" <${smtpUser}>`,
          to: adminEmail,
          subject: `[CONFIRMED] ${payload.refId} — ${payload.name} (₹${payload.amount})`,
          html: `<p>You confirmed payment <strong>${escapeHtml(payload.refId)}</strong> for <strong>${escapeHtml(payload.name)}</strong> (${escapeHtml(payload.item)}, ₹${escapeHtml(payload.amount)}, UTR: ${escapeHtml(payload.utr)}). The confirmation email was sent to ${escapeHtml(payload.email)}.</p>`,
        }),
      ]);

      return res.status(200).send(
        pageShell(
          'Confirmation Email Sent',
          `<h2 style="margin:0 0 10px;color:#218752;">&#9989; Payment Confirmed!</h2>
           <p style="font-size:14px;color:#59527a;line-height:1.6;">
             The final <strong>Booking Confirmed</strong> email has been sent to <strong>${escapeHtml(payload.email)}</strong> for reference <strong>${escapeHtml(payload.refId)}</strong>.
           </p>`
        )
      );
    } else {
      const clientRejectHtml = `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#faf8ff;border:1px solid #f4d6df;border-radius:16px;padding:24px;color:#2d2654;">
          <h2 style="margin:0 0 6px;color:#c2355d;">Payment Could Not Be Verified</h2>
          <p style="margin:0 0 16px;font-size:14px;color:#4e476e;line-height:1.6;">
            Hello ${escapeHtml(payload.name)}, we checked our bank/UPI statement and could not verify the payment for reference <strong>${escapeHtml(payload.refId)}</strong> (UTR: <strong>${escapeHtml(payload.utr)}</strong>).
            Your booking/package is therefore <strong>not confirmed yet</strong>.
          </p>
          <p style="margin:0 0 18px;font-size:14px;color:#4e476e;line-height:1.6;">
            If the amount was deducted, please reply to this email with your payment screenshot or updated UTR number. Otherwise, you can resubmit payment using the link below:
          </p>
          <div style="text-align:center;margin:18px 0;">
            <a href="${retryUrl}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#7656df;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">
              Retry / Resubmit Payment
            </a>
          </div>
          <p style="font-size:12px;color:#7e759e;margin:16px 0 0;">Support: <a href="mailto:aasmindcare@gmail.com" style="color:#6344cc;">aasmindcare@gmail.com</a></p>
        </div>
      `;

      await Promise.all([
        transporter.sendMail({
          from: `"AAS MIND CARE" <${smtpUser}>`,
          to: payload.email,
          replyTo: adminEmail,
          subject: `Action Required: Payment Verification Failed (Ref: ${payload.refId})`,
          html: clientRejectHtml,
        }),
        transporter.sendMail({
          from: `"AAS MIND CARE" <${smtpUser}>`,
          to: adminEmail,
          subject: `[REJECTED] ${payload.refId} — ${payload.name} (₹${payload.amount})`,
          html: `<p>You marked payment <strong>${escapeHtml(payload.refId)}</strong> for <strong>${escapeHtml(payload.name)}</strong> (UTR: ${escapeHtml(payload.utr)}) as not received/failed. The client has been notified at ${escapeHtml(payload.email)}.</p>`,
        }),
      ]);

      return res.status(200).send(
        pageShell(
          'Rejection Email Sent',
          `<h2 style="margin:0 0 10px;color:#c2355d;">&#10060; Marked as Not Received</h2>
           <p style="font-size:14px;color:#59527a;line-height:1.6;">
             We notified <strong>${escapeHtml(payload.email)}</strong> that payment <strong>${escapeHtml(payload.refId)}</strong> could not be verified and sent them a retry link.
           </p>`
        )
      );
    }
  } catch (err) {
    console.error('verify-payment mail error:', err);
    return res.status(500).send(
      pageShell(
        'Email Error',
        '<h2 style="margin:0 0 10px;color:#b43259;">Could Not Send Email</h2><p>Please check your Vercel SMTP environment variables and try again.</p>'
      )
    );
  }
};
