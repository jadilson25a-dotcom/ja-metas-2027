// Gráficos de evolução (Chart.js embutido, funciona sem internet).
import React, { useEffect, useRef } from "react";
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } from "chart.js";
import { ANO, RITMOS, porCategoria, porTrimestre, ritmo, situacaoDoAno } from "./dados.js";
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const cor = (nome) => getComputedStyle(document.documentElement).getPropertyValue(`--${nome}`).trim();

function Grafico({ dados, tema, altura, descricao }) {
  const ref = useRef(null), chave = JSON.stringify(dados);
  useEffect(() => {
    const { rotulos, series, horizontal, pct } = JSON.parse(chave);
    const fonte = { family: "Manrope Variable, sans-serif", size: 13 }, muted = cor("muted");
    const valores = { beginAtZero: true, ...(pct ? { max: 100 } : { grace: 0, suggestedMax: 2 }), border: { display: false }, grid: { color: cor("line") }, ticks: { color: muted, font: fonte, precision: 0, maxTicksLimit: 6, callback: (v) => (pct ? `${v}%` : v) } };
    const nomes = { border: { display: false }, grid: { display: false }, ticks: { color: cor("ink"), font: fonte, callback(v) { const t = this.getLabelForValue(v); return t.length > 14 && t.includes(" & ") ? t.split(/(?<= &) /) : t; } } };
    const g = new Chart(ref.current, {
      type: "bar",
      data: { labels: rotulos, datasets: series.map((s) => ({ label: s.nome, data: s.valores, backgroundColor: s.cores.map(cor), borderRadius: 5, borderSkipped: "start", maxBarThickness: 26, categoryPercentage: 0.7, barPercentage: 0.85 })) },
      options: {
        indexAxis: horizontal ? "y" : "x", responsive: true, maintainAspectRatio: false, interaction: { mode: "index", axis: horizontal ? "y" : "x", intersect: false },
        animation: matchMedia("(prefers-reduced-motion: reduce)").matches ? false : { duration: 500 },
        scales: horizontal ? { x: valores, y: nomes } : { x: nomes, y: valores },
        plugins: { tooltip: { backgroundColor: cor("ink"), titleColor: cor("bg"), bodyColor: cor("bg"), titleFont: fonte, bodyFont: fonte, padding: 10, displayColors: false,
          callbacks: { label: (c) => `${c.dataset.label}: ${c.raw}${pct ? "%" : ""}` } } },
      },
    });
    return () => g.destroy();
  }, [chave, tema]);
  return <div className="relative mt-4" style={{ height: altura }}><canvas ref={ref} role="img" aria-label={descricao} /></div>;
}

const Caixa = ({ titulo, texto, children, className = "" }) => <section className={`min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5 ${className}`}><h2 className="text-lg font-bold">{titulo}</h2><p className="text-sm text-muted">{texto}</p>{children}</section>;
const pontos = (n) => `${n} ${n === 1 ? "ponto" : "pontos"}`;

export function Analytics({ estado: { metas, categorias, tema } }) {
  if (!metas.length) return <p className="rounded-2xl border border-dashed border-muted/60 px-6 py-12 text-center text-muted">Os gráficos aparecem quando houver a primeira meta.</p>;
  const cats = porCategoria(metas, categorias), tri = porTrimestre(metas), r = ritmo(metas), a = situacaoDoAno(), sem = metas.filter((m) => !m.trimestre).length;
  const tom = { adiantado: "text-[var(--esmeralda)]", ritmo: "text-accent", atrasado: "text-danger" }[r.situacao];
  const frase = r.antes ? `${ANO} começa em ${a.faltaComecar === 1 ? "1 dia" : `${a.faltaComecar} dias`}. Tudo que avançar agora é vantagem.`
    : r.situacao === "ritmo" ? "Suas metas acompanham o passo do ano." : `${pontos(Math.abs(r.dif))} ${r.dif > 0 ? "à frente" : "atrás"} do que o ano já andou.`;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Caixa className="lg:col-span-2" titulo="Ritmo de conclusão" texto="Progresso geral das metas comparado com o quanto do ano já passou.">
        <div className="grid items-center gap-x-8 md:grid-cols-[auto_1fr]">
          <div className="mt-4 md:max-w-60"><p className={`text-3xl font-extrabold ${tom}`}>{RITMOS[r.situacao]}</p><p className="mt-1 text-sm text-muted">{frase}</p></div>
          <Grafico tema={tema} altura={140} descricao={`Metas ${r.geral}%, ano ${r.ano}%`} dados={{ horizontal: true, pct: true, rotulos: [`Metas ${r.geral}%`, `Ano ${r.ano}%`], series: [{ nome: "Concluído", valores: [r.geral, r.ano], cores: ["accent", "muted"] }] }} />
        </div>
      </Caixa>
      <Caixa titulo="Progresso por categoria" texto="Média de conclusão das metas de cada categoria.">
        <Grafico tema={tema} altura={60 + cats.length * 52} descricao={cats.map((c) => `${c.nome} ${c.media}%`).join(", ")} dados={{ horizontal: true, pct: true, rotulos: cats.map((c) => c.nome), series: [{ nome: "Média", valores: cats.map((c) => c.media), cores: cats.map((c) => c.cor) }] }} />
      </Caixa>
      <Caixa titulo="Distribuição por trimestre" texto="Quantas metas foram planejadas e quantas já estão concluídas.">
        <p className="mt-3 flex gap-5 text-sm"><span className="flex items-center gap-2"><i className="size-3 rounded bg-accent" />Planejadas</span><span className="flex items-center gap-2"><i className="size-3 rounded bg-[var(--esmeralda)]" />Concluídas</span></p>
        <Grafico tema={tema} altura={230} descricao={tri.map((t, i) => `Q${i + 1}: ${t.planejadas} planejadas, ${t.concluidas} concluídas`).join("; ")} dados={{ rotulos: ["Q1", "Q2", "Q3", "Q4"], series: [{ nome: "Planejadas", valores: tri.map((t) => t.planejadas), cores: ["accent"] }, { nome: "Concluídas", valores: tri.map((t) => t.concluidas), cores: ["esmeralda"] }] }} />
        {sem > 0 && <p className="mt-3 text-sm text-muted">{sem === 1 ? "1 meta ainda sem trimestre fica" : `${sem} metas ainda sem trimestre ficam`} de fora deste gráfico.</p>}
      </Caixa>
    </div>
  );
}
