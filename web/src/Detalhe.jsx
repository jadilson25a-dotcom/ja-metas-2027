// Tela de uma meta: andamento, marcos ou valor, e diário de bordo.
import React, { useState } from "react";
import { Check, Copy, Pencil, Trash2, Plus, RotateCcw, Flame } from "lucide-react";
import { feitoHoje, registrarAvanco, textoHabito, PRIORIDADES, STATUS, comUnidade, dataBR, hojeISO, lerNumero, novoId, progresso, soma, status } from "./dados.js";
import { LeituraBiblia } from "./LeituraBiblia.jsx";
import { Barra, Botao, BotaoIcone, Campo, Categoria, Janela, campo, cx } from "./ui.jsx";

export function Marco({ x, aoMarcar, pequeno }) {
  return (
    <button type="button" role="checkbox" aria-checked={x.feito} onClick={aoMarcar} className={cx("flex w-full items-center gap-3 rounded-xl text-left transition", pequeno ? "min-h-11 text-sm" : "min-h-12 px-1 hover:bg-raised")}>
      <span className={cx("grid size-6 shrink-0 place-items-center rounded-lg border-2 transition", x.feito ? "border-[var(--c)] bg-[var(--c)] text-surface" : "border-muted")}>{x.feito && <Check size={16} strokeWidth={3} aria-hidden />}</span>
      <span className={cx("min-w-0 break-words", x.feito && "text-muted line-through")}>{x.texto}</span>
    </button>
  );
}

/** Botão de um toque para metas contínuas. */
export function MaisUm({ m, mudar }) {
  const hoje = feitoHoje(m), numerica = m.tipo === "numerica", pronto = !numerica && hoje > 0;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted"><Flame size={16} aria-hidden className="shrink-0 text-[var(--c)]" />{textoHabito(m)}</span>
      <Botao disabled={pronto} aria-label={`${pronto ? "Feito hoje" : "+1 hoje"}: ${m.titulo}`} className="shrink-0 px-3" onClick={() => mudar(m.id, (a) => registrarAvanco(a, 1), numerica ? `Mais 1 hoje: ${comUnidade(soma(m.atual, 1), m.unidade)}` : "Registrado hoje", true)}>
        {pronto ? <><Check size={16} aria-hidden />Feito hoje</> : `+1 hoje${numerica && hoje ? ` (${hoje.toLocaleString("pt-BR")})` : ""}`}</Botao>
    </div>
  );
}

export function Detalhe({ meta: m, cat, mudar, aoEditar, aoDuplicar, aoExcluir, aoFechar, inerte }) {
  const [valor, setValor] = useState(""), [erro, setErro] = useState(""), [marco, setMarco] = useState(""), [nota, setNota] = useState("");
  const pct = progresso(m), st = status(m);

  function registrar(modo) {
    const v = lerNumero(valor);
    if (Number.isNaN(v)) return setErro("Digite um número.");
    if (v < 0) return setErro("Não pode ser negativo.");
    setErro(""); setValor("");
    mudar(m.id, (a) => (modo === "somar" ? (v ? registrarAvanco(a, v) : a) : { ...a, atual: v }), "Valor atualizado", true);
  }
  const addMarco = (e) => { e.preventDefault(); if (!marco.trim()) return; const t = marco.trim(); setMarco(""); mudar(m.id, (a) => ({ ...a, feita: false, marcos: [...a.marcos, { id: novoId(), texto: t, feito: false }] })); };
  const addNota = (e) => { e.preventDefault(); if (!nota.trim()) return; const t = nota.trim(); setNota(""); mudar(m.id, (a) => ({ ...a, notas: [{ id: novoId(), data: hojeISO(), texto: t }, ...a.notas] }), "Anotação salva"); };
  const quando = m.prazo ? `até ${dataBR(m.prazo)}` : m.trimestre ? `Q${m.trimestre}` : "sem trimestre";

  return (
    <Janela titulo="Meta" aoFechar={() => aoFechar(!!nota.trim())} inerte={inerte}
      rodape={<><Botao tipo="perigo" Icone={Trash2} onClick={aoExcluir} className="max-sm:flex-1 max-sm:px-2">Excluir</Botao><Botao Icone={Copy} onClick={aoDuplicar} className="max-sm:flex-1 max-sm:px-2">Duplicar</Botao><Botao tipo="pri" Icone={Pencil} onClick={aoEditar} className="max-sm:flex-1 max-sm:px-2">Editar</Botao></>}>
      <div className={`cat-${cat.cor} space-y-7`}>
        <div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted"><Categoria cat={cat} /><span>Prioridade {PRIORIDADES[m.prioridade].toLowerCase()}</span><span>{quando}</span></p>
          <h3 className="mt-2 break-words text-2xl font-bold leading-tight">{m.titulo}</h3>
          {m.porque && <p className="mt-2 whitespace-pre-line break-words text-muted">{m.porque}</p>}
          <div className="mt-5 flex items-end justify-between"><span className={cx("text-sm font-semibold", st === "atrasada" ? "text-danger" : "text-muted")}>{STATUS[st]}</span><span className="text-3xl font-bold tabular-nums">{m.biblia ? (Math.floor((m.atual / m.alvo) * 1000) / 10).toLocaleString("pt-BR") : pct}%</span></div>
          <Barra pct={pct} rotulo="Andamento da meta" className="mt-2 h-3" />
          {m.biblia ? <p className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted"><span className="tabular-nums">{comUnidade(m.atual, m.unidade)} de {comUnidade(m.alvo, "")}</span><span className="flex items-center gap-1.5"><Flame size={16} aria-hidden className="text-[var(--c)]" />{textoHabito(m)}</span></p> : m.habito ? <div className="mt-4"><MaisUm m={m} mudar={mudar} /></div> : m.avanco && <p className="mt-2 text-sm text-muted">Último avanço em {dataBR(m.avanco)}</p>}
        </div>

        {m.biblia ? <LeituraBiblia m={m} mudar={mudar} /> : m.tipo === "numerica" ? (
          <section>
            <h4 className="font-bold">Andamento</h4>
            <p className="mt-1 tabular-nums"><b>{comUnidade(m.atual, m.unidade)}</b> <span className="text-muted">de {comUnidade(m.alvo, m.unidade)}</span></p>
            <Campo rotulo="Quanto avançou?" erro={erro} className="mt-3"><input className={campo} inputMode="decimal" placeholder="Ex.: 250" value={valor} onChange={(e) => setValor(e.target.value)} onKeyDown={(e) => e.key === "Enter" && registrar("somar")} /></Campo>
            <div className="mt-2 grid grid-cols-2 gap-2"><Botao Icone={Plus} onClick={() => registrar("somar")}>Somar</Botao><Botao onClick={() => registrar("total")}>Usar como total</Botao></div>
          </section>
        ) : (
          <section>
            <h4 className="font-bold">Marcos {m.marcos.length > 0 && <span className="font-normal text-muted">{m.marcos.filter((x) => x.feito).length} de {m.marcos.length}</span>}</h4>
            {m.marcos.length ? (
              <ul className="mt-1">{m.marcos.map((x) => <li key={x.id}><Marco x={x} aoMarcar={() => mudar(m.id, (a) => ({ ...a, marcos: a.marcos.map((y) => (y.id === x.id ? { ...y, feito: !y.feito } : y)) }))} /></li>)}</ul>
            ) : (
              <div className="mt-2">
                <p className="mb-3 text-sm text-muted">Divida a meta em passos menores para ver o progresso, ou marque tudo de uma vez.</p>
                <Botao Icone={m.feita ? RotateCcw : Check} onClick={() => mudar(m.id, (a) => ({ ...a, feita: !a.feita }))}>{m.feita ? "Reabrir meta" : "Marcar como concluída"}</Botao>
              </div>
            )}
            <form onSubmit={addMarco} className="mt-3 flex gap-2"><input aria-label="Novo marco" placeholder="Novo marco" className={campo} maxLength={200} value={marco} onChange={(e) => setMarco(e.target.value)} /><Botao type="submit" Icone={Plus} disabled={!marco.trim()}>Incluir</Botao></form>
          </section>
        )}

        <section>
          <h4 className="font-bold">Diário de bordo</h4>
          <form onSubmit={addNota} className="mt-2"><textarea aria-label="Nova anotação" rows={2} maxLength={2000} placeholder="O que avançou hoje?" className={campo} value={nota} onChange={(e) => setNota(e.target.value)} />
            <Botao type="submit" disabled={!nota.trim()} className="mt-2">Salvar anotação</Botao></form>
          <ul className="mt-4 divide-y divide-line">
            {m.notas.map((x) => (
              <li key={x.id} className="flex items-start gap-2 py-2"><div className="min-w-0 flex-1 py-1"><time className="text-xs text-muted">{dataBR(x.data)}</time><p className="whitespace-pre-line break-words">{x.texto}</p></div>
                <BotaoIcone Icone={Trash2} rotulo="Excluir anotação" onClick={() => mudar(m.id, (a) => ({ ...a, notas: a.notas.filter((y) => y.id !== x.id) }), "Anotação excluída", true)} /></li>
            ))}
          </ul>
        </section>
      </div>
    </Janela>
  );
}
