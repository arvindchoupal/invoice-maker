import type { FormEventHandler, ReactNode } from "react";
import Link from "next/link";
import { ClipboardList, Link2, Store } from "lucide-react";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import styles from "./dashboard.module.css";

export function DukaanBrand() {
  return <Link className={styles.brand} href="/dukaan"><span><Store size={20} aria-hidden="true" /></span>InvoiceWala Dukaan</Link>;
}

export function DukaanAccount({ children, setup = false }: { children: ReactNode; setup?: boolean }) {
  return <div className={styles.login}>
    <div className={styles.loginIntro}>
      <h1>{setup ? <>Apni dukaan <em>set up karein.</em></> : <>Apni dukaan <em>online laaiye.</em></>}</h1>
      <p>{setup ? "Pehle dukaan ki basic details daalein. Phir saaman aur rates review karke storefront publish karein." : "Grahak phone se saaman chunein aur order seedha aapki dukaan ko bhejein."}</p>
      {setup ? <ol className={styles.setupProgress}>
        <li data-done="true">✓ Account</li><li aria-current="step">Dukaan ki details</li><li>Catalog aur rates</li><li>Publish aur share</li>
      </ol> : <ul className={styles.accountBenefits}>
        <li><Store aria-hidden="true" /><div><strong>Apna catalog banaiye</strong><small>Saaman, rate aur stock ek jagah se sambhaliye.</small></div></li>
        <li><Link2 aria-hidden="true" /><div><strong>Link aur QR share karein</strong><small>WhatsApp par bhejein ya counter par lagaiye.</small></div></li>
        <li><ClipboardList aria-hidden="true" /><div><strong>Orders sambhaliye</strong><small>Naye orders dekhein aur unka status badlein.</small></div></li>
      </ul>}
    </div>
    {children}
  </div>;
}

type EmailAccountProps = {
  signup?: boolean;
  busy: boolean;
  error: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onGoogle: (credential: string) => Promise<void>;
};

export function DukaanEmailAccount({ signup, busy, error, onSubmit, onGoogle }: EmailAccountProps) {
  return <DukaanAccountPage>
    <section className={styles.loginCard}>
      <h2>{signup ? "Apna account banaiye" : "Dukaan mein login karein"}</h2>
      <p className={styles.small}>Apne InvoiceWala account se Dukaan sambhaliye.</p>
      <nav className={styles.accountSwitch} aria-label="Dukaan account">
        <Link href="/signup?from=dukaan" aria-current={signup ? "page" : undefined}>Naya account</Link>
        <Link href="/login?from=dukaan" aria-current={!signup ? "page" : undefined}>Login</Link>
      </nav>
      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && <>
        <GoogleSignInButton disabled={busy} onCredential={onGoogle} />
        <div className={styles.or}>ya email se</div>
      </>}
      <DukaanEmailForm signup={signup} busy={busy} error={error} onSubmit={onSubmit} />
    </section>
  </DukaanAccountPage>;
}

export function DukaanEmailForm({ signup, busy, error, onSubmit }: Omit<EmailAccountProps, "onGoogle">) {
  return <form className={styles.form} onSubmit={onSubmit}>
    {signup && <label className={styles.field}>Aapka naam<input name="name" autoComplete="name" required /></label>}
    <label className={styles.field}>Email<input name="email" type="email" autoComplete="email" required /></label>
    <label className={styles.field}>
      Password
      <input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required />
      {signup && <small>Kam se kam 8 characters.</small>}
    </label>
    {!signup && <Link className={styles.textLink} href="/forgot-password?from=dukaan">Password bhool gaye?</Link>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    <button className={styles.primary} disabled={busy}>{busy ? "Ek pal…" : signup ? "Account banayein" : "Login karein"}</button>
  </form>;
}

export function DukaanAccountPage({ children }: { children: ReactNode }) {
  return <main className={`${styles.root} ${styles.account} kirana-demo-root`}>
    <header className={styles.bar}><div className={`${styles.wrap} ${styles.barIn}`}>
      <DukaanBrand />
      <div className={styles.barRight}><Link className={styles.ghost} href="/demo/kirana">Demo dukaan</Link></div>
    </div></header>
    <div className={styles.wrap}>
      <DukaanAccount>
        {children}
      </DukaanAccount>
    </div>
  </main>;
}
