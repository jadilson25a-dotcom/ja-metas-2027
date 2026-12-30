// Criar e editar meta, com validação.
import React, { useState } from "react";
import { Plus, Trash2, ListChecks, Hash } from "lucide-react";
import { ANO, CORES, FREQUENCIAS, PRIORIDADES, TRIMESTRES, lerNumero, metaVazia, novoId, num, trimestreDe } from "./dados.js";
import { Botao, BotaoIcone, Campo, Janela, Segmentos, campo } from "./ui.jsx";

export function FormMeta({ meta, categorias, aoSalvar, aoFechar, inerte }) {
  const [f, setF] = useState(() => {
    const m = meta || { ...metaVazia(), categoria: categorias[0].id };
    return { ...m, atualTxt: m.tipo === "numerica" ? num(m.atual) : "0", alvoTxt: m.alvo ? num(m.alvo) : "" };
  });
  const [inicial] = useState(() => JSON.stringify(f));
  const [marco, setMarco] = useState("");
  const [novaCat, setNovaCat] = useState(null);
  const [erros, setErros] = useState({});
  const por = (o) => setF((a) => ({ ...a, ...o }));

  const comMarco = () => (marco.trim() ? [...f.marcos, { id: novoId(), texto: marco.trim().slice(0, 200), feito: false }] : f.marcos);
  const addMarco = () => { por({ marcos: comMarco() }); setMarco(""); };
  const fechar = () => aoFechar(JSON.stringify(f) !== inicial || !!marco.trim() || !!novaCat?.nome);

  function enviar(e) {
    e.preventDefault();
    const er = {}, atual = lerNumero(f.atualTxt || "0"), alvo = lerNumero(f.alvoTxt);
    if (!f.titulo.trim()) er.titulo = "Dê um título para a meta.";
    if (f.prazo && !f.prazo.startsWith(String(ANO))) er.prazo = `O prazo precisa ser em ${ANO}.`;
    if (novaCat && !novaCat.nome.trim()) er.cat = "Dê um nome para a categoria.";
    if (f.tipo === "numerica") {
      if (Number.isNaN(atual)) er.atual = "Digite um número."; else if (atual < 0) er.atual = "Não pode ser negativo.";
      if (Number.isNaN(alvo)) er.alvo = "Digite um número."; else if (alvo <= 0) er.alvo = "Precisa ser maior que zero.";
    }
    setErros(er);
    if (Object.keys(er).length) return;
    const { atualTxt, alvoTxt, ...m } = f;
    const cat = novaCat ? { id: novoId(), nome: novaCat.nome.trim(), cor: novaCat.cor } : null;
    aoSalvar({
      ...m, titulo: f.titulo.trim(), porque: f.porque.trim(), unidade: f.unidade.trim(), marcos: comMarco(), categoria: cat ? cat.id : f.categoria,
      ...(f.tipo === "numerica" ? { atual, alvo } : {}),
      id: m.id || novoId(), criada: m.criada || Date.now(), exemplo: false,
    }, cat);
  }

  return (
    <Janela titulo={meta ? "Editar meta" : "Nova meta"} aoFechar={fechar} inerte={inerte}
      rodape={<><Botao onClick={fechar}>Cancelar</Botao><Botao tipo="pri" type="submit" form="form-meta">Salvar meta</Botao></>}>
      <form id="form-meta" noValidate onSubmit={enviar} className="space-y-5">
        <Campo rotulo="Título" erro={erros.titulo}><input className={campo} value={f.titulo} maxLength={120} onChange={(e) => por({ titulo: e.target.value })} /></Campo>
        <Campo rotulo="Por que essa meta importa"><textarea className={campo} rows={2} maxLength={2000} value={f.porque} onChange={(e) => por({ porque: e.target.value })} /></Campo>

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo rotulo="Categoria">
            <select className={campo} value={novaCat ? "__nova" : f.categoria} onChange={(e) => (e.target.value === "__nova" ? setNovaCat({ nome: "", cor: "ambar" }) : (setNovaCat(null), por({ categoria: e.target.value })))}>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              <option value="__nova">Criar categoria…</option>
            </select>
          </Campo>
          <div><span className="mb-1.5 block text-sm font-semibold">Prioridade</span>
            <Segmentos rotulo="Prioridade" valor={f.prioridade} aoMudar={(v) => por({ prioridade: v })} opcoes={Object.entries(PRIORIDADES)} /></div>
          {novaCat && <>
            <Campo rotulo="Nome da categoria" erro={erros.cat}><input className={campo} value={novaCat.nome} maxLength={30} onChange={(e) => setNovaCat({ ...novaCat, nome: e.target.value })} /></Campo>
            <Campo rotulo="Cor"><select className={campo} value={novaCat.cor} onChange={(e) => setNovaCat({ ...novaCat, cor: e.target.value })}>{Object.entries(CORES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
          </>}
          <Campo rotulo="Trimestre">
            <select className={campo} value={f.trimestre} onChange={(e) => { const t = Number(e.target.value); por({ trimestre: t, prazo: f.prazo && t && trimestreDe(f.prazo) === t ? f.prazo : "" }); }}>
              <option value={0}>Ainda não decidi</option>
              {Object.entries(TRIMESTRES).map(([k, v]) => <option key={k} value={k}>Q{k} ({v})</option>)}
            </select>
          </Campo>
          <Campo rotulo="Prazo final (opcional)" erro={erros.prazo}>
            <input type="date" className={campo} min={`${ANO}-01-01`} max={`${ANO}-12-31`} value={f.prazo}
              onChange={(e) => por({ prazo: e.target.value, ...(e.target.value ? { trimestre: trimestreDe(e.target.value) } : {}) })} />
          </Campo>
        </div>

        {!f.biblia && <>
        <div><span className="mb-1.5 block text-sm font-semibold">Como acompanhar</span>
          <Segmentos rotulo="Como acompanhar" valor={f.tipo} aoMudar={(v) => por({ tipo: v })} opcoes={[["checklist", "Marcos", ListChecks], ["numerica", "Número", Hash]]} /></div>

        <div className="rounded-xl border border-line p-4">
          <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 size-5 accent-[var(--accent)]" checked={f.habito} onChange={(e) => por({ habito: e.target.checked })} />
            <span><b className="block text-sm">É um hábito</b><span className="text-sm text-muted">Mostra o botão "+1 hoje" no card e conta a sequência.</span></span></label>
          {f.habito && <Segmentos rotulo="Frequência do hábito" className="mt-3" valor={f.frequencia} aoMudar={(v) => por({ frequencia: v })} opcoes={Object.entries(FREQUENCIAS)} />}
        </div>

        {f.tipo === "checklist" ? (
          <div>
            <span className="mb-1.5 block text-sm font-semibold">Marcos</span>
            <ul className="space-y-2">
              {f.marcos.map((x) => (
                <li key={x.id} className="flex gap-1">
                  <input aria-label="Texto do marco" className={campo} maxLength={200} value={x.texto} onChange={(e) => por({ marcos: f.marcos.map((y) => (y.id === x.id ? { ...y, texto: e.target.value } : y)) })} />
                  <BotaoIcone Icone={Trash2} rotulo={`Remover marco ${x.texto}`} onClick={() => por({ marcos: f.marcos.filter((y) => y.id !== x.id) })} />
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <input aria-label="Novo marco" placeholder="Ex.: Atualizar o currículo" className={campo} maxLength={200} value={marco} onChange={(e) => setMarco(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMarco(); } }} />
              <Botao Icone={Plus} onClick={addMarco} disabled={!marco.trim()}>Incluir</Botao>
            </div>
            <p className="mt-2 text-xs text-muted">Sem marcos, a meta é concluída com um único botão.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Campo rotulo="Valor atual" erro={erros.atual}><input className={campo} inputMode="decimal" value={f.atualTxt} onChange={(e) => por({ atualTxt: e.target.value })} /></Campo>
            <Campo rotulo="Valor alvo" erro={erros.alvo}><input className={campo} inputMode="decimal" placeholder="Ex.: 20.000" value={f.alvoTxt} onChange={(e) => por({ alvoTxt: e.target.value })} /></Campo>
            <Campo rotulo="Unidade" className="col-span-2 sm:col-span-1"><input className={campo} list="unidades" placeholder="R$, km, livros" maxLength={15} value={f.unidade} onChange={(e) => por({ unidade: e.target.value })} />
              <datalist id="unidades">{["R$", "km", "livros", "horas", "aulas", "kg"].map((u) => <option key={u} value={u} />)}</datalist></Campo>
          </div>
        )}
        </>}
      </form>
    </Janela>
  );
}
