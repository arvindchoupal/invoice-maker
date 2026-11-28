"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MessageCircle, X } from "lucide-react";
import { api } from "@/lib/api";

type Profile = { whatsapp_number?: string | null };
type Props = { variant: "prompt" | "settings" };
const inputClass = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-blue-900";
const dismissalKey = "invoicewala-whatsapp-prompt-dismissed";

export function WhatsAppNumberForm({ variant }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [number, setNumber] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Profile>("/auth/me").then((data) => {
      if (variant === "prompt" && window.localStorage.getItem(dismissalKey) === "1") setDismissed(true);
      setProfile(data);
      setNumber(data.whatsapp_number ?? "");
    }).catch((err) => setError(err instanceof Error ? err.message : "Could not load WhatsApp details."));
  }, [variant]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const normalized = number.trim().replace(/[\s()-]/g, "");
    if (normalized && !/^\+[1-9]\d{7,14}$/.test(normalized)) {
      setError("Include the country code, for example +91 9876543210.");
      setSaving(false);
      return;
    }
    try {
      const result = await api<{ number: string | null }>("/auth/whatsapp", {
        method: "PUT",
        body: JSON.stringify({ number: normalized }),
      });
      setProfile((current) => ({ ...current, whatsapp_number: result.number }));
      setNumber(result.number ?? "");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save WhatsApp number.");
    } finally {
      setSaving(false);
    }
  }

  function dismiss() {
    window.localStorage.setItem(dismissalKey, "1");
    setDismissed(true);
  }

  if (!profile || (variant === "prompt" && (dismissed || profile.whatsapp_number))) return null;

  return <section className="relative rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-blue-50 p-5 shadow-sm dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-slate-900 dark:to-blue-950/30" aria-label="WhatsApp contact">
    {variant === "prompt" ? <button type="button" onClick={dismiss} className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-white/70 dark:hover:bg-white/10" aria-label="Not now"><X className="h-4 w-4" /></button> : null}
    <div className="flex items-start gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white"><MessageCircle className="h-5 w-5" /></div>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold text-slate-950 dark:text-white">{variant === "prompt" ? "Need help on WhatsApp?" : "WhatsApp contact"}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">Add your WhatsApp number so our team can guide you when you need help. This is optional.</p>
        <form className="mt-4 grid gap-3" onSubmit={submit}>
          <label className="grid gap-1.5 text-sm font-medium">WhatsApp number <span className="text-xs font-normal text-slate-500">Include the country code, for example +91 9876543210</span>
            <input className={inputClass} type="tel" autoComplete="tel" inputMode="tel" placeholder="+91 9876543210" value={number} onChange={(event) => { setNumber(event.target.value); setSaved(false); }} required={variant === "prompt"} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button className="min-h-10 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50" disabled={saving}>{saving ? "Saving…" : variant === "prompt" ? "Add WhatsApp number" : "Save WhatsApp details"}</button>
            {variant === "prompt" ? <button type="button" onClick={dismiss} className="min-h-10 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-white/10">Not now</button> : null}
            {saved ? <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300" role="status">WhatsApp details saved.</span> : null}
          </div>
          {error ? <p className="text-sm text-red-700 dark:text-red-300" role="alert">{error}</p> : null}
        </form>
      </div>
    </div>
  </section>;
}
