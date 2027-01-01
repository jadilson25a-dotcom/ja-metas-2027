// Regras de negócio e modelo de dados. Nada aqui depende da tela.
import { TOTAL_VERSOS, limparLeitura, totalLido } from "./biblia.js";
export const ANO = 2027;
export const VERSAO = 2;
export const AUTOR = "Jadilson Alves";
export const VERSAO_APP = "2.8";
/** Lema do ano da Igreja Cristã Maranata, mostrado acima das metas. */
export const LEMA = { texto: "Portanto, meus amados irmãos, sede firmes e constantes, sempre abundantes na obra do Senhor, sabendo que o vosso trabalho não é vão no Senhor.", ref: "1 Coríntios 15:58" };
export const PRIORIDADES = { alta: "Alta", media: "Média", baixa: "Baixa" };
export const STATUS = { nova: "Não iniciada", andamento: "Em andamento", concluida: "Concluída", atrasada: "Atrasada" };
export const TRIMESTRES = { 1: "Jan a mar", 2: "Abr a jun", 3: "Jul a set", 4: "Out a dez" };
export const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const CORES = { indigo: "Índigo", azul: "Azul", esmeralda: "Esmeralda", verde: "Verde", ambar: "Âmbar", laranja: "Laranja", rosa: "Rosa", cinza: "Cinza" };

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- datas ---------- */
const doisDig = (n) => String(n).padStart(2, "0");
export function hojeISO(d = new Date()) {
  return `${d.getFullYear()}-${doisDig(d.getMonth() + 1)}-${doisDig(d.getDate())}`;
}
const emDias = (iso) => { const [a, m, d] = iso.split("-").map(Number); return Date.UTC(a, m - 1, d) / 864e5; };
export const dataBR = (iso) => iso.split("-").reverse().join("/");
export const trimestreDe = (iso) => Math.ceil(Number(iso.slice(5, 7)) / 3);
export const fimDoTrimestre = (t) => `${ANO}-${["03-31", "06-30", "09-30", "12-31"][t - 1]}`;
/** Posição (0 a 100) de uma data dentro do ano. */
export const posNoAno = (iso) => Math.max(0, Math.min(100, ((emDias(iso) - emDias(`${ANO}-01-01`)) / 365) * 100));
export function situacaoDoAno(hoje = hojeISO()) {
  const h = emDias(hoje), ini = emDias(`${ANO}-01-01`), fim = emDias(`${ANO}-12-31`);
  if (h < ini) return { faltaComecar: ini - h, restantes: 365, pct: 0 };
  if (h > fim) return { faltaComecar: 0, restantes: 0, pct: 100 };
  return { faltaComecar: 0, restantes: fim - h + 1, pct: Math.floor(((h - ini) / 365) * 100) };
}

/* ---------- números ---------- */
/** Lê número digitado no padrão brasileiro ("5.000,50"). Devolve NaN se inválido. */
export function lerNumero(txt) {
  let s = String(txt ?? "").replace(/R\$|\s/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}
export const num = (n) => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export const comUnidade = (n, un) => (un === "R$" ? `R$ ${Number.isInteger(n) ? num(n) : Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : un ? `${num(n)} ${un}` : num(n));
const arred = (n) => Math.round(n * 100) / 100;
export const soma = (a, b) => arred(a + b);

/* ---------- cálculo de progresso ---------- */
export function progresso(m) {
  if (m.tipo === "numerica") return m.alvo > 0 ? Math.min(100, Math.floor((m.atual / m.alvo) * 100)) : 0;
  if (!m.marcos.length) return m.feita ? 100 : 0;
  return Math.floor((m.marcos.filter((x) => x.feito).length / m.marcos.length) * 100);
}
export function status(m, hoje = hojeISO()) {
  const p = progresso(m);
  if (p >= 100) return "concluida";
  if (m.prazo ? m.prazo < hoje : m.trimestre && fimDoTrimestre(m.trimestre) < hoje) return "atrasada";
  const comecou = p > 0 || (m.tipo === "numerica" && m.atual > 0);
  return comecou ? "andamento" : "nova";
}
export function resumo(metas) {
  const st = metas.map((m) => progresso(m));
  return {
    total: metas.length,
    concluidas: st.filter((p) => p >= 100).length,
    andamento: metas.filter((m, i) => st[i] < 100 && (st[i] > 0 || (m.tipo === "numerica" && m.atual > 0))).length,
    geral: metas.length ? Math.floor(st.reduce((a, b) => a + b, 0) / metas.length) : 0,
  };
}

/* ---------- hábitos: "+1 hoje" e sequência ---------- */
export const FREQUENCIAS = { diaria: "Todo dia", semanal: "Toda semana" };
const segunda = (dia) => dia - ((dia + 3) % 7); // 01/01/1970 foi quinta-feira
/** Registra um avanço no dia. Em meta numérica também soma no valor atual. */
export function registrarAvanco(m, qtd, dia = hojeISO()) {
  const r = m.registros.some((x) => x.data === dia)
    ? m.registros.map((x) => (x.data === dia ? { ...x, qtd: soma(x.qtd, qtd) } : x))
    : [...m.registros, { data: dia, qtd }].sort((a, b) => (a.data < b.data ? -1 : 1));
  return { ...m, avanco: dia, registros: r, ...(m.tipo === "numerica" ? { atual: soma(m.atual, qtd) } : {}) };
}
/** Dias (ou semanas) seguidos. O período atual ainda em aberto não quebra a sequência. */
export function sequencia(m, hoje = hojeISO()) {
  const passo = m.frequencia === "semanal" ? 7 : 1, norm = (iso) => (passo === 7 ? segunda(emDias(iso)) : emDias(iso));
  const feitos = new Set(m.registros.map((x) => norm(x.data)));
  let d = norm(hoje), n = 0;
  if (!feitos.has(d)) d -= passo;
  while (feitos.has(d)) { n++; d -= passo; }
  return n;
}
export function textoHabito(m, hoje = hojeISO()) {
  const n = sequencia(m, hoje), sem = m.frequencia === "semanal";
  if (n) return sem ? `${n} ${n === 1 ? "semana seguida" : "semanas seguidas"}` : `${n} ${n === 1 ? "dia seguido" : "dias seguidos"}`;
  if (!m.avanco) return "Nenhum registro ainda";
  const d = emDias(hoje) - emDias(m.avanco);
  return d <= 0 ? "Atualizada hoje" : `${d === 1 ? "1 dia" : `${d} dias`} sem atualizar`;
}
/** Guarda a leitura da Bíblia e lança a diferença no dia, para a sequência contar. */
export function registrarLeitura(m, biblia, dia = hojeISO()) {
  const atual = totalLido(biblia), qtd = (m.registros.find((x) => x.data === dia)?.qtd || 0) + atual - m.atual;
  const outros = m.registros.filter((x) => x.data !== dia);
  return { ...m, biblia, atual, registros: qtd > 0 ? [...outros, { data: dia, qtd }].sort((a, b) => (a.data < b.data ? -1 : 1)) : outros };
}
/** Dia do plano (0 a 364) de hoje, ou -1 fora do ano. */
export const diaDoAno = (hoje = hojeISO()) => (hoje.startsWith(String(ANO)) ? emDias(hoje) - emDias(`${ANO}-01-01`) : -1);
export function dataDoDia(d) {
  const x = new Date((emDias(`${ANO}-01-01`) + d) * 864e5);
  return `${["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][x.getUTCDay()]} ${doisDig(x.getUTCDate())}/${doisDig(x.getUTCMonth() + 1)}`;
}
export const feitoHoje = (m) => m.registros.find((x) => x.data === hojeISO())?.qtd || 0;

/* ---------- analytics ---------- */
const media = (l) => (l.length ? Math.floor(l.reduce((a, m) => a + progresso(m), 0) / l.length) : 0);
export const porCategoria = (metas, categorias) => categorias.map((c) => { const l = metas.filter((m) => m.categoria === c.id); return { ...c, total: l.length, media: media(l) }; }).filter((c) => c.total);
export const porTrimestre = (metas) => [1, 2, 3, 4].map((t) => { const l = metas.filter((m) => m.trimestre === t); return { planejadas: l.length, concluidas: l.filter((m) => progresso(m) >= 100).length }; });
/** Compara o progresso geral com o quanto do ano já passou. Margem de 5 pontos para "No ritmo". */
export function ritmo(metas, hoje = hojeISO()) {
  const a = situacaoDoAno(hoje), geral = resumo(metas).geral, dif = geral - a.pct;
  const situacao = !metas.length ? "vazio" : dif >= 5 ? "adiantado" : dif <= -5 ? "atrasado" : "ritmo";
  return { geral, ano: a.pct, dif, situacao, antes: a.faltaComecar > 0 };
}
export const RITMOS = { adiantado: "Adiantado", ritmo: "No ritmo", atrasado: "Atrasado", vazio: "Sem metas" };

/* ---------- relatório em Markdown ---------- */
export function relatorio({ metas, categorias, revisoes, nome }) {
  const r = resumo(metas), k = ritmo(metas), a = situacaoDoAno(), L = [];
  L.push(`# JA Metas ${ANO}`, "", `${nome ? `${nome}, ` : ""}${dataBR(hojeISO())}`, "", "## Resumo", "",
    `- Progresso geral: ${r.geral}%`, `- Metas: ${r.total} (${r.concluidas} concluídas, ${r.andamento} em andamento)`,
    `- Ano concluído: ${a.pct}%`, `- Ritmo: ${RITMOS[k.situacao]}`);
  for (const c of categorias) {
    const l = ordenar(metas.filter((m) => m.categoria === c.id)); if (!l.length) continue;
    L.push("", `## ${c.nome}`, "");
    for (const m of l) {
      const feito = progresso(m) >= 100, quando = m.prazo ? `até ${dataBR(m.prazo)}` : m.trimestre ? `Q${m.trimestre}` : "";
      L.push(`- [${feito ? "x" : " "}] **${m.titulo}**: ${progresso(m)}%${m.tipo === "numerica" ? `, ${comUnidade(m.atual, m.unidade)} de ${comUnidade(m.alvo, m.unidade)}` : ""}${quando ? `, ${quando}` : ""}${status(m) === "atrasada" ? " (atrasada)" : ""}`);
      if (m.habito) L.push(`  - Hábito: ${textoHabito(m).toLowerCase()}`);
      if (!feito) for (const x of m.marcos.filter((y) => !y.feito && m.tipo === "checklist").slice(0, 3)) L.push(`  - Falta: ${x.texto}`);
      if (m.notas[0]) L.push(`  - Última anotação (${dataBR(m.notas[0].data)}): ${m.notas[0].texto.replace(/\s+/g, " ")}`);
    }
  }
  const v = revisoes[0];
  if (v) {
    L.push("", `## Última revisão (${v.tipo === "mensal" ? MESES[v.periodo - 1] : `Q${v.periodo}`})`, "");
    for (const [t, c] of [["Funcionou", v.funcionou], ["Travou", v.travou], ["Próximo ajuste", v.ajuste]]) if (c) L.push(`- ${t}: ${c.replace(/\s+/g, " ")}`);
  }
  L.push("", "---", `JA Metas ${ANO}, por ${AUTOR}`);
  return L.join("\n") + "\n";
}

/* ---------- saudação do topo ---------- */
const FRASES = {
  vazio: ["Vamos lá! Crie a primeira meta e dê o primeiro passo.", "Vamos lá! Todo progresso começa com uma meta."],
  inicio: ["Vamos lá! Um pequeno passo hoje já conta.", "Vamos lá! O primeiro avanço é o que põe tudo em movimento.", "Vamos lá! Escolha uma meta e comece por ela."],
  andando: ["Vamos lá! Você já chegou a {p}%.", "Vamos lá! {p}% feito, e hoje dá para avançar mais.", "Vamos lá! Constância vale mais que pressa. Já são {p}%."],
  metade: ["Vamos lá! Já passou da metade: {p}%.", "Vamos lá! Com {p}% feito, o mais difícil ficou para trás."],
  final: ["Vamos lá! Falta pouco: {p}% concluído.", "Vamos lá! {p}% feito, a reta final é sua."],
  completo: ["Parabéns! Todas as metas concluídas.", "Missão cumprida! Que tal uma meta nova?"],
};
// Uma para cada dia do mês
const PALAVRAS = [
  ["Constância", "Um pouco todo dia leva mais longe que muito de vez em quando."],
  ["Foco", "Escolha uma coisa e termine antes de abrir outra."],
  ["Coragem", "Comece mesmo sem se sentir pronto."],
  ["Paciência", "O que cresce firme cresce devagar."],
  ["Disciplina", "Faça hoje o que combinou consigo ontem."],
  ["Progresso", "Compare-se com quem você era no mês passado."],
  ["Clareza", "Meta bem escrita é meio caminho andado."],
  ["Gratidão", "Olhe também para o que já deu certo."],
  ["Persistência", "Se travou, mude o jeito, não a meta."],
  ["Atitude", "Cinco minutos agora valem mais que um plano perfeito."],
  ["Prioridade", "Faça primeiro o que mais pesa."],
  ["Aprendizado", "Erro anotado vira atalho da próxima vez."],
  ["Confiança", "Você já resolveu coisas mais difíceis que essa."],
  ["Organização", "Separe hoje o que vai precisar amanhã."],
  ["Energia", "Descansar também faz parte do plano."],
  ["Compromisso", "Trate sua meta como um horário marcado."],
  ["Simplicidade", "Corte a tarefa até caber no dia de hoje."],
  ["Esperança", "Um dia ruim não apaga o caminho feito."],
  ["Iniciativa", "Dê o passo que só depende de você."],
  ["Equilíbrio", "Avance sem deixar para trás quem importa."],
  ["Resiliência", "Cair faz parte. Voltar é o que conta."],
  ["Propósito", "Lembre por que essa meta entrou na lista."],
  ["Ação", "Risque um item pequeno agora."],
  ["Humildade", "Pedir ajuda também é avançar."],
  ["Planejamento", "Dez minutos de plano poupam uma hora de correria."],
  ["Capricho", "Faça bem feito o que está ao seu alcance."],
  ["Superação", "Tente um pouquinho além de ontem."],
  ["Fé", "Siga firme, mesmo sem ver o resultado ainda."],
  ["Tempo", "Reserve um horário e proteja ele."],
  ["Celebração", "Comemore também as vitórias pequenas."],
  ["Recomeço", "Todo dia dá para começar de novo."],
];
/** "Olá, bom dia, Fulano!" conforme a hora, com uma frase que muda a cada dia. */
export function saudacao(metas, nome, agora = new Date()) {
  const h = agora.getHours(), p = resumo(metas).geral;
  const periodo = h >= 5 && h < 12 ? "bom dia" : h >= 12 && h < 18 ? "boa tarde" : "boa noite";
  const l = FRASES[!metas.length ? "vazio" : p >= 100 ? "completo" : p >= 80 ? "final" : p >= 50 ? "metade" : p > 0 ? "andando" : "inicio"];
  return { ola: `Olá, ${periodo}, ${nome || AUTOR}!`, frase: l[emDias(hojeISO(agora)) % l.length].replace("{p}", p), palavra: PALAVRAS[agora.getDate() - 1] };
}

/* ---------- filtros ---------- */
export const FILTRO_VAZIO = { busca: "", categoria: "", trimestre: "", prioridade: "", status: "" };
const semAcento = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function filtrar(metas, f) {
  const q = semAcento(f.busca.trim());
  return metas.filter((m) => {
    if (f.categoria && m.categoria !== f.categoria) return false;
    if (f.trimestre !== "" && m.trimestre !== Number(f.trimestre)) return false;
    if (f.prioridade && m.prioridade !== f.prioridade) return false;
    if (f.status) {
      const s = status(m);
      // meta atrasada que já começou também conta como "em andamento"
      const comecou = s === "atrasada" && (progresso(m) > 0 || m.atual > 0);
      if (s !== f.status && !(f.status === "andamento" && comecou)) return false;
    }
    if (!q) return true;
    return semAcento([m.titulo, m.porque, ...m.marcos.map((x) => x.texto), ...m.notas.map((x) => x.texto)].join(" ")).includes(q);
  });
}
/** Concluídas vão para o fim; o resto por prioridade e depois por trimestre. */
export function ordenar(metas) {
  const peso = { alta: 0, media: 1, baixa: 2 };
  return [...metas].sort((a, b) =>
    (progresso(a) >= 100) - (progresso(b) >= 100) || peso[a.prioridade] - peso[b.prioridade] ||
    (a.trimestre || 5) - (b.trimestre || 5) || a.criada - b.criada);
}

/* ---------- validação ao carregar ou importar ---------- */
const txt = (v, max = 2000) => (typeof v === "string" ? v.slice(0, max) : "");
const lista = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const positivo = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? arred(Number(v)) : 0);
const dataOk = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const um = (v, op, padrao) => (Object.prototype.hasOwnProperty.call(op, v) ? v : padrao);

/** Recebe qualquer objeto e devolve um estado válido, ou null se não for um backup deste app. */
export function normalizar(bruto) {
  if (!bruto || typeof bruto !== "object" || !Array.isArray(bruto.metas)) return null;
  const vistos = new Set();
  const id = (v) => { let i = txt(v, 60); if (!i || vistos.has(i)) i = novoId(); vistos.add(i); return i; };
  let categorias = lista(bruto.categorias).filter((c) => txt(c.nome).trim() && txt(c.id))
    .map((c) => ({ id: id(c.id), nome: txt(c.nome, 30).trim(), cor: um(c.cor, CORES, "cinza") }));
  if (!categorias.length) categorias = CATEGORIAS.map((c) => ({ ...c }));
  const metas = lista(bruto.metas).filter((m) => txt(m.titulo).trim()).map((m) => {
    const prazo = dataOk(m.prazo) && m.prazo.startsWith(String(ANO)) ? m.prazo : "";
    const t = Number(m.trimestre);
    const biblia = m.biblia && typeof m.biblia === "object" ? limparLeitura(m.biblia) : null;
    const numerica = !!biblia || (m.tipo === "numerica" && positivo(m.alvo) > 0);
    return {
      id: id(m.id), titulo: txt(m.titulo, 120).trim(), porque: txt(m.porque),
      categoria: categorias.some((c) => c.id === m.categoria) ? m.categoria : categorias[0].id,
      prioridade: um(m.prioridade, PRIORIDADES, "media"),
      prazo, trimestre: prazo ? trimestreDe(prazo) : [1, 2, 3, 4].includes(t) ? t : 0,
      tipo: numerica ? "numerica" : "checklist",
      marcos: lista(m.marcos).filter((x) => txt(x.texto).trim()).map((x) => ({ id: id(x.id), texto: txt(x.texto, 200), feito: x.feito === true })),
      feita: m.feita === true, atual: positivo(m.atual), alvo: positivo(m.alvo), unidade: txt(m.unidade, 15),
      notas: lista(m.notas).filter((x) => txt(x.texto).trim()).map((x) => ({ id: id(x.id), data: dataOk(x.data) ? x.data : hojeISO(), texto: txt(x.texto) })),
      habito: m.habito === true, frequencia: um(m.frequencia, FREQUENCIAS, "diaria"), avanco: dataOk(m.avanco) ? m.avanco : "",
      registros: lista(m.registros).filter((x) => dataOk(x.data)).map((x) => ({ data: x.data, qtd: positivo(x.qtd) || 1 })).sort((a, b) => (a.data < b.data ? -1 : 1)),
      exemplo: m.exemplo === true, criada: Number(m.criada) || Date.now(),
      ...(biblia ? { biblia, atual: totalLido(biblia), alvo: TOTAL_VERSOS, unidade: "versículos", habito: true, frequencia: "diaria" } : {}),
    };
  });
  const revisoes = lista(bruto.revisoes).map((r) => ({
    id: id(r.id), tipo: r.tipo === "trimestral" ? "trimestral" : "mensal",
    periodo: Math.min(r.tipo === "trimestral" ? 4 : 12, Math.max(1, Math.trunc(Number(r.periodo)) || 1)),
    data: dataOk(r.data) ? r.data : hojeISO(), geral: Math.min(100, Math.trunc(positivo(r.geral))),
    funcionou: txt(r.funcionou), travou: txt(r.travou), ajuste: txt(r.ajuste),
  }));
  return { versao: VERSAO, salvoEm: Number(bruto.salvoEm) || 0, tema: bruto.tema === "claro" ? "claro" : "escuro", nome: txt(bruto.nome, 40).trim(), semBiblia: bruto.semBiblia === true, categorias, metas, revisoes };
}

/** Junta um backup ao que já existe. Mesmo id = vale o do backup. */
export function juntar(atual, novo) {
  const por = (a, b) => { const ids = new Set(b.map((x) => x.id)); return [...a.filter((x) => !ids.has(x.id)), ...b]; };
  return { ...atual, categorias: por(atual.categorias, novo.categorias), metas: por(atual.metas, novo.metas), revisoes: por(atual.revisoes, novo.revisoes) };
}

/* ---------- dados iniciais ---------- */
export const CATEGORIAS = [
  { id: "projetos", nome: "Projetos & Apps", cor: "ambar" }, { id: "carreira", nome: "Estudos & Carreira", cor: "indigo" },
  { id: "financas", nome: "Finanças Pessoais", cor: "verde" }, { id: "saude", nome: "Saúde & Rotina", cor: "esmeralda" },
];
export const metaVazia = () => ({
  id: "", titulo: "", porque: "", categoria: "", prioridade: "media", trimestre: 0, prazo: "", tipo: "checklist",
  marcos: [], feita: false, atual: 0, alvo: 0, unidade: "", notas: [], habito: false, frequencia: "diaria", avanco: "", registros: [], exemplo: false, criada: 0,
});
/** Meta pronta: Bíblia inteira no ano, com a leitura de cada dia. */
export const metaBiblia = (categoria) => ({
  ...metaVazia(), id: novoId(), criada: Date.now(), categoria, titulo: `Ler a Bíblia inteira em ${ANO}`, porque: "Do Gênesis ao Apocalipse, um pouco todo dia.",
  prioridade: "alta", trimestre: 4, prazo: `${ANO}-12-31`, tipo: "numerica", alvo: TOTAL_VERSOS, unidade: "versículos", habito: true, biblia: {},
});
export function estadoInicial() {
  const hoje = hojeISO(), base = Date.now();
  let n = 0;
  const m = (o) => ({ ...metaVazia(), id: novoId(), criada: base + n++, ...o });
  const marcos = (...l) => l.map(([texto, feito]) => ({ id: novoId(), texto, feito: !!feito }));
  const nota = (texto) => [{ id: novoId(), data: hoje, texto }];
  return {
    versao: VERSAO, salvoEm: 0, tema: "escuro", nome: "", semBiblia: false, categorias: CATEGORIAS.map((c) => ({ ...c })), revisoes: [],
    metas: [
      // Exemplos: somem com o botão "Limpar exemplos"
      m({ exemplo: true, titulo: "Publicar 3 projetos no portfólio", categoria: "carreira", prioridade: "alta", trimestre: 1, prazo: `${ANO}-03-31`,
        porque: "Ter prova concreta do que sei fazer na hora da entrevista.",
        marcos: marcos(["Escolher os 3 projetos", true], ["Escrever o README de cada um", true], ["Gravar um vídeo curto mostrando o uso"], ["Colocar o link no currículo"]),
        notas: nota("Escolhi os projetos que resolvem problema de verdade.") }),
      m({ exemplo: true, titulo: "Caminhar 500 km no ano", categoria: "saude", trimestre: 4, prazo: `${ANO}-12-31`, tipo: "numerica", atual: 0, alvo: 500, unidade: "km", habito: true,
        porque: "Mais disposição para trabalhar e estudar. São cerca de 10 km por semana." }),
      m({ exemplo: true, titulo: "Guardar para a viagem de férias", categoria: "financas", trimestre: 2, prazo: `${ANO}-06-30`, tipo: "numerica", atual: 1500, alvo: 6000, unidade: "R$",
        porque: "Viajar com tudo pago, sem parcelar.", notas: nota("Primeiro depósito feito.") }),
      m({ exemplo: true, titulo: "Ler 12 livros técnicos", categoria: "carreira", prioridade: "baixa", trimestre: 3, prazo: `${ANO}-09-30`, tipo: "numerica", atual: 12, alvo: 12, unidade: "livros",
        porque: "Exemplo de como fica uma meta concluída." }),
    ],
  };
}
