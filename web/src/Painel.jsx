// Tela principal: resumo, linha do ano, filtros, cards e roadmap.
import React, { useEffect, useState } from "react";
import { Search, SlidersHorizontal, LayoutGrid, Columns3, BookOpen, Flame, ChevronLeft, ChevronRight, X, Plus } from "lucide-react";
import { ANO, FILTRO_VAZIO, LEMA, MESES, PRIORIDADES, STATUS, TRIMESTRES, comUnidade, dataBR, filtrar, hojeISO, ordenar, posNoAno, progresso, resumo, saudacao, situacaoDoAno, status, textoHabito } from "./dados.js";
import { Barra, Botao, BotaoIcone, Categoria, Segmentos, campo, cx } from "./ui.jsx";
import { Marco, MaisUm } from "./Detalhe.jsx";

function Resumo({ metas, filtro, setFiltro }) {
  const r = resumo(metas);
  const itens = [["Total de metas", r.total, ""], ["Em andamento", r.andamento, "andamento"], ["Concluídas", r.concluidas, "concluida"]];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {itens.map(([t, v, s]) => (
        <button key={t} type="button" aria-pressed={filtro.status === s} onClick={() => setFiltro({ ...filtro, status: s })}
          className={cx("flex flex-col justify-start rounded-2xl border bg-surface p-4 text-left transition hover:bg-raised", s && filtro.status === s ? "border-accent" : "border-line")}>
          <span className="block text-3xl font-bold tabular-nums">{v}</span><span className="text-sm text-muted">{t}</span>
        </button>
      ))}
      <div className="rounded-2xl border border-line bg-surface p-4"><span className="block text-3xl font-bold tabular-nums">{r.geral}%</span><span className="text-sm text-muted">Progresso geral</span><Barra pct={r.geral} rotulo="Progresso geral" className="mt-2 h-1.5" /></div>
    </div>
  );
}

const Lema = () => (
  <section aria-label={`Lema do ano ${ANO}`} className="cat-ambar rounded-2xl border border-[var(--c)]/50 bg-surface p-4 sm:p-5">
    <h2 className="text-sm font-bold text-[var(--c)]">Lema do ano {ANO}</h2>
    <blockquote className="mt-2 text-lg font-semibold leading-snug">“{LEMA.texto}”</blockquote>
    <p className="mt-2 text-sm text-muted">{LEMA.ref}</p>
  </section>
);

function Saudacao({ metas, nome }) {
  const [, atualiza] = useState(0);
  // Troca de bom dia para boa tarde mesmo com o app aberto
  useEffect(() => {
    const f = () => atualiza((n) => n + 1), t = setInterval(f, 60000);
    document.addEventListener("visibilitychange", f);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); };
  }, []);
  const s = saudacao(metas, nome);
  return <div><p className="break-words text-xl font-bold leading-snug">{s.ola}</p><p className="text-muted">{s.frase}</p>
    <p className="mt-3 border-t border-line pt-3 text-sm"><span className="text-muted">Palavra do dia: </span><b className="text-accent">{s.palavra[0]}.</b> {s.palavra[1]}</p></div>;
}

/** Régua do ano: meses, dia de hoje e o prazo de cada meta. */
function LinhaDoAno({ metas, catDe }) {
  const a = situacaoDoAno(), hoje = hojeISO();
  return (
    <section aria-label={`Linha do ano de ${ANO}`} className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="text-lg font-bold">{a.faltaComecar ? `${a.faltaComecar === 1 ? "Falta 1 dia" : `Faltam ${a.faltaComecar} dias`} para ${ANO} começar` : a.restantes ? (a.restantes === 1 ? `Último dia de ${ANO}` : `${a.restantes} dias restantes em ${ANO}`) : `${ANO} terminou`}</p>
        <p className="text-sm text-muted">{a.faltaComecar ? `${a.restantes} dias pela frente, 0% do ano concluído` : `${a.pct}% do ano concluído`}</p>
      </div>
      <div className="relative mt-6 h-3" aria-hidden>
        <div className="absolute inset-0 flex gap-0.5">{MESES.map((m) => <i key={m} className="flex-1 bg-raised first:rounded-l-full last:rounded-r-full" />)}</div>
        <div className="barra absolute inset-y-0 left-0 rounded-full bg-muted/60" style={{ width: a.pct + "%" }} />
        {metas.filter((m) => m.prazo).map((m) => (
          <i key={m.id} title={`${m.titulo}: ${dataBR(m.prazo)}`} className={cx(`cat-${catDe(m).cor} absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[var(--c)]`, progresso(m) >= 100 ? "bg-[var(--c)]" : "bg-surface")} style={{ left: `clamp(8px, ${posNoAno(m.prazo)}%, calc(100% - 8px))` }} />
        ))}
        {hoje.startsWith(String(ANO)) && <i className="absolute -inset-y-1.5 w-0.5 rounded bg-ink" style={{ left: posNoAno(hoje) + "%" }} />}
      </div>
      <div className="mt-3 flex text-xs text-muted" aria-hidden>{MESES.map((m) => <span key={m} className="flex-1 text-center"><span className="sm:hidden">{m[0]}</span><span className="hidden sm:inline">{m.slice(0, 3)}</span></span>)}</div>
      <p className="mt-2 text-xs text-muted">Cada bolinha é o prazo de uma meta. Cheia quando concluída.</p>
    </section>
  );
}

const Sel = ({ rotulo, todos = "todas", valor, aoMudar, children }) => (
  <select aria-label={rotulo} value={valor} onChange={(e) => aoMudar(e.target.value)} className={cx(campo, "text-sm", valor !== "" && "border-accent")}><option value="">{rotulo}: {todos}</option>{children}</select>
);
function Filtros({ filtro, setFiltro, categorias }) {
  const [aberto, setAberto] = useState(false);
  const ativos = ["categoria", "trimestre", "prioridade", "status"].filter((k) => filtro[k] !== "").length;
  const por = (k) => (v) => setFiltro({ ...filtro, [k]: v });
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1"><Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input id="busca" type="search" aria-label="Buscar metas" placeholder="Buscar metas" className={cx(campo, "pl-10")} value={filtro.busca} onChange={(e) => por("busca")(e.target.value)} /></div>
        <Botao Icone={SlidersHorizontal} aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="md:hidden">Filtros{ativos ? ` (${ativos})` : ""}</Botao>
      </div>
      <div className={cx("grid-cols-2 gap-2 md:grid md:grid-cols-4", aberto ? "grid" : "hidden")}>
        <Sel rotulo="Categoria" valor={filtro.categoria} aoMudar={por("categoria")}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</Sel>
        <Sel rotulo="Trimestre" todos="todos" valor={filtro.trimestre} aoMudar={por("trimestre")}>{Object.entries(TRIMESTRES).map(([k, v]) => <option key={k} value={k}>Q{k} ({v})</option>)}<option value="0">Sem trimestre</option></Sel>
        <Sel rotulo="Prioridade" valor={filtro.prioridade} aoMudar={por("prioridade")}>{Object.entries(PRIORIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel>
        <Sel rotulo="Situação" valor={filtro.status} aoMudar={por("status")}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel>
      </div>
      {(ativos > 0 || filtro.busca) && <Botao tipo="leve" Icone={X} onClick={() => setFiltro(FILTRO_VAZIO)} className="-ml-2 px-2">Limpar busca e filtros</Botao>}
    </div>
  );
}

function Card({ m, cat, abrir, mudar }) {
  const pct = progresso(m), st = status(m), prox = m.marcos.find((x) => !x.feito);
  const quando = m.prazo ? `até ${dataBR(m.prazo).slice(0, 5)}` : m.trimestre ? `Q${m.trimestre}` : "";
  return (
    <article className={`cat-${cat.cor} flex flex-col rounded-2xl border border-line bg-surface transition hover:border-muted/60`}>
      <button type="button" onClick={() => abrir(m.id)} className="flex flex-1 flex-col justify-start rounded-2xl p-4 pb-0 text-left">
        <span className="flex items-center gap-3 text-xs font-medium text-muted"><Categoria cat={cat} />{m.prioridade === "alta" && <span className="text-ink">Alta</span>}<span className="ml-auto whitespace-nowrap">{quando}</span></span>
        <span className="mt-2 block break-words text-lg font-bold leading-snug">{m.titulo}</span>
        {m.porque && <span className="mt-1 line-clamp-2 text-sm text-muted">{m.porque}</span>}
        <span className="mb-2 mt-auto flex items-baseline pt-4 justify-between gap-3 text-sm">
          <span className={st === "atrasada" ? "text-danger" : "text-muted"}>{st === "atrasada" ? "Atrasada" : m.tipo === "numerica" ? `${comUnidade(m.atual, m.unidade)} de ${comUnidade(m.alvo, m.unidade)}` : m.marcos.length ? `${m.marcos.filter((x) => x.feito).length} de ${m.marcos.length} marcos` : STATUS[st]}{m.exemplo && " · exemplo"}</span>
          <b className="tabular-nums">{pct}%</b>
        </span>
      </button>
      <div className="px-4 pb-4"><Barra pct={pct} rotulo={`Andamento: ${m.titulo}`} />
        {m.tipo === "checklist" && prox && <div className="-mb-2 mt-2"><Marco pequeno x={prox} aoMarcar={() => mudar(m.id, (a) => ({ ...a, marcos: a.marcos.map((y) => (y.id === prox.id ? { ...y, feito: true } : y)) }), "Marco concluído", true)} /></div>}
        {m.biblia && <div className="mt-3 flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-1.5 text-sm text-muted"><Flame size={16} aria-hidden className="shrink-0 text-[var(--c)]" />{textoHabito(m)}</span><Botao Icone={BookOpen} className="shrink-0 px-3" onClick={() => abrir(m.id)}>Leitura do dia</Botao></div>}
        {m.habito && !m.biblia && pct < 100 && <div className="mt-3"><MaisUm m={m} mudar={mudar} /></div>}
      </div>
    </article>
  );
}

function Roadmap({ metas, catDe, abrir, mover, nova, filtrando }) {
  const semT = metas.filter((m) => !m.trimestre);
  const Item = ({ m }) => (
    <li className={`cat-${catDe(m).cor} rounded-xl border border-line bg-bg`}>
      <button type="button" onClick={() => abrir(m.id)} className="w-full rounded-xl px-3 pb-1 pt-3 text-left"><span className="text-xs"><Categoria cat={catDe(m)} /></span><span className="mb-2 mt-1 block break-words text-sm font-semibold leading-snug">{m.titulo}</span><Barra pct={progresso(m)} rotulo={`Andamento: ${m.titulo}`} className="h-1.5" /></button>
      <div className="flex items-center justify-between pl-1 pr-1 text-xs text-muted">
        <BotaoIcone Icone={ChevronLeft} rotulo={`Mover ${m.titulo} para o trimestre anterior`} disabled={m.trimestre <= 1} onClick={() => mover(m, m.trimestre - 1)} />
        <span className="tabular-nums">{progresso(m)}%{m.prazo && `, até ${dataBR(m.prazo).slice(0, 5)}`}</span>
        <BotaoIcone Icone={ChevronRight} rotulo={`Mover ${m.titulo} para o próximo trimestre`} disabled={m.trimestre >= 4} onClick={() => mover(m, m.trimestre + 1)} />
      </div>
    </li>
  );
  return (
    <div className="space-y-4">
      {semT.length > 0 && <section className="rounded-2xl border border-dashed border-muted/60 p-4"><h3 className="font-bold">Sem trimestre</h3><p className="mb-3 text-sm text-muted">Use a seta da direita para colocar no Q1 e siga até o trimestre certo.</p><ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{semT.map((m) => <Item key={m.id} m={m} />)}</ul></section>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((t) => {
          const l = metas.filter((m) => m.trimestre === t), abertas = l.filter((m) => progresso(m) < 100).length;
          return (
            <section key={t} className="rounded-2xl border border-line bg-surface p-4">
              <h3 className="flex items-baseline gap-2"><b className="text-xl">Q{t}</b><span className="text-sm text-muted">{TRIMESTRES[t]}</span><span className="ml-auto text-sm text-muted">{l.length === 1 ? "1 meta" : `${l.length} metas`}</span></h3>
              {abertas > 4 && <p className="mt-1 text-sm text-warn">{abertas} metas abertas. Vale passar alguma para outro trimestre.</p>}
              {l.length ? <ul className="mt-3 space-y-3">{l.map((m) => <Item key={m.id} m={m} />)}</ul> : <p className="mt-3 text-sm text-muted">{filtrando ? "Nada com esses filtros." : "Nenhuma meta aqui ainda."}</p>}
              {!filtrando && <Botao tipo="leve" Icone={Plus} onClick={() => nova(t)} className="mt-2 w-full">Meta no Q{t}</Botao>}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function Painel({ estado, catDe, filtro, setFiltro, visao, setVisao, abrir, mudar, mover, nova, limparExemplos, criarBiblia, dispensarBiblia }) {
  const { metas, categorias } = estado, visiveis = ordenar(filtrar(metas, filtro));
  const filtrando = Object.values(filtro).some((v) => v !== "");
  return (
    <div className="space-y-5">
      <Saudacao metas={metas} nome={estado.nome} />
      <Lema />
      <Resumo {...{ metas, filtro, setFiltro }} />
      <LinhaDoAno metas={metas} catDe={catDe} />
      {metas.some((m) => m.exemplo) && <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line py-2 pl-4 pr-2 text-sm"><span className="text-muted">Há metas de exemplo na lista.</span><Botao onClick={limparExemplos}>Limpar exemplos</Botao></div>}
      {!estado.semBiblia && !metas.some((m) => m.biblia) && <section className="cat-azul rounded-2xl border border-line bg-surface p-4"><h2 className="flex items-center gap-2 text-lg font-bold"><BookOpen size={20} aria-hidden className="shrink-0 text-[var(--c)]" />Ler a Bíblia em {ANO}</h2><p className="mt-1 text-sm text-muted">Do Gênesis ao Apocalipse em 365 dias. O app mostra a leitura do dia e você marca cada versículo.</p><div className="mt-3 flex gap-2"><Botao tipo="pri" onClick={criarBiblia}>Começar</Botao><Botao tipo="leve" onClick={dispensarBiblia}>Agora não</Botao></div></section>}
      <Segmentos rotulo="Visualização" valor={visao} aoMudar={setVisao} className="md:max-w-xs" opcoes={[["cards", "Cards", LayoutGrid], ["roadmap", "Roadmap", Columns3]]} />
      <Filtros {...{ filtro, setFiltro, categorias }} />
      {visao === "roadmap" && metas.length ? <Roadmap {...{ metas: visiveis, catDe, abrir, mover, nova, filtrando }} />
        : visiveis.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visiveis.map((m) => <Card key={m.id} {...{ m, cat: catDe(m), abrir, mudar }} />)}</div>
        : <div className="rounded-2xl border border-dashed border-muted/60 px-6 py-12 text-center"><p className="font-bold">{metas.length ? "Nenhuma meta encontrada" : "Nenhuma meta ainda"}</p><p className="mb-4 mt-1 text-sm text-muted">{metas.length ? "Tente outra busca ou limpe os filtros." : `Comece pela que mais importa em ${ANO}.`}</p>{!metas.length && <Botao tipo="pri" Icone={Plus} onClick={() => nova()}>Criar meta</Botao>}</div>}
    </div>
  );
}
