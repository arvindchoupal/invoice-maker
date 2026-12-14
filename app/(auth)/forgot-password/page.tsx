"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DukaanAccountPage } from "@/components/dukaan/DukaanAccount";
import styles from "@/components/dukaan/dashboard.module.css";
import { api } from "@/lib/api";
import { Button, Field, inputClass } from "@/components/ui";

export default function ForgotPasswordPage() {
  return <Suspense><ForgotPasswordForm /></Suspense>;
}

function ForgotPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token");
  const forDukaan = params.get("from") === "dukaan";
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const form = new FormData(event.currentTarget);
    setError("");
    setMessage("");
    try {
      await api("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: form.get("email"), source: forDukaan ? "dukaan" : undefined }) });
      setMessage("Check your inbox for a reset link.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send a reset link.");
    } finally {
      setLoading(false);
    }
  }

  async function reset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (values.get("password") !== values.get("confirm")) {
      setError("Dono passwords ek jaise hone chahiye.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password: values.get("password") }) });
      setComplete(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset nahi ho saka.");
    } finally {
      setLoading(false);
    }
  }

  if (token !== null) {
    const resetCard = <section className={styles.loginCard}>
        <h2>{complete ? "Password update ho gaya" : "Naya password banayein"}</h2>
        {complete ? <Link className={styles.primary} href={forDukaan ? "/login?from=dukaan" : "/login"}>Login karein</Link> : <>
          <form className={styles.form} onSubmit={reset}>
            <label className={styles.field}>Naya password<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
            <label className={styles.field}>Password dobara likhein<input name="confirm" type="password" autoComplete="new-password" minLength={8} required /></label>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button className={styles.primary} disabled={loading}>{loading ? "Save ho raha hai…" : "Password save karein"}</button>
          </form>
          <Link className={styles.textLink} href={forDukaan ? "/forgot-password?from=dukaan" : "/forgot-password"}>Naya reset link mangayein</Link>
        </>}
      </section>;
    return forDukaan ? <DukaanAccountPage>{resetCard}</DukaanAccountPage>
      : <main className={`${styles.root} ${styles.resetPage}`}>{resetCard}</main>;
  }

  if (forDukaan) {
    return <DukaanAccountPage>
      <section className={styles.loginCard}>
        <h2>Password reset karein</h2>
        <p className={styles.small}>Aapke account ke email par reset link bhejenge.</p>
        <form className={styles.form} onSubmit={submit}>
          <label className={styles.field}>Email<input name="email" type="email" autoComplete="email" required /></label>
          {message && <p className={styles.ok} role="status">{message}</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primary} disabled={loading}>{loading ? "Bhej rahe hain…" : "Reset link bhejein"}</button>
        </form>
        <Link className={styles.textLink} href="/login?from=dukaan">Login par wapas jaayein</Link>
      </section>
    </DukaanAccountPage>;
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 px-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-lg bg-white p-6 shadow-2xl dark:bg-slate-900">
        <h1 className="text-2xl font-semibold">Reset password</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">We will send a reset link if the email exists.</p>
        <div className="mt-6 grid gap-4">
          <Field label="Email"><input className={inputClass} name="email" type="email" required /></Field>
          {message ? <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200">{message}</p> : null}
          {error && <p className="text-sm text-red-700 dark:text-red-200" role="alert">{error}</p>}
          <Button disabled={loading}>{loading ? "Sending..." : "Send reset link"}</Button>
        </div>
        <Link className="mt-5 block text-sm text-blue-600" href="/login">Back to login</Link>
      </form>
    </main>
  );
}
