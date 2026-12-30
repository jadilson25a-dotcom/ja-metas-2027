// Estado geral, navegação, janelas e avisos.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Target, NotebookPen, Settings, Plus, Moon, Sun, CircleCheck, ChartColumn, Copy, Download, FileText, MonitorSmartphone, Share2 } from "lucide-react";
import { ANO, FILTRO_VAZIO, dataBR, fimDoTrimestre, hojeISO, juntar, relatorio, metaBiblia, metaVazia, novoId, progresso, trimestreDe } from "./dados.js";
import { StorageService } from "./StorageService.js";
import { baixar, compartilhar, copiar, podeCompartilhar, prepararPWA } from "./plataforma.js";
import { Analytics } from "./Analytics.jsx";
import { Botao, BotaoIcone, Campo, Janela, Marca, campo, cx } from "./ui.jsx";
import { Painel } from "./Painel.jsx";
import { Detalhe } from "./Detalhe.jsx";
import { FormMeta } from "./FormMeta.jsx";
import { Revisao, Ajustes } from "./Outras.jsx";

const ABAS = [["metas", "Metas", Target], ["analytics", "Analytics", ChartColumn], ["revisao", "Revisão", NotebookPen], ["ajustes", "Ajustes", Settings]];

/** Janelinha da canetinha: troca só o nome; a logo JA é fixa. */
function TrocarNome({ nome, aoSalvar, aoFechar }) {
  const [v, setV] = useState(nome);
  return (
    <Janela pequena titulo="Seu nome" aoFechar={aoFechar} rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao tipo="pri" type="submit" form="form-nome">Salvar nome</Botao></>}>
      <form id="form-nome" onSubmit={(e) => { e.preventDefault(); aoSalvar(v.trim()); }}>
        <Campo rotulo="Como quer aparecer no app?"><input ref={(el) => { if (el && !el.dataset.foco) { el.dataset.foco = 1; setTimeout(() => el.focus()); } }} className={campo} maxLength={40} autoComplete="name" placeholder="Digite seu nome" value={v} onChange={(e) => setV(e.target.value)} /></Campo>
      </form>
    </Janela>
  );
}

/** Resumo em Markdown para copiar, compartilhar ou salvar. */
function Relatorio({ texto, toast, aoFechar }) {
  const salvar = async () => { try { if (await baixar(`ja-metas-2027-relatorio-${hojeISO()}.md`, texto, "text/markdown")) toast("Relatório salvo"); } catch { toast("Não foi possível salvar o relatório. Tente outra pasta."); } };
  return (
    <Janela titulo="Relatório" aoFechar={aoFechar} rodape={<><Botao Icone={Download} onClick={salvar}>Salvar .md</Botao>
      {podeCompartilhar() && <Botao Icone={Share2} onClick={() => compartilhar(texto)}>Enviar</Botao>}
      <Botao tipo="pri" Icone={Copy} onClick={async () => toast((await copiar(texto)) ? "Relatório copiado" : "Não foi possível copiar. Selecione o texto e copie manualmente.")}>Copiar</Botao></>}>
      <pre className="select-text whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">{texto}</pre>
    </Janela>
  );
}

function App({ inicial }) {
  const [estado, setEstado] = useState(inicial);
  const [relat, setRelat] = useState(null), [instalar, setInstalar] = useState(null), [trocaNome, setTrocaNome] = useState(false);
  const [aba, setAba] = useState("metas"), [visao, setVisao] = useState("cards"), [filtro, setFiltro] = useState(FILTRO_VAZIO);
  const [detalhe, setDetalhe] = useState(null), [form, setForm] = useState(null), [conf, setConf] = useState(null);
  const [aviso, setAviso] = useState(null), [rascunho, setRascunho] = useState(null);
  const relogio = useRef(0);

  const toast = useCallback((texto, desfazer, festa) => {
    clearTimeout(relogio.current); setAviso({ texto, desfazer, festa, k: novoId() });
    relogio.current = setTimeout(() => setAviso(null), desfazer ? 7000 : 3500);
  }, []);
  const atualizar = setEstado;

  // Grava a cada mudança
  const conferir = useCallback((p) => p.catch(() => toast("Não foi possível salvar. Exporte um backup agora.")), [toast]);
  useEffect(() => { conferir(StorageService.saveGoals({ metas: estado.metas, categorias: estado.categorias })); }, [estado.metas, estado.categorias, conferir]);
  useEffect(() => { conferir(StorageService.saveReviews(estado.revisoes)); }, [estado.revisoes, conferir]);
  useEffect(() => { conferir(StorageService.saveSettings({ tema: estado.tema, nome: estado.nome, semBiblia: estado.semBiblia })); }, [estado.tema, estado.nome, estado.semBiblia, conferir]);
  useEffect(() => prepararPWA((fn) => setInstalar(() => fn)), []);
  useEffect(() => {
    document.documentElement.dataset.tema = estado.tema;
    window.AppNativo?.tema(estado.tema === "escuro");
  }, [estado.tema]);
  useEffect(() => { document.getElementById("rolagem")?.scrollTo({ top: 0 }); }, [aba]);

  const catDe = (m) => estado.categorias.find((c) => c.id === m.categoria) || estado.categorias[0];
  const aberta = estado.metas.find((m) => m.id === detalhe);

  /** Altera uma meta, avisa e comemora quando ela chega a 100%. */
  function mudar(id, fn, texto, comDesfazer) {
    const antes = estado.metas.find((m) => m.id === id); if (!antes) return;
    let depois = fn(antes);
    const mexeu = (m) => JSON.stringify([m.atual, m.feita, m.marcos.map((x) => x.feito)]);
    if (mexeu(depois) !== mexeu(antes)) depois = { ...depois, avanco: hojeISO() };
    const concluiu = progresso(antes) < 100 && progresso(depois) >= 100;
    atualizar((s) => ({ ...s, metas: s.metas.map((m) => (m.id === id ? depois : m)) }));
    const volta = () => atualizar((s) => ({ ...s, metas: s.metas.map((m) => (m.id === id ? antes : m)) }));
    if (concluiu) toast("Meta concluída!", volta, true); else if (texto) toast(texto, comDesfazer ? volta : undefined);
  }
  function salvarMeta(m, cat) {
    const existe = estado.metas.some((x) => x.id === m.id);
    atualizar((s) => ({ ...s, categorias: cat ? [...s.categorias, cat] : s.categorias, metas: existe ? s.metas.map((x) => (x.id === m.id ? m : x)) : [...s.metas, m] }));
    setForm(null);
    if (!existe) { setAba("metas"); setFiltro(FILTRO_VAZIO); }
    toast(existe ? "Meta atualizada" : "Meta criada");
  }
  function duplicar(m) {
    const c = { ...m, id: novoId(), titulo: `${m.titulo.slice(0, 112)} (cópia)`, criada: Date.now(), feita: false, atual: 0, exemplo: false, notas: [], avanco: "", registros: [], ...(m.biblia ? { biblia: {} } : {}), marcos: m.marcos.map((x) => ({ ...x, id: novoId(), feito: false })) };
    atualizar((s) => ({ ...s, metas: [...s.metas, c] })); setDetalhe(c.id); toast("Cópia criada, com o progresso zerado");
  }
  function excluir(m) {
    setDetalhe(null); atualizar((s) => ({ ...s, metas: s.metas.filter((x) => x.id !== m.id) }));
    toast("Meta excluída", () => atualizar((s) => ({ ...s, metas: [...s.metas, m] })));
  }
  function mover(m, t) {
    const prazo = m.prazo && trimestreDe(m.prazo) !== t ? fimDoTrimestre(t) : m.prazo;
    mudar(m.id, (a) => ({ ...a, trimestre: t, prazo }), `Movida para o Q${t}${prazo ? `, com prazo em ${dataBR(prazo)}` : ""}`, true);
  }
  function limparExemplos() {
    const ex = estado.metas.filter((m) => m.exemplo);
    atualizar((s) => ({ ...s, metas: s.metas.filter((m) => !m.exemplo) }));
    toast("Exemplos removidos", () => atualizar((s) => ({ ...s, metas: [...s.metas, ...ex] })));
  }
  function criarBiblia() {
    const fe = estado.categorias.find((c) => c.id === "fe" || c.nome.toLowerCase() === "fé"), cat = fe || { id: "fe", nome: "Fé", cor: "azul" }, m = metaBiblia(cat.id);
    atualizar((s) => ({ ...s, categorias: fe ? s.categorias : [...s.categorias, cat], metas: [...s.metas, m] }));
    setFiltro(FILTRO_VAZIO); setAba("metas"); setDetalhe(m.id); toast("Meta criada");
  }
  function dispensarBiblia() {
    atualizar((s) => ({ ...s, semBiblia: true })); toast("Você pode começar depois, em Ajustes", () => atualizar((s) => ({ ...s, semBiblia: false })));
  }
  const apagarTudo = () => setConf({ titulo: "Apagar tudo?", texto: "Todas as metas e revisões deste aparelho serão apagadas. Só um backup exportado traz de volta.", acoes: [["Apagar tudo", () => { atualizar((s) => ({ ...s, metas: [], revisoes: [] })); setRascunho(null); toast("Tudo apagado"); }, "perigo"]] });
  const importar = (d) => {
    const n = d.metas.length === 1 ? "1 meta" : `${d.metas.length} metas`, antes = estado;
    const fim = (novo) => () => { atualizar(novo); setFiltro(FILTRO_VAZIO); setAba("metas"); toast(`Backup importado: ${n}`, () => atualizar(antes)); };
    setConf({ titulo: "Importar backup", texto: `O arquivo tem ${n} e ${d.revisoes.length === 1 ? "1 revisão" : `${d.revisoes.length} revisões`}. Juntar mantém o que já está aqui. Substituir troca tudo pelo conteúdo do arquivo.`, acoes: [["Substituir tudo", fim(d), "perigo"], ["Juntar", fim(juntar(estado, d)), "pri"]] });
  };
  const descartar = (fechar) => (mudou) => (mudou ? setConf({ titulo: "Descartar o que você escreveu?", texto: "O texto ainda não foi salvo.", acoes: [["Descartar", fechar, "perigo"]] }) : fechar());
  const fecharForm = descartar(() => setForm(null)), fecharDetalhe = descartar(() => setDetalhe(null));

  // Tecla Esc e botão Voltar do Android: fecham a janela de cima ou voltam para Metas.
  const voltar = () => {
    if (conf) { setConf(null); return true; }
    if (form || aberta || relat || trocaNome) { const j = [...document.querySelectorAll('[role="dialog"]')].pop(); j?.querySelector('header [aria-label="Fechar"]').click(); return true; }
    if (aba !== "metas") { setAba("metas"); return true; }
    return false;
  };
  useEffect(() => {
    window.__voltar = voltar;
    const esc = (e) => e.key === "Escape" && (conf || form || aberta || relat || trocaNome) && voltar();
    const atalho = (e) => {
      const k = e.key.toLowerCase(), digitando = e.target.closest?.("input, textarea, select");
      const buscar = (k === "k" && (e.ctrlKey || e.metaKey)) || (k === "/" && !digitando);
      if (conf || form || aberta || relat || trocaNome || (!buscar && (k !== "n" || digitando || e.ctrlKey || e.metaKey || e.altKey))) return;
      e.preventDefault();
      if (!buscar) return nova();
      setAba("metas"); setTimeout(() => document.getElementById("busca")?.focus());
    };
    addEventListener("keydown", atalho);
    addEventListener("keydown", esc); return () => { removeEventListener("keydown", esc); removeEventListener("keydown", atalho); };
  });

  const nova = (t) => setForm({ meta: t ? { ...metaVazia(), categoria: estado.categorias[0].id, trimestre: t } : null });
  const mudarNome = () => setTrocaNome(true);
  const abrirRelatorio = () => setRelat(relatorio(estado));
  const escuro = estado.tema === "escuro";
  const Aba = ({ item: [id, nome, Icone], lado }) => (
    <button type="button" aria-current={aba === id ? "page" : undefined} onClick={() => setAba(id)}
      className={cx("flex items-center rounded-xl font-semibold transition", lado ? "min-h-11 w-full gap-3 px-3 text-sm" : "min-h-14 flex-1 flex-col justify-center gap-0.5 text-xs", aba === id ? cx("text-ink", lado && "bg-raised") : "text-muted hover:text-ink")}>
      <Icone size={lado ? 20 : 22} aria-hidden className={aba === id ? "text-accent" : ""} />{nome}</button>
  );

  return (
    <>
      <div inert={!!(aberta || form || conf || relat || trocaNome)} className="flex h-full flex-col md:flex-row">
        <aside className="hidden w-56 shrink-0 flex-col gap-1 border-r border-line p-4 md:flex">
          <Marca titulo={`Metas ${ANO}`} nome={estado.nome} aoTocar={mudarNome} className="mb-5" />
          {ABAS.map((a) => <Aba key={a[0]} item={a} lado />)}
          <Botao tipo="pri" Icone={Plus} onClick={() => nova()} className="mt-4">Nova meta</Botao>
          <p className="mt-3 px-3 text-xs leading-relaxed text-muted">Atalhos: N cria uma meta, / ou Ctrl+K busca.</p>
          {instalar && <Botao tipo="leve" Icone={MonitorSmartphone} onClick={instalar} className="mt-auto">Instalar app</Botao>}
        </aside>
        <main id="rolagem" className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl p-4 pb-10 sm:p-6">
            <header className="mb-4 flex items-center justify-between gap-2">{aba === "metas" && <Marca titulo={`Metas ${ANO}`} nome={estado.nome} aoTocar={mudarNome} className="md:hidden" />}<h1 className={cx("text-2xl font-extrabold", aba === "metas" && "max-md:sr-only")}>{aba === "metas" ? "Visão geral" : ABAS.find((a) => a[0] === aba)[1]}</h1>
              <div className="flex">{instalar && <BotaoIcone Icone={MonitorSmartphone} rotulo="Instalar app" onClick={instalar} className="md:hidden" />}
              <BotaoIcone Icone={FileText} rotulo="Exportar relatório" onClick={abrirRelatorio} />
              <BotaoIcone Icone={escuro ? Sun : Moon} rotulo={escuro ? "Usar tema claro" : "Usar tema escuro"} onClick={() => atualizar((s) => ({ ...s, tema: escuro ? "claro" : "escuro" }))} /></div></header>
            {aba === "metas" && <Painel {...{ estado, catDe, filtro, setFiltro, visao, setVisao, mudar, mover, nova, limparExemplos, criarBiblia, dispensarBiblia }} abrir={setDetalhe} />}
            {aba === "analytics" && <Analytics estado={estado} />}
            {aba === "revisao" && <Revisao {...{ estado, atualizar, toast, rascunho, setRascunho }} />}
            {aba === "ajustes" && <Ajustes {...{ estado, atualizar, toast, limparExemplos, apagarTudo, abrirRelatorio, instalar, criarBiblia }} confirmar={setConf} aoImportar={importar} />}
          </div>
        </main>
        <nav aria-label="Principal" className="flex items-center border-t border-line bg-surface px-2 pb-[env(safe-area-inset-bottom)] md:hidden">
          {ABAS.slice(0, 2).map((a) => <Aba key={a[0]} item={a} />)}
          <div className="flex flex-1 justify-center"><button type="button" aria-label="Nova meta" onClick={() => nova()} className="grid size-12 place-items-center rounded-2xl bg-accent text-on-accent transition active:scale-95"><Plus size={26} aria-hidden /></button></div>
          {ABAS.slice(2).map((a) => <Aba key={a[0]} item={a} />)}
        </nav>
      </div>

      {aberta && <Detalhe key={aberta.id} meta={aberta} cat={catDe(aberta)} mudar={mudar} inerte={!!(form || conf)} aoFechar={fecharDetalhe} aoEditar={() => setForm({ meta: aberta })} aoDuplicar={() => duplicar(aberta)} aoExcluir={() => excluir(aberta)} />}
      {form && <FormMeta meta={form.meta} categorias={estado.categorias} aoSalvar={salvarMeta} aoFechar={fecharForm} inerte={!!conf} />}
      {trocaNome && <TrocarNome nome={estado.nome} aoFechar={() => setTrocaNome(false)} aoSalvar={(nome) => { atualizar((s) => ({ ...s, nome })); setTrocaNome(false); toast("Nome salvo"); }} />}
      {relat && <Relatorio texto={relat} toast={toast} aoFechar={() => setRelat(null)} />}
      {conf && <Janela pequena titulo={conf.titulo} aoFechar={() => setConf(null)} rodape={<><Botao onClick={() => setConf(null)}>Cancelar</Botao>{conf.acoes.map(([t, fn, tipo]) => <Botao key={t} tipo={tipo} onClick={() => { setConf(null); fn(); }}>{t}</Botao>)}</>}><p>{conf.texto}</p></Janela>}

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 md:bottom-6">
        {aviso && <div key={aviso.k} className="entra pointer-events-auto flex min-h-12 max-w-md items-center gap-3 rounded-xl bg-ink py-1 pl-4 pr-2 text-sm font-semibold text-bg shadow-lg">
          {aviso.festa && <CircleCheck size={22} aria-hidden className="pulo shrink-0" />}<span className="py-2 pr-2">{aviso.texto}</span>
          {aviso.desfazer && <button type="button" className="min-h-10 rounded-lg px-3 underline underline-offset-4" onClick={() => { aviso.desfazer(); setAviso(null); }}>Desfazer</button>}</div>}
      </div>
    </>
  );
}
const raiz = createRoot(document.getElementById("app"));
StorageService.loadAll().then((inicial) => raiz.render(<App inicial={inicial} />), () => raiz.render(<p className="p-6">Não foi possível carregar suas metas. Confira a conexão e abra o app de novo.</p>));
