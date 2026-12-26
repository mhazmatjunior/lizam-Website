"use client";

import { useEffect, useState } from "react";
import { COD_ADVANCE, COD_DELIVERY_FEE } from "@/data/pricing";

/**
 * The published delivery charges.
 *
 * The standard COD fee is admin-editable (app_settings.delivery_fee), so it is
 * fetched the same way checkout fetches it rather than hard-coded here -- a
 * policy page quoting a fee the shop no longer charges is exactly the sort of
 * thing a compliance review picks up. COD_DELIVERY_FEE is the API's own default
 * and is used until the request resolves.
 *
 */
export default function DeliveryChargesTable() {
  const [codFee, setCodFee] = useState<number>(COD_DELIVERY_FEE);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings?.deliveryFee !== undefined) {
          setCodFee(data.settings.deliveryFee);
        }
      })
      .catch(() => {
        /* Keep the default: a missing fee must not blank out the policy. */
      });
  }, []);

  const rows = [
    { method: "Bank transfer, wallet or card", charge: "Free", note: "Paid in full when you order." },
    {
      method: "Cash on delivery",
      charge: codFee > 0 ? `Rs ${codFee.toLocaleString("en-US")}` : "Free",
      note: COD_ADVANCE > 0
        ? `Rs ${COD_ADVANCE.toLocaleString("en-US")} is paid in advance to book the order; the rest is paid in cash at your door.`
        : "Paid in cash to the courier at your door. No advance is needed.",
    },
  ];

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", minWidth: 460, borderCollapse: "collapse", textAlign: "left" }}>
        <thead>
          <tr>{["Payment", "Delivery", "How it is paid"].map((h) => <th key={h} scope="col" className="mono" style={{ fontWeight: 400, padding: "12px 16px 12px 0" }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.method} style={{ borderTop: "1px solid var(--rule)", verticalAlign: "top" }}>
              {[row.method, row.charge, row.note].map((v) => <td key={v} style={{ padding: "14px 16px 14px 0" }}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
