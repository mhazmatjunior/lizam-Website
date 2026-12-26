import { BUSINESS } from '@/data/legal';
import { siteUrl } from '@/data/site';

/**
 * The look shared by every customer email: paper, ink and the Raanae logo.
 * Styles are inline because Gmail and Outlook drop most <style> rules, and
 * Castoro only loads in some apps, so Georgia stands in elsewhere.
 */

const SERIF = "Castoro, Georgia, 'Times New Roman', serif";
const MONO = "'Syne Mono', 'Courier New', monospace";

/** Customer-typed values go into HTML, so they are always escaped. */
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const emailMoney = (n: number) => `Rs ${Number(n || 0).toLocaleString('en-US')}`;

export function emailRows(rows: Array<[label: string, value: string]>): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;border-top:1px solid #d9d2c6;">${rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:13px 16px 13px 0;border-bottom:1px solid #d9d2c6;font:12px/1.5 ${MONO};letter-spacing:.1em;text-transform:uppercase;color:#5c5346;vertical-align:top;width:34%;">${label}</td><td style="padding:11px 0;border-bottom:1px solid #d9d2c6;font:17px/1.5 ${SERIF};color:#1a1712;">${value}</td></tr>`
    )
    .join('')}</table>`;
}

export function emailButton(href: string, label: string): string {
  return `<p style="margin:28px 0;"><a href="${href}" style="display:inline-block;background:#0f0d0a;color:#faf7f1;font:13px/1 ${MONO};letter-spacing:.12em;text-transform:uppercase;text-decoration:none;padding:21px 28px;">${label}</a></p>`;
}

export function emailShell(title: string, body: string): string {
  const site = siteUrl();
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Castoro&family=Syne+Mono&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#ede6da;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ede6da;"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#faf7f1;">
<tr><td style="padding:32px 32px 0;"><img src="${site}/oct7/logo-email.png" alt="Raanae" height="84" style="display:block;height:84px;width:auto;border:0;"></td></tr>
<tr><td style="padding:24px 32px 36px;font:17px/1.6 ${SERIF};color:#1a1712;">
<h1 style="margin:0 0 20px;font:400 34px/1.15 ${SERIF};color:#1a1712;">${title}</h1>
${body}
</td></tr>
<tr><td style="padding:24px 32px;background:#0f0d0a;font:15px/1.6 ${SERIF};color:#c9c0b1;">Questions? Reply to <a href="mailto:${BUSINESS.email}" style="color:#faf7f1;">${BUSINESS.email}</a> or WhatsApp ${BUSINESS.whatsapp}.<br><a href="${site}" style="color:#faf7f1;">raanae.com</a></td></tr>
</table>
</td></tr></table>
</body>
</html>`;
}
