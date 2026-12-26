import nodemailer from 'nodemailer';
import { emailButton, emailMoney, emailRows, emailShell, esc } from '@/lib/email-shell';
import { siteUrl } from '@/data/site';

interface OrderEmailData {
  orderId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  product: string;
  amount: number;
  paymentMethod: string;
  /** A transfer receipt was uploaded. */
  hasProof?: boolean;
}

function getTransporter() {
  const smtpHost = process.env.SMTP_HOST || 'smtp.resend.com';
  const smtpPort = parseInt(process.env.SMTP_PORT || '587');
  const smtpUser = process.env.SMTP_USER || 'resend';
  const smtpPassword = process.env.SMTP_PASSWORD || process.env.RESEND_API_KEY;

  const isConfigured = Boolean(smtpHost && smtpUser && smtpPassword);

  if (!isConfigured) return null;

  return nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPassword,
    },
  });
}

function getFromEmail() {
  let raw = process.env.SMTP_FROM_EMAIL || 'Raanae <info@raanae.com>';
  // Clean surrounding quotes if passed in Vercel UI
  raw = raw.replace(/^"|"$/g, '').trim();
  return raw;
}

function getMethodLabel(paymentMethod: string) {
  if (paymentMethod === 'cod_standard') return 'Cash on delivery';
  if (paymentMethod === 'cod_founder') return 'Founder delivery, cash on delivery';
  if (paymentMethod === 'online_manual') return 'Bank or wallet transfer';
  return 'Card (Safepay)';
}

// BULLETPROOF DUAL SENDER ENGINE (Resend HTTP API + Automatic Onboarding Sender Fallback)
// Exported so the pre-order templates in preorder-email.ts send through the
// same Resend-then-SMTP fallback chain rather than duplicating it.
export async function sendMailHelper(to: string, subject: string, html: string) {
  const apiKey = (process.env.RESEND_API_KEY || process.env.SMTP_PASSWORD || '').trim();
  const fromEmail = getFromEmail();

  // 1. Try Resend HTTP API directly first (bypasses serverless port blocks, 100% reliable on Vercel)
  if (apiKey && apiKey.startsWith('re_')) {
    try {
      console.log(`✉️ Sending email via Resend HTTP API to ${to} (From: ${fromEmail})...`);
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [to],
          subject,
          html,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        console.log(`✅ Resend HTTP API email delivered successfully:`, resData.id);
        return { success: true, messageId: resData.id };
      }
      
      console.warn(`⚠️ Resend HTTP API returned status ${res.status}:`, JSON.stringify(resData));

      // Automatic fallback: If domain is pending propagation, retry using Resend default onboarding sender
      if (!res.ok) {
        console.log(`🔄 Retrying email delivery with fallback sender onboarding@resend.dev...`);
        const fallbackRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Raanae <onboarding@resend.dev>',
            to: [to],
            subject,
            html,
          }),
        });

        const fallbackData = await fallbackRes.json();
        if (fallbackRes.ok) {
          console.log(`✅ Resend fallback email delivered successfully:`, fallbackData.id);
          return { success: true, messageId: fallbackData.id };
        }
        console.error(`❌ Resend fallback sender failed:`, JSON.stringify(fallbackData));
      }
    } catch (httpErr: any) {
      console.error('⚠️ Resend HTTP API fetch failed, trying Nodemailer SMTP:', httpErr.message);
    }
  }

  // 2. Fallback to Nodemailer SMTP
  const transporter = getTransporter();
  if (!transporter) {
    console.log(`\n--- ✉️ [MOCK EMAIL LOGGER] To: ${to} | Subject: ${subject} ---`);
    return { success: true, mock: true };
  }

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to,
      subject,
      html,
    });
    console.log(`✉️ Nodemailer SMTP Email sent successfully: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error('❌ Nodemailer SMTP Send Error:', error.message);
    return { success: false, error: error.message };
  }
}

// 1. ORDER CONFIRMATION EMAIL (ON ORDER PLACED)
export async function sendOrderConfirmationEmail(order: OrderEmailData) {
  const isCod = order.paymentMethod.startsWith('cod');
  const next = isCod
    ? `Please keep ${emailMoney(order.amount)} in cash for the courier. We may message you on WhatsApp first to confirm.`
    : order.hasProof
      ? 'We are checking your transfer receipt and will email you as soon as it is confirmed.'
      : 'Your payment is confirmed, and we are packing your order.';
  const html = emailShell(
    'Thank you for your order',
    `<p style="margin:0 0 14px;">Dear ${esc(order.name)},</p><p style="margin:0;">We have your order. ${next}</p>` +
      emailRows([
        ['Order', esc(order.orderId)],
        ['Items', esc(order.product)],
        ['Total', emailMoney(order.amount)],
        ['Payment', order.hasProof && !isCod ? 'Bank or wallet transfer' : getMethodLabel(order.paymentMethod)],
        ['Deliver to', `${esc(order.name)}<br>${esc(order.address)}<br>${esc(order.phone)}`],
      ]) +
      emailButton(`${siteUrl()}/pages/track`, 'Track your order')
  );
  return sendMailHelper(order.email, `Your Raanae order ${order.orderId}`, html);
}

// 2. PAYMENT VERIFIED EMAIL (ON ADMIN VERIFY)
export async function sendPaymentVerifiedEmail(order: OrderEmailData) {
  const html = emailShell(
    'Your payment is confirmed',
    `<p style="margin:0 0 14px;">Dear ${esc(order.name)},</p><p style="margin:0;">We have matched your transfer of ${emailMoney(order.amount)}, and your order is being packed. We will email you again when it leaves us.</p>` +
      emailRows([
        ['Order', esc(order.orderId)],
        ['Items', esc(order.product)],
      ])
  );
  return sendMailHelper(order.email, `Payment confirmed for order ${order.orderId}`, html);
}

// 3. ORDER SHIPPED EMAIL (ON ADMIN MARK SHIPPED)
export async function sendOrderShippedEmail(order: OrderEmailData) {
  const isCod = order.paymentMethod.startsWith('cod');
  const html = emailShell(
    'Your order is on its way',
    `<p style="margin:0 0 14px;">Dear ${esc(order.name)},</p><p style="margin:0;">Your order is with the courier.${isCod ? ` Please keep ${emailMoney(order.amount)} in cash ready.` : ''}</p>` +
      emailRows([
        ['Order', esc(order.orderId)],
        ['Items', esc(order.product)],
        ['Deliver to', `${esc(order.name)}<br>${esc(order.address)}<br>${esc(order.phone)}`],
      ]) +
      emailButton(`${siteUrl()}/pages/track`, 'Track your order')
  );
  return sendMailHelper(order.email, `Your Raanae order ${order.orderId} is on its way`, html);
}
