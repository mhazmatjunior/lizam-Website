import { sendMailHelper } from '@/lib/email';
import { emailButton, emailMoney, emailRows, emailShell, esc } from '@/lib/email-shell';
import { siteUrl } from '@/data/site';

/**
 * Pre-order emails.
 *
 * A pre-order is paid in two instalments, so it gets its own templates rather
 * than reusing the order ones: the figures a customer needs to see are the
 * deposit, the balance, and what the balance is made of.
 */
export interface PreorderEmailData {
  preorderId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  product: string;
  quantity: number;
  /** Goods total, delivery excluded. */
  totalAmount: number;
  /** Deposit the customer has paid, or been asked for. */
  depositAmount: number;
  /** Still owed, delivery included. */
  balanceAmount: number;
  deliveryFee?: number;
  /** The pre-order's unique coupon code, entered at checkout to complete it. */
  couponCode?: string;
  /** Absolute URL of the checkout page the code is entered on. */
  checkoutUrl?: string;
  orderId?: string;
  /** Completed email only: the balance is being paid in cash on delivery. */
  isCod?: boolean;
  /**
   * Set when the pre-order was taken under the launch offer. Carries what
   * the same bottles would have cost at list, so the receipt can show the
   * saving, and whether delivery is included — which changes what the email
   * promises about the balance, so it must not be guessed at.
   */
  promo?: { listTotal: number; freeDelivery: boolean };
}

const reservedFor = (d: PreorderEmailData) => `${esc(d.name)}<br>${esc(d.address)}<br>${esc(d.phone)}`;

const greeting = (d: PreorderEmailData, text: string) =>
  `<p style="margin:0 0 14px;">Dear ${esc(d.name)},</p><p style="margin:0;">${text}</p>`;

/** The code, large, with what to do with it. */
function couponBlock(code: string, lead: string, url?: string) {
  return `<p style="margin:0 0 10px;">${lead}</p>
    <p style="margin:18px 0;padding:18px;border:1px solid #1a1712;text-align:center;font:22px/1.3 'Courier New',monospace;letter-spacing:.12em;">${esc(code)}</p>
    ${url ? emailButton(url, 'Go to checkout') : ''}
    <p style="margin:0;color:#5c5346;">The code belongs to your pre-order alone and completes one order, so please don’t share it.</p>`;
}

/** 1. Sent the moment a customer places a pre-order and submits their deposit proof. */
export async function sendPreorderConfirmationEmail(data: PreorderEmailData) {
  const saving = data.promo ? data.promo.listTotal - data.totalAmount : 0;
  const free = Boolean(data.promo?.freeDelivery);
  const rows: Array<[string, string]> = [
    ['Pre-order', esc(data.preorderId)],
    ['Item', `${esc(data.product)} × ${data.quantity}`],
    ...(saving > 0 ? ([['Full price', `<s>${emailMoney(data.promo!.listTotal)}</s>`]] as Array<[string, string]>) : []),
    ['Price', emailMoney(data.totalAmount)],
    ['Deposit sent', emailMoney(data.depositAmount)],
    ['Left to pay', emailMoney(data.balanceAmount)],
    ...(free ? ([['Delivery', 'Included']] as Array<[string, string]>) : []),
    ['Reserved for', reservedFor(data)],
  ];
  const html = emailShell(
    'Your pre-order is in',
    greeting(data, 'Thank you for pre-ordering. We will check your deposit transfer and email you once your reservation is confirmed.') +
      emailRows(rows) +
      `<p style="margin:0 0 24px;">When it is ready to send we will email you again to pay the balance. ${free ? 'Delivery is included, so that balance is all that is left.' : 'Any delivery charge is added then.'} There is nothing to do until that email arrives.</p>` +
      (data.couponCode ? couponBlock(data.couponCode, 'This is your pre-order code. Keep it: you will enter it at checkout to pay the balance.') : '')
  );
  return sendMailHelper(data.email, `Your Raanae pre-order ${data.preorderId}`, html);
}

/** 2. Sent when the admin presses "Send Payment Email". Carries the unique coupon code. */
export async function sendPreorderBalancePaymentEmail(data: PreorderEmailData) {
  const fee = Number(data.deliveryFee || 0);
  const rows: Array<[string, string]> = [
    ['Item', `${esc(data.product)} × ${data.quantity}`],
    ['Price', emailMoney(data.totalAmount)],
    ...(fee > 0 ? ([['Delivery', emailMoney(fee)]] as Array<[string, string]>) : []),
    ['Deposit paid', emailMoney(data.depositAmount)],
    ['Due now', emailMoney(data.balanceAmount)],
  ];
  const html = emailShell(
    'Your pre-order is ready',
    greeting(data, `Pre-order ${esc(data.preorderId)} is ready to send. Pay the balance and we will dispatch it.`) +
      emailRows(rows) +
      (data.couponCode
        ? couponBlock(
            data.couponCode,
            `Enter this code at checkout, then either transfer ${emailMoney(data.balanceAmount)} and upload your receipt, or choose cash on delivery.`,
            data.checkoutUrl
          )
        : emailButton(data.checkoutUrl || `${siteUrl()}/checkout`, 'Pay the balance'))
  );
  return sendMailHelper(data.email, `Your Raanae pre-order ${data.preorderId} is ready: pay the balance`, html);
}

/**
 * 3. Sent when the pre-order becomes an order: the moment the customer
 * completes it with their coupon code at checkout, or when an admin verifies
 * a balance paid some other way.
 */
export async function sendPreorderCompletedEmail(data: PreorderEmailData) {
  const fee = Number(data.deliveryFee || 0);
  // Cash on delivery has not been paid yet, so the email must not say it has.
  const intro = data.isCod
    ? `Pre-order ${esc(data.preorderId)} is confirmed. Please keep ${emailMoney(data.balanceAmount)} in cash for the courier.`
    : `Pre-order ${esc(data.preorderId)} is complete, and we have your balance payment. We are packing your order.`;
  const rows: Array<[string, string]> = [
    ...(data.orderId ? ([['Order', esc(data.orderId)]] as Array<[string, string]>) : []),
    ['Item', `${esc(data.product)} × ${data.quantity}`],
    ['Price', emailMoney(data.totalAmount)],
    ...(fee > 0 ? ([['Delivery', emailMoney(fee)]] as Array<[string, string]>) : []),
    ...(data.isCod
      ? ([['Deposit paid', emailMoney(data.depositAmount)], ['Due in cash', emailMoney(data.balanceAmount)]] as Array<[string, string]>)
      : ([['Paid in full', emailMoney(Number(data.totalAmount) + fee)]] as Array<[string, string]>)),
    ['Deliver to', reservedFor(data)],
  ];
  const html = emailShell('Your order is confirmed', greeting(data, intro) + emailRows(rows) + '<p style="margin:0;">We will email you again when it leaves us.</p>');
  return sendMailHelper(data.email, `Your Raanae pre-order ${data.preorderId} is confirmed`, html);
}
