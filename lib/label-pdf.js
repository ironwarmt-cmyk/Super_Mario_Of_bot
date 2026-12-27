// Raport analizy etykiety w PDF po stronie serwera (ten sam układ co PDF w module) i wysyłka e-mailem z załącznikiem.
// Zdjęcie etykiety jest trzymane w zadaniu tylko do wysłania maila, potem kasowane. Autor: MT
import nodemailer from "nodemailer";
import PdfPrinter from "pdfmake/src/printer.js";
import vfsMod from "pdfmake/build/vfs_fonts.js";
import "../public/quality/etykieta/raport.js"; // ustawia globalThis.JBReport (docDefinition)

let printer = null;
export function getPrinter() {
  if (printer) return printer;
  const v = vfsMod || globalThis.pdfMake || {};
  const vfs = (v.pdfMake && v.pdfMake.vfs) || v.vfs || (v["Roboto-Regular.ttf"] ? v : globalThis.pdfMake?.vfs);
  const f = (n) => Buffer.from(vfs[n], "base64");
  printer = new PdfPrinter({ Roboto: { normal: f("Roboto-Regular.ttf"), bold: f("Roboto-Medium.ttf"), italics: f("Roboto-Italic.ttf"), bolditalics: f("Roboto-MediumItalic.ttf") } });
  return printer;
}

/** Zwraca Buffer z PDF raportu. photo: data URL JPEG/PNG (opcjonalnie). */
export function reportPdf(report, { photo } = {}) {
  const def = globalThis.JBReport.docDefinition(report, { figure: photo && /^data:image\/(jpeg|png);base64,/.test(photo) ? photo : null, figureArrows: false });
  const doc = getPrinter().createPdfKitDocument(def);
  return new Promise((ok, no) => {
    const chunks = [];
    doc.on("data", (c) => chunks.push(c)); doc.on("end", () => ok(Buffer.concat(chunks))); doc.on("error", no);
    doc.end();
  });
}

export const pdfFileName = (r) => `Raport_etykiety_${String(r.product || r.meta?.name || "produkt").replace(/[^\p{L}\d]+/gu, "_").slice(0, 40)}_${r.number}.pdf`;

const FROM = process.env.NEWSLETTER_SMTP_USER || "JemBezpiecznie@yahoo.com";
let transport;
function mailer() {
  if (!process.env.NEWSLETTER_SMTP_PASS) return null;
  transport ||= nodemailer.createTransport({
    host: process.env.NEWSLETTER_SMTP_HOST || "smtp.mail.yahoo.com", port: Number(process.env.NEWSLETTER_SMTP_PORT || 465), secure: true,
    auth: { user: FROM, pass: process.env.NEWSLETTER_SMTP_PASS },
  });
  return transport;
}
const esc = (s) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));

/** Wysyła raport PDF na adres e-mail konta QA. Zwraca true/false. */
export async function mailReport({ email, report, photo, jobId }) {
  const t = mailer();
  if (!t || !email || !report) return false;
  const pdf = await reportPdf(report, { photo });
  const name = report.product || report.meta?.name || "produkt";
  const link = `https://qasupport.jembezpiecznie.com/quality/etykieta/?job=${encodeURIComponent(jobId || "")}`;
  const c = report.counts || {};
  const html = `<div style="font-family:Arial,sans-serif;max-width:620px;color:#1d2733">
    <p style="font-size:12px;letter-spacing:.06em;color:#8c1d2c;font-weight:bold">QA SUPPORT · ANALIZA ETYKIETY</p>
    <h2 style="color:#0d1b2a;margin:0 0 8px">Raport: ${esc(name)}</h2>
    <p><b>Werdykt: ${esc(report.verdict?.label)}</b><br>${esc(report.verdict?.text)}</p>
    <p>Niezgodności krytyczne: <b>${c.krytyczna || 0}</b> · uchybienia średnie: <b>${c.srednia || 0}</b> · do weryfikacji: <b>${c.weryfikacja || 0}</b> · zgodne: <b>${c.zgodne || 0}</b></p>
    <p>Pełny raport z kartą kontrolną 15 kryteriów, analizą prawną i planem CAPA jest w załączniku (PDF). Wersja z etykietą ze strzałkami jest w module: <a href="${link}">otwórz analizę w QA Support</a>.</p>
    <p style="font-size:12px;color:#5b6875">Raport nr ${esc(report.number)} · Analiza: ${esc(report.engine)}.<br>Przeanalizowane przez Jem Bezpiecznie.</p></div>`;
  const text = `Raport analizy etykiety: ${name}\nWerdykt: ${report.verdict?.label}\n${report.verdict?.text}\n\nNiezgodności krytyczne: ${c.krytyczna || 0}, średnie: ${c.srednia || 0}, do weryfikacji: ${c.weryfikacja || 0}, zgodne: ${c.zgodne || 0}.\nPełny raport w załączniku (PDF). Analiza w module: ${link}\n\nPrzeanalizowane przez Jem Bezpiecznie.`;
  await t.sendMail({ from: `"Jem Bezpiecznie · QA Support" <${FROM}>`, to: email, subject: `Raport analizy etykiety: ${name} – ${report.verdict?.label || ""}`.slice(0, 180), html, text, attachments: [{ filename: pdfFileName(report), content: pdf, contentType: "application/pdf" }] });
  return true;
}

/** Zwykły e-mail tekstowy (przegląd tygodniowy). Zwraca true/false. */
export async function sendPlainMail({ to, subject, text }) {
  const t = mailer();
  if (!t || !to) return false;
  await t.sendMail({ from: `"Jem Bezpiecznie · QA Support" <${FROM}>`, to, subject: String(subject).slice(0, 180), text });
  return true;
}
