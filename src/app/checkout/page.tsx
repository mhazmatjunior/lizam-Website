"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { type PreorderStage } from "@/lib/preorder";
import { BANK_ACCOUNTS, VERIFICATION_WINDOW, type PayMethod } from "@/data/bank-details";
import { COD_ADVANCE, COD_DELIVERY_FEE } from "@/data/pricing";
import { PK_PROVINCES as CITY_LIST } from "@/data/pk-locations";
import { OCT7_HREF } from "@/data/store";
import StoreShell from "@/app/components/StoreShell";
import { Price } from "@/app/components/store-ui";
import { getAttribution } from "@/lib/attribution";
import { normalizePkMobile, PHONE_HINT, PK_PROVINCES } from "@/lib/phone";
import { rememberCheckoutItems, trackBeginCheckout } from "@/lib/analytics";

const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

/** Card payments need a live Safepay account; set the variable to "on" once there is one. */
const CARDS_ENABLED = process.env.NEXT_PUBLIC_CARD_PAYMENTS === "on";

const CITIES = CITY_LIST.flatMap((p) => p.cities).sort();
const OTHER_CITY = "__other__";

/** Names only the transfer types we hold an account for (data/bank-details.ts). */
const METHOD_NAMES: Record<PayMethod, string> = { bank: "Bank transfer", jazzcash: "JazzCash", easypaisa: "Easypaisa" };
const TRANSFER_LABEL = [...new Set(BANK_ACCOUNTS.map((a) => METHOD_NAMES[a.method]))].join(", ");

/**
 * What /api/preorders/coupon returns for an applied pre-order coupon code.
 *
 * The contact fields are present only at the "pay" stage, because that is the
 * only one with a form to prefill — everywhere else the API withholds them.
 */
interface PreorderPass {
  preorderId: string;
  couponCode: string;
  stage: PreorderStage;
  productName: string;
  quantity: number;
  totalAmount: number;
  depositPaid: number;
  deliveryFee: number;
  balanceAmount: number;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
}

/**
 * How each stage reads to the customer who just entered their coupon code.
 *
 * "pay" is absent on purpose: that stage renders the checkout form below
 * rather than a progress note, so a missing entry here is a real bug and a
 * lookup failure is better than a plausible-looking wrong message.
 */
const STAGE_COPY: Record<Exclude<PreorderStage, "pay">, {
  tone: "good" | "waiting" | "bad";
  title: string;
  body: string;
}> = {
  deposit_pending: {
    tone: "waiting",
    title: "Deposit Received",
    body: "We are verifying your transfer. Your reservation is confirmed as soon as it clears, and we will email you then.",
  },
  reserved: {
    tone: "good",
    title: "Reserved",
    body: "Your deposit is confirmed and your piece is set aside. When it is ready to dispatch we will email you — then enter this same coupon code here to complete your order.",
  },
  deposit_rejected: {
    tone: "bad",
    title: "Deposit Needs Attention",
    body: "We could not verify your deposit transfer. Please get in touch and we will sort it out with you.",
  },
  verifying: {
    tone: "waiting",
    title: "Payment Received",
    body: "We have your balance payment and are verifying it. Your order is confirmed as soon as it clears — nothing further is needed from you.",
  },
  paid: {
    tone: "good",
    title: "Order Complete",
    body: "This coupon code has already been used and your order is complete. You will get tracking details as soon as it leaves us.",
  },
  expired: {
    tone: "bad",
    title: "Payment Request Expired",
    body: "This balance request has lapsed. Please contact us and we will send a fresh one — your reservation is not affected.",
  },
  cancelled: {
    tone: "bad",
    title: "Pre-Order Cancelled",
    body: "This pre-order was cancelled. If that is unexpected, please get in touch.",
  },
};

/** Form fields in the order they appear, for jumping to the first error. */
const FIELD_ORDER = ["fullName", "phone", "email", "address", "city", "state", "zipCode"];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, subtotal, clearCart } = useCart();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  // Chosen "Other", so the city is typed in rather than picked.
  const [cityOther, setCityOther] = useState(false);
  
  // Payment Options State
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('cod');
  const [subMethod, setSubMethod] = useState<'safepay' | 'manual'>('manual');
  // Seeded from the account list rather than hard-coded to 'bank', so the
  // default stays valid whichever accounts are configured.
  const [manualAccountType, setManualAccountType] = useState<PayMethod>(
    BANK_ACCOUNTS[0]?.method ?? 'bank'
  );
  
  // Screenshot Upload State
  const [screenshotUrl, setScreenshotUrl] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: "",
    fullName: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "Pakistan",
    phone: "",
  });

  const [standardDeliveryFee, setStandardDeliveryFee] = useState<number>(COD_DELIVERY_FEE);

  // --- Pre-order coupon code -----------------------------------------------
  // Every pre-order is issued a unique coupon code, shown on its thank-you
  // screen and in every pre-order email. Entering it here switches this page
  // from the cart to that pre-order's balance. The cart is irrelevant then:
  // the order already exists.
  //
  // The same code works throughout the pre-order's life, so applying it does
  // not mean there is anything to pay. The server says which stage it is at;
  // only "pay" puts the balance form on screen, and every other stage renders
  // a progress note instead.
  const [preorder, setPreorder] = useState<PreorderPass | null>(null);
  const [passStage, setPassStage] = useState<PreorderPass | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  // Most shoppers have no pre-order code, so the box starts collapsed.
  const [showCoupon, setShowCoupon] = useState(false);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [balanceDone, setBalanceDone] = useState<{ ref: string; orderId: string | null; isCod: boolean } | null>(null);
  const isPreorder = Boolean(preorder);

  const applyCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponError("Enter the coupon code from your pre-order email.");
      return;
    }
    setCouponError(null);
    setIsApplyingCoupon(true);
    try {
      const res = await fetch("/api/preorders/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ couponCode: couponInput }),
      });
      const data = await res.json();
      // A non-OK response means the code itself is unknown. Anything the
      // server recognises comes back 200 with a stage, however far along.
      if (!res.ok) throw new Error(data.error || "This coupon code is not valid");

      const pass: PreorderPass = data.preorder;
      if (pass.stage !== "pay") {
        setPassStage(pass);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setPreorder(pass);
      setCouponInput(pass.couponCode);
      // Their details came with the pre-order. Re-typing them invites a
      // mismatch between where the deposit was taken and where it ships.
      setFormData((prev) => ({
        ...prev,
        email: pass.email || prev.email,
        fullName: pass.name || prev.fullName,
        phone: pass.phone || prev.phone,
        address: pass.address || prev.address,
        city: pass.city || prev.city,
      }));
      setCityOther(Boolean(pass.city) && !CITIES.includes(pass.city!));
    } catch (err: any) {
      setCouponError(err.message);
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setPreorder(null);
    setCouponInput("");
    setCouponError(null);
    setPaymentMethod("cod");
  };

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings?.deliveryFee !== undefined) {
          setStandardDeliveryFee(data.settings.deliveryFee);
        }
      })
      .catch((err) => console.error("Failed to load delivery fee:", err));
  }, []);

  // begin_checkout / InitiateCheckout, once per visit to this page. The cart
  // loads from localStorage after mount, so wait for it. Not for completing a
  // pre-order, which is a balance payment rather than a new checkout.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || isPreorder || cart.length === 0) return;
    checkoutTracked.current = true;
    trackBeginCheckout(cart.map((i) => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity })));
  }, [cart, isPreorder]);

  // The account whose details are on screen. Falls back to the first
  // configured one so the box is never blank.
  const manualAccount =
    BANK_ACCOUNTS.find((a) => a.method === manualAccountType) ?? BANK_ACCOUNTS[0];

  // Calculation Logic
  const codDeliveryFee = paymentMethod === 'cod' ? standardDeliveryFee : 0;
  const totalAmount = subtotal + codDeliveryFee;

  // What each option costs, shown on both cards whichever is selected.
  const codTotal = subtotal + standardDeliveryFee;
  // COD is booked with a fixed advance; the rest is paid in cash at the door.
  const codAdvance = Math.min(COD_ADVANCE, codTotal);
  const codCashDue = codTotal - codAdvance;
  // What the customer sends by bank / wallet transfer right now.
  const amountToTransfer = paymentMethod === 'cod' ? codAdvance : totalAmount;

  // A transfer has to be shown to us; plain cash on delivery has nothing to show.
  const needsProof =
    paymentMethod === 'online' ? subMethod === 'manual' : !isPreorder && codAdvance > 0;

  // One text field of the contact / shipping form. 16px text on phones:
  // iOS Safari zooms the whole page into any field smaller than that.
  const renderField = (
    name: keyof typeof formData,
    label: string,
    opts: {
      type?: string;
      autoComplete: string;
      inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
      placeholder: string;
      hint?: string;
      wide?: boolean;
    }
  ) => (
    <div className={`field${opts.wide ? " full" : ""}`}>
      <label htmlFor={`checkout-${name}`}>{label}</label>
      <input
        id={`checkout-${name}`}
        type={opts.type ?? "text"}
        name={name}
        value={formData[name]}
        onChange={handleInputChange}
        autoComplete={opts.autoComplete}
        inputMode={opts.inputMode}
        placeholder={opts.placeholder}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `checkout-${name}-error` : undefined}
      />
      {errors[name] ? (
        <p id={`checkout-${name}-error`} className="err">{errors[name]}</p>
      ) : opts.hint ? (
        <p className="hint">{opts.hint}</p>
      ) : null}
    </div>
  );

  /** Picking a listed city also fills in its province. */
  const pickCity = (value: string) => {
    const other = value === OTHER_CITY;
    setCityOther(other);
    const province = CITY_LIST.find((p) => p.cities.includes(value))?.name;
    setFormData((prev) => ({
      ...prev,
      city: other ? "" : value,
      state: PK_PROVINCES.find((p) => p === province) ?? prev.state,
    }));
    setErrors(({ city: _city, state: _state, ...rest }) => rest);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    try {
      const data = new FormData();
      data.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: data,
      });
      const result = await res.json();

      if (result.success && result.url) {
        setScreenshotUrl(result.url);
        setErrors(({ screenshot: _s, ...rest }) => rest);
      } else {
        setErrors((prev) => ({ ...prev, screenshot: result.error || "That did not upload. Please try again." }));
      }
    } catch (err: any) {
      console.error("Upload Error:", err);
      setErrors((prev) => ({ ...prev, screenshot: "That did not upload. Please try again." }));
    } finally {
      setIsUploading(false);
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Name is required";
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Valid email is required";
    if (!normalizePkMobile(formData.phone)) newErrors.phone = PHONE_HINT;
    if (!formData.address.trim()) newErrors.address = "Street address is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.state.trim()) newErrors.state = "Please choose your province";

    // Manual payment screenshot validation
    if (needsProof && !screenshotUrl) {
      newErrors.screenshot = "Please upload a screenshot of your transfer.";
    }

    setErrors(newErrors);
    // Take the shopper to the first problem in page order rather than leaving
    // them to hunt for a red border on a long mobile form. The payment proof
    // sits below every field, so it is the target only when nothing else is
    // wrong.
    const firstField = FIELD_ORDER.find((k) => newErrors[k]);
    if (firstField) {
      const el = document.getElementById(firstField === "city" && cityOther ? "checkout-city-other" : `checkout-${firstField}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    } else if (newErrors.screenshot) {
      document.querySelector('[data-payment-proof]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Complete an existing pre-order with its coupon code.
   *
   * Separate from handlePlaceOrder because the server raises the order here:
   * a matching coupon code plus the payment screenshot (or cash on delivery,
   * which needs none) completes the pre-order and emails the customer.
   */
  const handleCompletePreorder = async () => {
    const payingCash = paymentMethod === 'cod';
    if (!payingCash && !screenshotUrl) {
      setErrors({ screenshot: "Please upload a screenshot of your transfer." });
      document.querySelector('[data-payment-proof]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/preorders/coupon/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          couponCode: preorder?.couponCode,
          balanceMethod: payingCash ? 'cod' : manualAccountType,
          balanceProofUrl: payingCash ? null : screenshotUrl,
          balanceReference: null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        // The code stopped being usable between applying it and pressing the
        // button -- almost always their own double submission. Fall through to
        // that stage's note rather than an alert.
        if (data.stage && preorder) {
          setPassStage({ ...preorder, stage: data.stage });
          setPreorder(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        throw new Error(data.error || 'Could not complete your order');
      }

      setBalanceDone({ ref: data.preorderId, orderId: data.orderId || null, isCod: Boolean(data.isCod) });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('❌ Pre-order completion failed:', err.message);
      setSubmitError(`We could not complete your order. ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePlaceOrder = async () => {
    setSubmitError("");
    if (isPreorder) return handleCompletePreorder();

    if (!validate()) return;
    setIsSubmitting(true);

    try {
      const fullAddress = [formData.address, formData.city, formData.state, formData.zipCode, formData.country]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(", ");
      const productSummary = cart.map(item => `${item.name} x${item.quantity}`).join(', ');
      // The server prices the order from these; amount below is display-only.
      const orderItems = cart.map(item => ({ id: item.id, quantity: item.quantity }));
      // For the Purchase event on the confirmation page (lib/analytics.ts).
      rememberCheckoutItems(cart.map(item => ({ id: item.id, name: item.name, price: item.price, quantity: item.quantity })));

      const backendPaymentMethod = paymentMethod === 'cod' ? 'cod_standard' : 'safepay';

      const orderPayload = {
        name: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        address: fullAddress,
        product: productSummary,
        items: orderItems,
        amount: totalAmount,
        currency: 'PKR',
        payment_method: backendPaymentMethod,
        payment_sub_method: needsProof ? manualAccountType : paymentMethod === 'cod' ? null : subMethod,
        payment_screenshot: needsProof ? screenshotUrl || null : null,
        delivery_fee: codDeliveryFee,
        attribution: getAttribution(),
      };

      // Safepay: the server saves the order as pending, opens the payment for
      // the server-priced total, and marks it paid only once Safepay's signed
      // return or webhook confirms it.
      if (paymentMethod === 'online' && subMethod === 'safepay') {
        const checkoutRes = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload),
        });

        const checkoutData = await checkoutRes.json();
        if (!checkoutData.url) throw new Error(checkoutData.error || 'Failed to initialize payment');

        clearCart();
        window.location.href = checkoutData.url;
        return;
      }

      // For Manual Bank Transfer, EasyPaisa, JazzCash, and COD:
      // Create order in Database (Supabase) now that user has explicitly submitted proof/confirmation
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });

      const orderData = await orderRes.json();
      if (!orderData.success) throw new Error(orderData.error || 'Failed to save order');

      const orderId = orderData.orderId;

      clearCart();
      router.push(`/checkout/success/${orderId}`);
    } catch (err: any) {
      console.error('❌ Checkout placement failed:', err.message);
      setSubmitError(`Your order was not placed. ${err.message}`);
      setIsSubmitting(false);
    }
  };

  // Two things land here: a pre-order just completed, and a coupon code whose
  // pre-order is not at the paying stage. Neither has anything to check out,
  // so each replaces the form rather than rendering an order the customer
  // cannot place. (An unknown code is reported inline, next to the input.)
  if (balanceDone || passStage) {
    const copy = passStage && passStage.stage !== "pay" ? STAGE_COPY[passStage.stage] : null;
    const title = balanceDone ? "Order complete" : copy ? copy.title : "Code not valid";
    const reference = balanceDone
      ? [balanceDone.ref, balanceDone.orderId].filter(Boolean).join(" · ")
      : passStage?.preorderId || "";
    const body = balanceDone
      ? balanceDone.isCod
        ? "Thank you. Your code matched and your order is complete. Pay the remaining balance in cash when it arrives. A confirmation email is on its way."
        : "Thank you. Your code matched and your order is complete. A confirmation email is on its way, and we’ll send tracking details once it ships."
      : copy
        ? copy.body
        : "We could not find a pre-order for this code.";
    // Withheld on a cancelled one, where a balance still "due" would read as a bill.
    const showSummary = Boolean(passStage) && passStage!.stage !== "cancelled";

    return (
      <StoreShell>
        <section className="section">
          <div className="wrap narrow stack">
            <h1 className="title">{title}</h1>
            {reference && <p className="mono">{reference}</p>}
            <p>{body}</p>
            {showSummary && (
              <div className="box stack-s">
                <p className="sum"><span>{passStage!.productName} × {passStage!.quantity}</span><span>{rs(passStage!.totalAmount)}</span></p>
                {passStage!.deliveryFee > 0 && <p className="sum"><span>Delivery</span><span>{rs(passStage!.deliveryFee)}</span></p>}
                <p className="sum"><span>Deposit paid</span><span>−{rs(passStage!.depositPaid)}</span></p>
                <p className="sum" style={{ borderTop: "1px solid var(--rule)", paddingTop: 12 }}>
                  <span>{passStage!.balanceAmount > 0 ? "Remaining" : "Paid in full"}</span>
                  <span>{rs(passStage!.balanceAmount)}</span>
                </p>
              </div>
            )}
            <div className="btn-row">
              <Link href={OCT7_HREF} className="btn">Back to the shop</Link>
              {passStage && (
                <button type="button" className="btn line" onClick={() => { setPassStage(null); setCouponInput(""); }}>
                  Use a different code
                </button>
              )}
            </div>
          </div>
        </section>
      </StoreShell>
    );
  }

  if (!isPreorder && cart.length === 0 && !isSubmitting && !showCoupon) {
    return (
      <StoreShell>
        <section className="section">
          <div className="wrap narrow stack">
            <h1 className="title">Your bag is empty</h1>
            <p>Add a bottle and come back here to order.</p>
            <div className="btn-row">
              <Link href={OCT7_HREF} className="btn">See Oct 7</Link>
              <button type="button" className="btn line" onClick={() => setShowCoupon(true)}>I have a pre-order code</button>
            </div>
          </div>
        </section>
      </StoreShell>
    );
  }

  const account = [
    [manualAccount.method === "bank" ? "Bank" : "Wallet", manualAccount.provider, ""],
    ["Account title", manualAccount.accountTitle, ""],
    [manualAccount.method === "bank" ? "Account number" : "Mobile number", manualAccount.accountNumber, "account"],
    ...(manualAccount.iban ? [["IBAN", manualAccount.iban, "iban"]] : []),
  ];

  const dueNow = isPreorder && preorder ? preorder.balanceAmount : amountToTransfer;

  return (
    <StoreShell>
      <section className="hero">
        <div className="wrap">
          <h1 className="title" style={{ marginBottom: 40 }}>Checkout</h1>
          <div className="checkout">
            <div className="stack" style={{ display: "grid", gap: 48 }}>
              {/* Say plainly that the deposit is already paid. Without it the
                  total looks smaller than the product costs for no reason. */}
              {isPreorder && preorder && (
                <div className="box bone stack-s">
                  <h2 className="sub">Your deposit is already paid</h2>
                  <p>
                    We have {rs(preorder.depositPaid)} for {preorder.preorderId} ({preorder.productName} × {preorder.quantity}).
                    {" "}{rs(preorder.balanceAmount)} is left to pay.
                  </p>
                  <button type="button" className="plain text-link" onClick={removeCoupon}>Remove code {preorder.couponCode}</button>
                </div>
              )}

              {!isPreorder && (showCoupon ? (
                <div className="box stack-s">
                  <div className="field">
                    <label htmlFor="coupon">Pre-order code</label>
                    <input
                      id="coupon"
                      type="text"
                      value={couponInput}
                      onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); if (couponError) setCouponError(null); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }}
                      placeholder="RAN-XXXX-XXXX-XXXX"
                      autoComplete="off"
                      spellCheck={false}
                      aria-invalid={Boolean(couponError)}
                    />
                    <p className="hint">It’s in your pre-order email.</p>
                  </div>
                  {couponError && <p className="err" role="alert">{couponError}</p>}
                  <button type="button" className="btn" onClick={applyCoupon} disabled={isApplyingCoupon}>{isApplyingCoupon ? "Checking…" : "Apply code"}</button>
                </div>
              ) : (
                <button type="button" className="plain text-link" style={{ justifySelf: "start" }} onClick={() => setShowCoupon(true)}>Have a pre-order code?</button>
              ))}

              <section className="stack">
                <h2 className="sub">Where should we send it?</h2>
                <div className="form-grid">
                  {renderField("fullName", "Full name", { autoComplete: "name", placeholder: "", wide: true })}
                  {renderField("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "0300 1234567", hint: "The courier will call this number" })}
                  {renderField("email", "Email", { type: "email", autoComplete: "email", inputMode: "email", placeholder: "you@example.com", hint: "For your order confirmation" })}
                  {renderField("address", "Street address", { autoComplete: "street-address", placeholder: "House, street, area", wide: true })}
                  <div className="field">
                    <label htmlFor="checkout-city">City</label>
                    <select id="checkout-city" value={cityOther ? OTHER_CITY : formData.city} onChange={(e) => pickCity(e.target.value)} aria-invalid={Boolean(errors.city) && !cityOther}>
                      <option value="" disabled>Choose a city</option>
                      {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      <option value={OTHER_CITY}>Other</option>
                    </select>
                    {errors.city && !cityOther && <p className="err">{errors.city}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="checkout-state">Province</label>
                    <select id="checkout-state" name="state" value={formData.state} onChange={handleInputChange} autoComplete="address-level1" aria-invalid={Boolean(errors.state)}>
                      <option value="" disabled>Choose a province</option>
                      {PK_PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                    {errors.state && <p className="err">{errors.state}</p>}
                  </div>
                  {cityOther && (
                    <div className="field full">
                      <label htmlFor="checkout-city-other">Your town or city</label>
                      <input id="checkout-city-other" name="city" value={formData.city} onChange={handleInputChange} autoComplete="address-level2" aria-invalid={Boolean(errors.city)} />
                      {errors.city && <p className="err">{errors.city}</p>}
                    </div>
                  )}
                  {renderField("zipCode", "Postal code (optional)", { autoComplete: "postal-code", inputMode: "numeric", placeholder: "54000" })}
                </div>
              </section>

              <section className="stack">
                <h2 className="sub">How would you like to pay?</h2>
                <div className="stack-s" role="radiogroup" aria-label="Payment method">
                  <label className="pay">
                    <input type="radio" name="pay" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} />
                    <span>
                      Cash on delivery
                      <span className="hint" style={{ display: "block" }}>
                        {!isPreorder && codAdvance > 0
                          ? `Pay ${rs(codAdvance)} now to book, then ${rs(codCashDue)} in cash at your door.`
                          : "Pay the courier in cash when it arrives."}
                      </span>
                    </span>
                    <span>{rs(isPreorder && preorder ? preorder.balanceAmount : codTotal)}</span>
                  </label>
                  <label className="pay">
                    <input type="radio" name="pay" checked={paymentMethod === "online" && subMethod === "manual"} onChange={() => { setPaymentMethod("online"); setSubMethod("manual"); }} />
                    <span>
                      {TRANSFER_LABEL}
                      <span className="hint" style={{ display: "block" }}>Send the money, then upload your receipt here.</span>
                    </span>
                    <span>{rs(isPreorder && preorder ? preorder.balanceAmount : subtotal)}</span>
                  </label>
                  {CARDS_ENABLED && !isPreorder && (
                    <label className="pay">
                      <input type="radio" name="pay" checked={paymentMethod === "online" && subMethod === "safepay"} onChange={() => { setPaymentMethod("online"); setSubMethod("safepay"); }} />
                      <span>
                        Debit or credit card
                        <span className="hint" style={{ display: "block" }}>You’ll pay on Safepay’s secure page.</span>
                      </span>
                      <span>{rs(subtotal)}</span>
                    </label>
                  )}
                </div>

                {needsProof && (
                  <div className="box bone stack">
                    <p>Send <strong>{rs(dueNow)}</strong> to this account, then upload a screenshot of the transfer.</p>
                    {BANK_ACCOUNTS.length > 1 && (
                      <div className="btn-row">
                        {BANK_ACCOUNTS.map((acc) => (
                          <button key={acc.method} type="button" className={`btn${manualAccount.method === acc.method ? "" : " line"}`} aria-pressed={manualAccount.method === acc.method} onClick={() => setManualAccountType(acc.method)}>
                            {acc.provider}
                          </button>
                        ))}
                      </div>
                    )}
                    <dl className="facts">
                      {account.map(([label, value, key]) => (
                        <div key={label}>
                          <dt className="mono">{label}</dt>
                          <dd className="sum" style={{ alignItems: "center" }}>
                            <span style={{ overflowWrap: "anywhere" }}>{value}</span>
                            {key && (
                              <button type="button" className="plain text-link" onClick={() => copyToClipboard(value, key)} aria-label={`Copy ${label}`}>
                                {copiedText === key ? "Copied" : "Copy"}
                              </button>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="field" data-payment-proof>
                      <label htmlFor="checkout-proof">Transfer receipt</label>
                      <input id="checkout-proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={handleFileUpload} style={{ minHeight: 44 }} aria-invalid={Boolean(errors.screenshot)} />
                      <p className="hint" role="status">
                        {isUploading ? "Uploading…" : screenshotUrl ? "Receipt uploaded." : `We check it within ${VERIFICATION_WINDOW} and email you.`}
                      </p>
                      {errors.screenshot && <p className="err">{errors.screenshot}</p>}
                    </div>
                  </div>
                )}
              </section>
            </div>

            <aside className="box bone stack" aria-label="Your order" style={{ position: "sticky", top: 100 }}>
              <h2 className="sub">Your order</h2>
              {isPreorder && preorder ? (
                <p className="sum"><span>{preorder.productName} × {preorder.quantity}</span><span>{rs(preorder.totalAmount)}</span></p>
              ) : (
                cart.map((item) => (
                  <div key={item.id} style={{ display: "grid", gridTemplateColumns: "64px 1fr", gap: 16 }}>
                    <Image src={item.image} alt="" width={128} height={160} style={{ width: 64, height: 80, objectFit: "cover" }} />
                    <div>
                      <p>{item.name} × {item.quantity}</p>
                      <Price price={item.price} offer={item.offer} qty={item.quantity} />
                    </div>
                  </div>
                ))
              )}
              <div className="stack-s" style={{ borderTop: "1px solid var(--rule)", paddingTop: 20 }}>
                {isPreorder && preorder ? (
                  <>
                    {preorder.deliveryFee > 0 && <p className="sum"><span>Delivery</span><span>{rs(preorder.deliveryFee)}</span></p>}
                    <p className="sum"><span>Deposit paid</span><span>−{rs(preorder.depositPaid)}</span></p>
                  </>
                ) : (
                  <>
                    <p className="sum"><span>Subtotal</span><span>{rs(subtotal)}</span></p>
                    <p className="sum"><span>Delivery</span><span>{codDeliveryFee > 0 ? rs(codDeliveryFee) : "Free"}</span></p>
                  </>
                )}
                <p className="sum sub" style={{ paddingTop: 8 }}>
                  <span>{isPreorder ? "Left to pay" : "Total"}</span>
                  <span>{rs(isPreorder && preorder ? preorder.balanceAmount : totalAmount)}</span>
                </p>
              </div>
              <button type="button" className="btn wide" onClick={handlePlaceOrder} disabled={isSubmitting || isUploading || (!isPreorder && cart.length === 0)}>
                {isSubmitting ? "Placing your order…" : isPreorder ? "Complete my order" : paymentMethod === "online" && subMethod === "safepay" ? "Pay by card" : "Place order"}
              </button>
              {submitError && <p className="err" role="alert">{submitError}</p>}
              {/* The payment provider needs the terms readable at this point. */}
              <p className="hint">
                By ordering you agree to our <Link className="text-link" href="/policies/terms">terms</Link>,{" "}
                <Link className="text-link" href="/policies/shipping-returns">shipping and returns policy</Link> and{" "}
                <Link className="text-link" href="/policies/privacy">privacy policy</Link>.
              </p>
            </aside>
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
