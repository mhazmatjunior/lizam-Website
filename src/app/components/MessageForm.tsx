"use client";

import { useId, useState } from "react";

export interface MessageField {
  name: string;
  label: string;
  required?: boolean;
  type?: "text" | "textarea" | "check";
  placeholder?: string;
  full?: boolean;
  hideLabel?: boolean;
}

/** A small form that emails the shop through /api/messages. */
export default function MessageForm({ form, fields, button, done, inline = false }: {
  form: "contact" | "date" | "signup";
  fields: MessageField[];
  button: string;
  done: string;
  inline?: boolean;
}) {
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form, ...Object.fromEntries(new FormData(e.currentTarget)) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "That did not send. Please try again.");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not send. Please try again.");
      setState("idle");
    }
  };

  if (state === "sent") return <p role="status">{done}</p>;

  return (
    <form onSubmit={submit}>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className={inline ? "signup" : "form-grid"}>
        {fields.map((f) =>
          f.type === "check" ? (
            <label key={f.name} className="check full">
              <input type="checkbox" name={f.name} value="Yes" required={f.required} />
              <span>{f.label}</span>
            </label>
          ) : f.hideLabel ? (
            <input key={f.name} name={f.name} aria-label={f.label} placeholder={f.label} required={f.required} maxLength={120} />
          ) : (
            <div key={f.name} className={`field${f.full || f.type === "textarea" ? " full" : ""}`}>
              <label htmlFor={`${id}-${f.name}`}>{f.label}</label>
              {f.type === "textarea" ? (
                <textarea id={`${id}-${f.name}`} name={f.name} required={f.required} placeholder={f.placeholder} maxLength={2000} />
              ) : (
                <input id={`${id}-${f.name}`} name={f.name} required={f.required} placeholder={f.placeholder} maxLength={120} />
              )}
            </div>
          )
        )}
        <button className={`btn${inline ? "" : " full"}`} disabled={state === "sending"} style={inline ? undefined : { justifySelf: "start" }}>
          {state === "sending" ? "Sending…" : button}
        </button>
      </div>
      {error && <p className="err" role="alert" style={{ marginTop: 14 }}>{error}</p>}
    </form>
  );
}
