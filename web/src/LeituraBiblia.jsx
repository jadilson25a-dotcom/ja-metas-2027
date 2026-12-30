// Leitura do dia: capítulos do plano e um botão para cada versículo.
import React, { useState } from "react";
import { Check, CheckCheck, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { diaDoAno, dataDoDia, registrarLeitura } from "./dados.js";
import { CAPITULOS, LIVROS, alternarVerso, capitulosDoDia, diaCompleto, diaDoCapitulo, lidosNoCap, marcarCapitulo, nomeDaLeitura, primeiroAberto, versoLido } from "./biblia.js";
import { Botao, BotaoIcone, campo, cx } from "./ui.jsx";

export function LeituraBiblia({ m, mudar }) {
  const b = m.biblia, hoje = diaDoAno(), aberto = primeiroAberto(b);
  const [dia, setDia] = useState(() => (hoje >= 0 ? hoje : Math.max(0, aberto)));
  const marcar = (fn, texto) => mudar(m.id, (a) => registrarLeitura(a, fn(a.biblia)), texto, !!texto);
  const caps = capitulosDoDia(dia), completo = diaCompleto(b, dia);
  const atrasados = aberto >= 0 && hoje > aberto ? Array.from({ length: hoje - aberto }, (_, k) => aberto + k).filter((d) => !diaCompleto(b, d)).length : 0;
  return (
    <section aria-label="Leitura do dia">
      {atrasados > 0 && aberto !== dia && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-line py-1 pl-3 pr-1 text-sm"><span className="text-warn">{atrasados === 1 ? "1 dia ficou para trás" : `${atrasados} dias ficaram para trás`}</span><Botao tipo="leve" className="px-3" onClick={() => setDia(aberto)}>Ver o primeiro</Botao></div>
      )}
      <div className="flex items-center gap-1 rounded-xl bg-raised p-1">
        <BotaoIcone Icone={ChevronLeft} rotulo="Dia anterior" disabled={dia === 0} onClick={() => setDia(dia - 1)} />
        <div className="min-w-0 flex-1 text-center"><p className="text-sm text-muted">{dia === hoje ? "Hoje, " : ""}{dataDoDia(dia)}, dia {dia + 1} de 365</p><h4 className="break-words text-lg font-bold leading-snug">{nomeDaLeitura(dia)}</h4></div>
        <BotaoIcone Icone={ChevronRight} rotulo="Próximo dia" disabled={dia === 364} onClick={() => setDia(dia + 1)} />
      </div>
      <div className="mt-2 flex gap-2">
        <select aria-label="Ir para o livro" className={cx(campo, "text-sm")} value="" onChange={(e) => setDia(diaDoCapitulo(Number(e.target.value)))}><option value="" disabled>Ir para um livro</option>{LIVROS.map((l) => <option key={l.nome} value={l.inicio}>{l.nome}</option>)}</select>
        {hoje >= 0 && dia !== hoje && <Botao className="shrink-0" onClick={() => setDia(hoje)}>Hoje</Botao>}
      </div>

      {caps.map((i) => {
        const c = CAPITULOS[i], n = lidosNoCap(b, i), tudo = n === c.versos, nome = c.unico ? c.livro : `${c.livro} ${c.cap}`;
        return (
          <div key={i} className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <h5 className="min-w-0 font-bold">{nome} <span className="whitespace-nowrap text-sm font-normal tabular-nums text-muted">{n} de {c.versos}</span></h5>
              <Botao tipo="leve" Icone={tudo ? RotateCcw : CheckCheck} className="shrink-0 px-2" aria-label={`${tudo ? "Desmarcar" : "Marcar"} ${nome} inteiro`} onClick={() => marcar((x) => marcarCapitulo(x, i, !tudo), tudo ? `${nome} desmarcado` : `${nome} lido`)}>{tudo ? "Desmarcar" : "Marcar tudo"}</Botao>
            </div>
            <div className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
              {Array.from({ length: c.versos }, (_, k) => k + 1).map((v) => {
                const lido = versoLido(b, i, v);
                return <button key={v} type="button" aria-pressed={lido} aria-label={`${nome}, versículo ${v}`} onClick={() => marcar((x) => alternarVerso(x, i, v))}
                  className={cx("h-11 rounded-lg border text-sm font-semibold tabular-nums transition active:scale-95", lido ? "border-[var(--c)] bg-[var(--c)] text-surface" : "border-line bg-bg hover:bg-raised")}>{v}</button>;
              })}
            </div>
          </div>
        );
      })}
      {completo && <div className="mt-5 flex items-center justify-between gap-2 rounded-xl bg-raised py-2 pl-4 pr-2"><span className="flex items-center gap-2 font-semibold"><Check size={20} aria-hidden className="shrink-0 text-[var(--c)]" />Leitura do dia completa</span>{dia < 364 && <Botao onClick={() => setDia(dia + 1)}>Próximo dia</Botao>}</div>}
      <p className="mt-4 text-xs text-muted">Numeração da Almeida Corrigida Fiel. Em outras traduções, alguns capítulos podem ter um versículo a mais ou a menos.</p>
    </section>
  );
}
