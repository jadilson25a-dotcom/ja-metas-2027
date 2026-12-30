// Telas de Revisão e Ajustes.
import React, { useRef, useState } from "react";
import { Download, Upload, Trash2, Pencil, Moon, Sun, Plus, FileText, MonitorSmartphone } from "lucide-react";
import { ANO, AUTOR, VERSAO_APP, CORES, MESES, TRIMESTRES, dataBR, hojeISO, normalizar, novoId, resumo } from "./dados.js";
import { baixar } from "./plataforma.js";
import { Botao, BotaoIcone, Campo, Segmentos, Selo, campo, cx } from "./ui.jsx";

const caixa = "rounded-2xl border border-line bg-surface p-4 sm:p-5";
const PERGUNTAS = [["funcionou", "O que funcionou?"], ["travou", "O que travou?"], ["ajuste", "Qual o próximo ajuste?"]];
const mesAtual = () => (hojeISO().startsWith(String(ANO)) ? Number(hojeISO().slice(5, 7)) : 1);
const nova = () => ({ id: "", tipo: "mensal", periodo: mesAtual(), funcionou: "", travou: "", ajuste: "" });
const nomePeriodo = (r) => (r.tipo === "mensal" ? `${MESES[r.periodo - 1]} de ${ANO}` : `Q${r.periodo} de ${ANO}`);

export function Revisao({ estado, atualizar, toast, rascunho, setRascunho }) {
  const r = rascunho || nova(), [erro, setErro] = useState("");
  const por = (o) => setRascunho({ ...r, ...o });
  function salvar(e) {
    e.preventDefault();
    if (!PERGUNTAS.some(([k]) => r[k].trim())) return setErro("Responda pelo menos uma pergunta.");
    const antiga = estado.revisoes.find((x) => x.id === r.id);
    const final = { ...r, id: r.id || novoId(), data: antiga?.data || hojeISO(), geral: antiga ? antiga.geral : resumo(estado.metas).geral };
    atualizar((s) => ({ ...s, revisoes: antiga ? s.revisoes.map((x) => (x.id === final.id ? final : x)) : [final, ...s.revisoes] }));
    setErro(""); setRascunho(null); toast("Revisão salva");
  }
  function excluir(x) {
    const antes = estado.revisoes;
    atualizar((s) => ({ ...s, revisoes: s.revisoes.filter((y) => y.id !== x.id) }));
    if (r.id === x.id) setRascunho(null);
    toast("Revisão excluída", () => atualizar((s) => ({ ...s, revisoes: antes })));
  }
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <form onSubmit={salvar} className={cx(caixa, "space-y-4")}>
        <h2 className="text-xl font-bold">{r.id ? "Editar revisão" : "Nova revisão"}</h2>
        <Segmentos rotulo="Tipo de revisão" valor={r.tipo} aoMudar={(tipo) => por({ tipo, periodo: tipo === "mensal" ? mesAtual() : Math.ceil(mesAtual() / 3) })} opcoes={[["mensal", "Mensal"], ["trimestral", "Trimestral"]]} />
        <Campo rotulo="Período"><select className={campo} value={r.periodo} onChange={(e) => por({ periodo: Number(e.target.value) })}>{r.tipo === "mensal" ? MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>) : Object.entries(TRIMESTRES).map(([k, v]) => <option key={k} value={k}>Q{k} ({v})</option>)}</select></Campo>
        {PERGUNTAS.map(([k, t]) => <Campo key={k} rotulo={t}><textarea rows={3} maxLength={2000} className={campo} value={r[k]} onChange={(e) => por({ [k]: e.target.value })} /></Campo>)}
        {erro && <p role="alert" className="text-sm text-danger">{erro}</p>}
        <div className="flex gap-2"><Botao tipo="pri" type="submit" className="flex-1">Salvar revisão</Botao>{r.id && <Botao onClick={() => setRascunho(null)}>Cancelar</Botao>}</div>
      </form>
      <section><h2 className="mb-3 text-xl font-bold">Revisões salvas</h2>
        {!estado.revisoes.length && <p className="text-muted">As revisões salvas aparecem aqui, com a data e o progresso geral do dia.</p>}
        <ul className="space-y-3">{estado.revisoes.map((x) => (
          <li key={x.id} className={caixa}>
            <div className="flex items-start"><div className="flex-1"><h3 className="font-bold">{nomePeriodo(x)}</h3><p className="text-sm text-muted">Salva em {dataBR(x.data)}, com {x.geral}% de progresso geral</p></div>
              <BotaoIcone Icone={Pencil} rotulo="Editar revisão" onClick={() => { setRascunho({ ...x }); document.getElementById("rolagem")?.scrollTo({ top: 0 }); }} /><BotaoIcone Icone={Trash2} rotulo="Excluir revisão" onClick={() => excluir(x)} /></div>
            <dl className="mt-3 space-y-3 text-sm">{PERGUNTAS.filter(([k]) => x[k]).map(([k, t]) => <div key={k}><dt className="text-muted">{t}</dt><dd className="whitespace-pre-line break-words">{x[k]}</dd></div>)}</dl>
          </li>))}</ul>
      </section>
    </div>
  );
}

export function Ajustes({ estado, atualizar, toast, confirmar, aoImportar, limparExemplos, apagarTudo, abrirRelatorio, instalar, criarBiblia }) {
  const arq = useRef(null), [nova, setNova] = useState("");
  async function salvarBackup() {
    try { if (await baixar(`ja-metas-2027-backup-${hojeISO()}.json`, JSON.stringify({ app: "metas2027", ...estado, salvoEm: Date.now() }, null, 2), "application/json")) toast("Backup exportado"); }
    catch { toast("Não foi possível salvar o backup. Tente outra pasta."); }
  }
  async function lerArquivo(e) {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    let dados = null;
    try { dados = normalizar(JSON.parse(await f.text())); } catch { /* arquivo inválido */ }
    if (!dados) return toast("Esse arquivo não é um backup do JA Metas 2027. Nada foi alterado.");
    aoImportar(dados);
  }
  const mudaCat = (id, o) => atualizar((s) => ({ ...s, categorias: s.categorias.map((c) => (c.id === id ? { ...c, ...o } : c)) }));
  function criarCat(e) {
    e.preventDefault(); const nome = nova.trim(); if (!nome) return;
    if (estado.categorias.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) return toast("Já existe uma categoria com esse nome.");
    atualizar((s) => ({ ...s, categorias: [...s.categorias, { id: novoId(), nome, cor: "cinza" }] })); setNova(""); toast("Categoria criada");
  }
  function excluirCat(c) {
    const destino = estado.categorias.find((x) => x.id !== c.id), n = estado.metas.filter((m) => m.categoria === c.id).length;
    const fazer = () => { atualizar((s) => ({ ...s, categorias: s.categorias.filter((x) => x.id !== c.id), metas: s.metas.map((m) => (m.categoria === c.id ? { ...m, categoria: destino.id } : m)) })); toast("Categoria excluída"); };
    if (!n) return fazer();
    confirmar({ titulo: `Excluir ${c.nome}?`, texto: `${n === 1 ? "1 meta passa" : `${n} metas passam`} para ${destino.nome}.`, acoes: [["Excluir categoria", fazer, "perigo"]] });
  }
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <div className="min-w-0 space-y-5">
        <section className={caixa}><Campo rotulo="Seu nome" dica="Aparece no topo do app e no relatório."><input id="nome" className={campo} maxLength={40} autoComplete="name" placeholder="Digite seu nome" value={estado.nome} onChange={(e) => atualizar((s) => ({ ...s, nome: e.target.value }))} /></Campo></section>
        <section className={caixa}><h2 className="mb-3 text-xl font-bold">Aparência</h2>
          <Segmentos rotulo="Tema" valor={estado.tema} aoMudar={(tema) => atualizar((s) => ({ ...s, tema }))} opcoes={[["escuro", "Escuro", Moon], ["claro", "Claro", Sun]]} /></section>
        {!estado.metas.some((m) => m.biblia) && <section className={caixa}><h2 className="text-xl font-bold">Leitura da Bíblia</h2><p className="mb-4 mt-1 text-sm text-muted">Do Gênesis ao Apocalipse em 365 dias, marcando cada versículo.</p><Botao onClick={criarBiblia}>Começar</Botao></section>}
        <section className={caixa}><h2 className="text-xl font-bold">Backup</h2><p className="mb-4 mt-1 text-sm text-muted">Os dados ficam só neste aparelho. Exporte de vez em quando e guarde o arquivo no Drive ou no e-mail.</p>
          <div className="grid gap-2 sm:grid-cols-2"><Botao tipo="pri" Icone={Download} onClick={salvarBackup}>Exportar backup</Botao><Botao Icone={Upload} onClick={() => arq.current.click()}>Importar backup</Botao></div>
          <input ref={arq} type="file" accept=".json,application/json" onChange={lerArquivo} className="hidden" aria-label="Arquivo de backup" /></section>
        <section className={caixa}><h2 className="text-xl font-bold">Relatório</h2><p className="mb-4 mt-1 text-sm text-muted">Um resumo em Markdown, pronto para copiar na revisão do mês.</p>
          <Botao Icone={FileText} onClick={abrirRelatorio} className="w-full">Exportar relatório</Botao></section>
        {instalar && <section className={caixa}><h2 className="mb-3 text-xl font-bold">Aplicativo</h2><Botao Icone={MonitorSmartphone} onClick={instalar} className="w-full">Instalar app</Botao></section>}
        <section className={caixa}><h2 className="mb-3 text-xl font-bold">Dados</h2>
          <div className="grid gap-2"><Botao disabled={!estado.metas.some((m) => m.exemplo)} onClick={limparExemplos}>Limpar exemplos</Botao><Botao tipo="perigo" Icone={Trash2} onClick={apagarTudo}>Apagar todas as metas e revisões</Botao></div></section>
        <section className={cx(caixa, "flex items-center gap-4")}><Selo className="size-14" /><div><h2 className="font-bold">Criado por {AUTOR}</h2><p className="text-sm text-muted">JA Metas {ANO}, versão {VERSAO_APP}</p></div></section>
      </div>
      <section className={cx(caixa, "min-w-0")}><h2 className="mb-3 text-xl font-bold">Categorias</h2>
        <ul className="space-y-2">{estado.categorias.map((c) => (
          <li key={c.id} className={`cat-${c.cor} flex items-center gap-2 max-sm:flex-wrap max-sm:pb-2`}><i aria-hidden className="size-3 shrink-0 rounded-full bg-[var(--c)]" />
            <input aria-label={`Nome da categoria ${c.nome}`} className={cx(campo, "flex-1 max-sm:basis-[80%]")} maxLength={30} defaultValue={c.nome} onBlur={(e) => { const n = e.target.value.trim(); if (n) mudaCat(c.id, { nome: n }); else e.target.value = c.nome; }} />
            <select aria-label={`Cor de ${c.nome}`} className={cx(campo, "flex-1 max-sm:ml-5 sm:!w-28 sm:flex-none")} value={c.cor} onChange={(e) => mudaCat(c.id, { cor: e.target.value })}>{Object.entries(CORES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <BotaoIcone Icone={Trash2} rotulo={`Excluir categoria ${c.nome}`} disabled={estado.categorias.length < 2} onClick={() => excluirCat(c)} /></li>))}</ul>
        <form onSubmit={criarCat} className="mt-4 flex gap-2"><input aria-label="Nova categoria" placeholder="Nova categoria" maxLength={30} className={campo} value={nova} onChange={(e) => setNova(e.target.value)} /><Botao type="submit" Icone={Plus} disabled={!nova.trim()}>Criar</Botao></form>
      </section>
    </div>
  );
}
