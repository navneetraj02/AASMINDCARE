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

function createSignedToken(payload, secret) {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function getBaseUrl(req) {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'aasmindcare.vercel.app';
  return `${proto}://${host}`;
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = parseBody(req);
  const {
    refId,
    type = 'appointment',
    item = 'Appointment Booking',
    amount = '999',
    date = '',
    time = '',
    mode = '',
    name = '',
    email = '',
    phone = '',
    qualification = '',
    city = '',
    duration = '',
    paymentMethod = 'UPI / QR Code',
    utr = '',
    notes = '',
    termsAgreed = false,
    termsAgreedAt = '',
    screenshot = null,
  } = body;

  const cleanName = String(name).trim();
  const cleanEmail = String(email).trim();
  const cleanPhone = String(phone).trim();
  const cleanUtr = String(utr).trim();
  const cleanRef = String(refId || `AMC-${Date.now()}`).trim();
  const cleanItem = String(item).trim();
  const cleanAmount = String(amount).replace(/[^0-9]/g, '') || '0';

  if (!cleanName || !cleanEmail || !cleanPhone || !cleanUtr) {
    return res.status(400).json({
      error: 'Please fill in Name, Email, Phone Number, and UTR / Transaction Reference ID.',
    });
  }

  if (termsAgreed !== true) {
    return res.status(400).json({
      error: 'Please read and agree to the Terms & Conditions before submitting.',
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const adminEmail = process.env.ADMIN_EMAIL || smtpUser || 'aasmindcare@gmail.com';
  const secret = process.env.APPROVAL_SECRET;

  if (!smtpUser || !smtpPass || !secret) {
    return res.status(503).json({
      error:
        'Email verification service is not configured yet. Please set SMTP_USER, SMTP_PASS, and APPROVAL_SECRET in Vercel Environment Variables.',
    });
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  // Build signed token (valid for 14 days) containing only minimal text metadata
  const exp = Date.now() + 14 * 24 * 60 * 60 * 1000;
  const tokenPayload = {
    refId: cleanRef,
    type: String(type).trim(),
    item: cleanItem,
    amount: cleanAmount,
    date: String(date).trim(),
    time: String(time).trim(),
    mode: String(mode).trim(),
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    qualification: String(qualification).trim(),
    city: String(city).trim(),
    duration: String(duration).trim(),
    utr: cleanUtr,
    paymentMethod: String(paymentMethod).trim(),
    termsAgreed: true,
    termsAgreedAt: String(termsAgreedAt || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })).trim(),
    exp,
  };

  const token = createSignedToken(tokenPayload, secret);
  const baseUrl = getBaseUrl(req);
  const confirmUrl = `${baseUrl}/api/verify-payment?action=confirm&token=${encodeURIComponent(token)}`;
  const rejectUrl = `${baseUrl}/api/verify-payment?action=reject&token=${encodeURIComponent(token)}`;

  const detailRows = [
    ['Reference ID', cleanRef],
    ['Category', type],
    ['Selected Item', cleanItem],
    ['Amount', `₹${cleanAmount}`],
    date ? ['Date', date] : null,
    time ? ['Time Slot', time] : null,
    mode ? ['Mode', mode] : null,
    duration ? ['Internship Duration', duration] : null,
    qualification ? ['Qualification', qualification] : null,
    city ? ['City', city] : null,
    ['Payment Method', paymentMethod],
    ['UTR / Transaction ID', cleanUtr],
    ['Terms & Conditions', `Agreed (${tokenPayload.termsAgreedAt})`],
    notes ? ['Notes', notes] : null,
  ].filter(Boolean);

  const rowsHtml = detailRows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;font-weight:600;color:#4a3f72;width:42%;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;color:#2d2654;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join('');

  // Optional screenshot attachment (base64 data URL, capped at ~3.5MB)
  const attachments = [];
  if (screenshot && typeof screenshot.dataUrl === 'string' && screenshot.dataUrl.startsWith('data:image/')) {
    const match = screenshot.dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/);
    if (match && match[2].length <= 4_800_000) {
      const ext = match[1].includes('png') ? 'png' : match[1].includes('webp') ? 'webp' : 'jpg';
      attachments.push({
        filename: `payment-proof-${cleanRef}.${ext}`,
        content: Buffer.from(match[2], 'base64'),
        contentType: match[1],
      });
    }
  }

  const adminHtml = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:620px;margin:0 auto;background:#faf8ff;border:1px solid #e4dcfb;border-radius:16px;padding:24px;color:#2d2654;">
      <h2 style="margin:0 0 6px;color:#5a3ec8;">Verify Manual Payment</h2>
      <p style="margin:0 0 18px;font-size:14px;color:#625983;">
        A client submitted payment details on Aas Mind Care. <strong>No confirmation email has been sent yet.</strong> Please check your bank/UPI app first, then click one of the buttons below:
      </p>
      <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e8e1fb;font-size:14px;margin-bottom:20px;">
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;font-weight:600;color:#4a3f72;width:42%;">Client Name</td>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;color:#2d2654;">${escapeHtml(cleanName)}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;font-weight:600;color:#4a3f72;">Client Email</td>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;color:#2d2654;">${escapeHtml(cleanEmail)}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;font-weight:600;color:#4a3f72;">Phone / WhatsApp</td>
          <td style="padding:8px 12px;border-bottom:1px solid #ede8fc;color:#2d2654;">${escapeHtml(cleanPhone)}</td>
        </tr>
        ${rowsHtml}
      </table>

      <div style="margin:22px 0;text-align:center;">
        <a href="${confirmUrl}" style="display:inline-block;padding:12px 22px;margin:6px;border-radius:999px;background:#2f9e62;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">
          &#9989; Confirm Payment &amp; Email Client
        </a>
        <a href="${rejectUrl}" style="display:inline-block;padding:12px 22px;margin:6px;border-radius:999px;background:#d1436b;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">
          &#10060; Payment Not Received / Failed
        </a>
      </div>
      <p style="font-size:12px;color:#7e759e;margin:12px 0 0;text-align:center;">
        Clicking a button opens a quick confirmation screen before the final email is sent to ${escapeHtml(cleanEmail)}.
        ${attachments.length ? ' Payment screenshot is attached to this email.' : ''}
      </p>
    </div>
  `;

  const clientPendingHtml = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#faf8ff;border:1px solid #e4dcfb;border-radius:16px;padding:24px;color:#2d2654;">
      <h2 style="margin:0 0 6px;color:#5a3ec8;">Payment Details Received (Pending Verification)</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#59527a;line-height:1.6;">
        Hello ${escapeHtml(cleanName)}, thank you for submitting your payment details with <strong>Aas Mind Care</strong>.
        Please note that your booking/package is <strong>not confirmed yet</strong>. Once our team verifies the payment in our bank/UPI statement, you will receive a separate confirmation email.
      </p>
      <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e8e1fb;font-size:14px;margin-bottom:18px;">
        ${rowsHtml}
      </table>
      <p style="font-size:13px;color:#59527a;margin:0;">
        If you need any help or entered an incorrect UTR number, reply to this email or contact us at
        <a href="mailto:aasmindcare@gmail.com" style="color:#6344cc;font-weight:600;">aasmindcare@gmail.com</a>.
      </p>
      <p style="font-size:12px;color:#7e759e;margin:16px 0 0;">&copy; 2026 Aas Mind Care &middot; Dr. Sukhpreet Kaur, Consultant Psychologist</p>
    </div>
  `;

  try {
    await Promise.all([
      transporter.sendMail({
        from: `"AAS MIND CARE" <${smtpUser}>`,
        to: adminEmail,
        replyTo: cleanEmail,
        subject: `[VERIFY PAYMENT] ${cleanRef} — ${cleanItem} (₹${cleanAmount}) — ${cleanName}`,
        html: adminHtml,
        attachments,
      }),
      transporter.sendMail({
        from: `"AAS MIND CARE" <${smtpUser}>`,
        to: cleanEmail,
        replyTo: adminEmail,
        subject: `Aas Mind Care — Payment Submitted (Ref: ${cleanRef})`,
        html: clientPendingHtml,
      }),
    ]);

    return res.status(200).json({
      ok: true,
      refId: cleanRef,
      message: 'Payment details submitted. Your booking is pending verification.',
    });
  } catch (err) {
    console.error('submit-payment mail error:', err);
    return res.status(500).json({
      error: 'Could not send verification emails right now. Please try again or email aasmindcare@gmail.com.',
    });
  }
};
