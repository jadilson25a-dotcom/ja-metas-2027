// Peças visuais reaproveitadas nas telas.
import React, { useEffect, useRef } from "react";
import { X, Pencil } from "lucide-react";
import { AUTOR } from "./dados.js";

export const cx = (...a) => a.filter(Boolean).join(" ");
const TIPOS = {
  pri: "bg-accent text-on-accent hover:brightness-110",
  sec: "border border-line bg-surface hover:bg-raised",
  leve: "text-muted hover:bg-raised hover:text-ink",
  perigo: "border border-line text-danger hover:bg-raised",
};
export function Botao({ tipo = "sec", Icone, className, children, ...p }) {
  return (
    <button type="button" {...p} className={cx("inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[.98] disabled:opacity-50", TIPOS[tipo], className)}>
      {Icone && <Icone size={18} aria-hidden className="shrink-0" />}{children}
    </button>
  );
}
export function BotaoIcone({ Icone, rotulo, className, ...p }) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} {...p} className={cx("grid size-11 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-raised hover:text-ink active:scale-95 disabled:opacity-30", className)}>
      <Icone size={20} aria-hidden />
    </button>
  );
}
export const campo = "w-full min-w-0 rounded-xl border border-line bg-bg px-3 py-2.5 text-base text-ink placeholder:text-muted";
export function Campo({ rotulo, dica, erro, children, className }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-sm font-semibold">{rotulo}</span>
      {children}
      {dica && !erro && <span className="mt-1 block text-xs text-muted">{dica}</span>}
      {erro && <span role="alert" className="mt-1 block text-sm text-danger">{erro}</span>}
    </label>
  );
}
/** Marca do autor: selo JA. */
export function Selo({ className = "size-10" }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cx("shrink-0", className)}><rect width="48" height="48" rx="13" fill="var(--accent)" />
      <path d="M20 14v14.5a5.5 5.5 0 0 1-11 0M24 34l7.5-20L39 34M27 28h9" fill="none" stroke="var(--on-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
}
export const Marca = ({ titulo, nome, aoTocar, className }) => (
  <button type="button" onClick={aoTocar} aria-label={`${titulo}, ${nome || AUTOR}. Mudar o nome`} className={cx("flex min-w-0 items-center gap-3 rounded-xl text-left", className)}><Selo /><div className="min-w-0 leading-tight"><p className="truncate text-xl font-extrabold">{titulo}</p><p className="flex items-center gap-1.5 text-sm text-muted"><span className="truncate">{nome || AUTOR}</span><Pencil size={14} aria-hidden className="shrink-0 text-accent" /></p></div></button>
);
/** Grupo de opções em que só uma fica ativa. */
export function Segmentos({ valor, aoMudar, opcoes, rotulo, className }) {
  return (
    <div role="group" aria-label={rotulo} className={cx("flex rounded-xl border border-line bg-bg p-1", className)}>
      {opcoes.map(([v, t, Icone]) => (
        <button key={v} type="button" aria-pressed={valor === v} onClick={() => aoMudar(v)}
          className={cx("inline-flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 text-sm font-semibold transition", valor === v ? "bg-raised text-ink" : "text-muted hover:text-ink")}>
          {Icone && <Icone size={16} aria-hidden />}{t}
        </button>
      ))}
    </div>
  );
}
export function Barra({ pct, rotulo, className }) {
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={cx("h-2 overflow-hidden rounded-full bg-raised", className)}>
      <div className="barra h-full rounded-full bg-[var(--c,var(--accent))]" style={{ width: pct + "%" }} />
    </div>
  );
}
export function Categoria({ cat }) {
  return <span className={`cat-${cat.cor} inline-flex min-w-0 items-center gap-1.5 text-[var(--c)]`}><i aria-hidden className="size-2 shrink-0 rounded-full bg-[var(--c)]" /><span className="truncate">{cat.nome}</span></span>;
}
/** Janela sobre a tela: folha inteira no celular, caixa central no computador. */
export function Janela({ titulo, aoFechar, inerte, pequena, children, rodape }) {
  const ref = useRef(null);
  useEffect(() => {
    const antes = document.activeElement;
    ref.current?.focus();
    return () => { if (antes?.isConnected) antes.focus(); };
  }, []);
  return (
    <div inert={inerte} className={cx("fixed inset-0 z-30 flex justify-center bg-black/60 sm:items-center sm:p-6", pequena ? "items-center p-4" : "items-stretch")}
      onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titulo}
        className={cx("entra flex w-full flex-col overflow-hidden bg-surface outline-none sm:h-auto sm:max-h-full sm:rounded-2xl", pequena ? "max-w-sm rounded-2xl" : "h-full sm:max-w-2xl")}>
        <header className="flex items-center gap-2 border-b border-line py-2 pl-5 pr-2">
          <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{titulo}</h2>
          <BotaoIcone Icone={X} rotulo="Fechar" onClick={aoFechar} />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {rodape && <footer className="flex flex-wrap justify-end gap-2 border-t border-line p-4">{rodape}</footer>}
      </section>
    </div>
  );
}
