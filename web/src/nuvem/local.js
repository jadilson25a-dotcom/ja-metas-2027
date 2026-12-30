// Adaptador padrão: localStorage, na mesma chave da versão 1. No APK há também uma cópia nativa.
const CHAVE = "metas2027";
const ler = (fn) => { try { const d = JSON.parse(fn()); return d && Array.isArray(d.metas) ? d : null; } catch { return null; } };

export function criarLocal() {
  const nativo = window.AppNativo;
  const a = ler(() => localStorage.getItem(CHAVE)), b = nativo ? ler(() => nativo.ler()) : null;
  let doc = a && b ? ((b.salvoEm || 0) > (a.salvoEm || 0) ? b : a) : a || b;

  async function gravar(parte) {
    doc = { ...doc, ...parte, versao: 2, salvoEm: Date.now() };
    const json = JSON.stringify(doc);
    let ok = false, erro;
    try { localStorage.setItem(CHAVE, json); ok = true; } catch (e) { erro = e; }
    try { if (nativo?.gravar(json)) ok = true; } catch (e) { erro = e; }
    if (!ok) throw erro || new Error("sem armazenamento");
  }
  return {
    loadGoals: async () => (doc?.metas ? { metas: doc.metas, categorias: doc.categorias } : null),
    saveGoals: ({ metas, categorias }) => gravar({ metas, categorias }),
    loadReviews: async () => doc?.revisoes || [],
    saveReviews: (revisoes) => gravar({ revisoes }),
    loadSettings: async () => ({ tema: doc?.tema, nome: doc?.nome, semBiblia: doc?.semBiblia }),
    saveSettings: ({ tema, nome, semBiblia }) => gravar({ tema, nome, semBiblia }),
  };
}
