import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Printer, QrCode } from "lucide-react";
import QRCode from "qrcode";
import styles from "./dashboard.module.css";

const copy = {
  Hinglish: ["Scan karke order karein", "Camera kholein   •   Saaman chunein   •   Order bhejein"],
  हिन्दी: ["स्कैन करके ऑर्डर करें", "कैमरा खोलें   •   सामान चुनें   •   ऑर्डर भेजें"],
  English: ["Scan to order", "Open camera   •   Choose items   •   Place order"],
};

export default function ShopPoster({ name, slug, link, live }: {
  name: string; slug: string; link: string; live: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paper, setPaper] = useState("A4");
  const [language, setLanguage] = useState<keyof typeof copy>("Hinglish");
  const [contact, setContact] = useState("");
  const [accent, setAccent] = useState("#bd390c");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const modules = useMemo(() => QRCode.create(link, { errorCorrectionLevel: "M" }).modules, [link]);

  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    const ink = "#162035";
    const [title, steps] = copy[language];
    function label(value: string, y: number, size: number, color: string, weight = 700) {
      ctx.fillStyle = color;
      ctx.font = weight + " " + size + "px Arial, sans-serif";
      ctx.fillText(value, 700, y, 1230);
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 1400, 1980);
    // Alternating scallops echo a storefront awning.
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? accent : ink;
      ctx.beginPath();
      ctx.roundRect(i * 100, 0, 100, 105, [0, 0, 50, 50]);
      ctx.fill();
    }
    ctx.font = "700 112px Arial, sans-serif";
    if (ctx.measureText(name).width > 1340) {
      const middle = Math.floor(name.length / 2);
      const split = name.indexOf(" ", middle - 4);
      const cut = split > 0 && split < middle + 6 ? split : middle;
      label(name.slice(0, cut), 213, 76, ink);
      label(name.slice(cut).trim(), 302, 76, ink);
    } else {
      label(name, 282, 112, ink);
    }
    label(title, 415, 76, accent);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(190, 490, 1020, 1020, 54);
    ctx.stroke();
    // Whole pixels and at least four blank modules on each side.
    const cell = Math.floor(990 / (modules.size + 8));
    const offset = Math.floor((1400 - modules.size * cell) / 2);
    ctx.fillStyle = "#000";
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) {
        if (modules.get(y, x)) ctx.fillRect(offset + x * cell, 300 + offset + y * cell, cell, cell);
      }
    }
    label(steps, 1620, 46, ink);
    label(link.replace(/^https?:\/\//, ""), contact ? 1720 : 1750, 48, accent);
    if (contact) label(contact, 1805, 44, ink, 500);
    ctx.fillStyle = ink;
    ctx.fillRect(0, 1870, 1400, 110);
    label("InvoiceWala  /  Dukaan", 1940, 39, "#fff");
  }, [accent, contact, language, link, modules, name]);

  async function download() {
    setBusy(true);
    setError("");
    try {
      const image = canvas.current!.toDataURL();
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ format: paper.toLowerCase() });
      const page = pdf.internal.pageSize;
      pdf.addImage(image, "PNG", 6, 6, page.getWidth() - 12, page.getHeight() - 12, undefined, "FAST");
      pdf.save(slug + "-poster-" + paper + ".pdf");
    } catch {
      setError("PDF nahi bana. Print se Save as PDF chunein.");
    } finally {
      setBusy(false);
    }
  }

  return <div className={styles.poster}>
    <div className={styles.proof}>
      <canvas ref={canvas} width={1400} height={1980} data-paper={paper} aria-label={name + " ka QR poster"} />
    </div>
    <div className={styles.options}>
      <h3>QR poster</h3>
      <p className={styles.small}>{live ? "Counter ya deewar par lagayein. Grahak scan karke order de sakte hain." : "Poster share karne se pehle online orders chalu karein."}</p>
      <div className={styles.row2}>
        <label className={styles.field}>Paper<select value={paper} onChange={e => setPaper(e.target.value)}><option>A4</option><option>A5</option></select></label>
        <label className={styles.field}>Language<select value={language} onChange={e => setLanguage(e.target.value as keyof typeof copy)}>{Object.keys(copy).map(key => <option key={key}>{key}</option>)}</select></label>
      </div>
      <label className={styles.field}>Colour<select value={accent} onChange={e => setAccent(e.target.value)}>
        <option value="#bd390c">Orange</option><option value="#047857">Green</option><option value="#2549b0">Blue</option>
      </select></label>
      <label className={styles.field}>Contact (optional)<input value={contact} maxLength={60} placeholder="Phone number ya address" onChange={e => setContact(e.target.value)} /></label>
      <div className={styles.toolbar}>
        <button className={styles.primary} disabled={busy} onClick={download}><Download size={17}/>{busy ? "PDF ban raha hai…" : "Poster PDF"}</button>
        <button className={styles.ghost} onClick={() => window.print()}><Printer size={17}/>Print poster</button>
        <button className={styles.ghost} onClick={async () => {
          try {
            const a = document.createElement("a");
            a.href = await QRCode.toDataURL(link, { scale: 24, margin: 4 });
            a.download = slug + "-qr.png";
            a.click();
          } catch { setError("QR download nahi hua. Dobara koshish karein."); }
        }}><QrCode size={17}/>QR PNG</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  </div>;
}
