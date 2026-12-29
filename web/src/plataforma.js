// Diferenças entre navegador, PWA e APK: salvar arquivo, copiar, compartilhar e instalar.
const nativo = () => window.AppNativo;

/** Salva um arquivo. true = salvo, false = cancelado, rejeita em caso de erro. */
export function baixar(nome, texto, mime) {
  if (nativo()) return new Promise((ok, erro) => {
    window.__exportou = (r) => (r === "ok" ? ok(true) : r === "cancelado" ? ok(false) : erro(new Error(r)));
    nativo().exportar(nome, texto, mime);
  });
  const url = URL.createObjectURL(new Blob([texto], { type: mime }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nome });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return Promise.resolve(true);
}
export async function copiar(texto) {
  try { if (nativo()) return nativo().copiar(texto); await navigator.clipboard.writeText(texto); return true; } catch { /* tenta o jeito antigo */ }
  const t = Object.assign(document.createElement("textarea"), { value: texto });
  document.querySelector('[role="dialog"]')?.append(t) ?? document.body.append(t);
  t.select(); const ok = document.execCommand("copy"); t.remove(); return ok;
}
export const podeCompartilhar = () => !!(nativo() || navigator.share);
export const compartilhar = (texto) => (nativo() ? nativo().compartilhar(texto) : navigator.share({ title: "JA Metas 2027", text: texto }).catch(() => {}));

/** Liga o modo offline e avisa quando o navegador permite instalar. */
export function prepararPWA(aoPoderInstalar) {
  if (nativo() || !location.protocol.startsWith("http")) return undefined;
  navigator.serviceWorker?.register("sw.js").catch(() => {});
  const pedir = (e) => {
    e.preventDefault();
    aoPoderInstalar(async () => { aoPoderInstalar(null); await e.prompt(); });
  };
  const pronto = () => aoPoderInstalar(null);
  addEventListener("beforeinstallprompt", pedir); addEventListener("appinstalled", pronto);
  return () => { removeEventListener("beforeinstallprompt", pedir); removeEventListener("appinstalled", pronto); };
}
