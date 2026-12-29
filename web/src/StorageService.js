/**
 * StorageService: a única porta entre a interface e os dados.
 *
 * Hoje usa o adaptador local (localStorage). Para ir para a nuvem, troque SÓ a constante `adaptador`:
 *
 *   1. npm i @supabase/supabase-js
 *   2. Copie .env.exemplo para .env e preencha SUPABASE_URL e SUPABASE_ANON_KEY (o .env não vai para o Git)
 *   3. Aqui embaixo:
 *        import { createClient } from "@supabase/supabase-js";
 *        import { criarSupabase } from "./nuvem/supabase.js";
 *        const adaptador = criarSupabase(createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY));
 *   4. node montar.mjs (ele lê o .env na hora de montar)
 *
 * ATENÇÃO: o .env tira a chave do código-fonte, mas o valor vai dentro do app montado, à vista de quem procurar.
 * Por isso só use chaves públicas (anon do Supabase, apiKey web do Firebase) e proteja os dados com login
 * e regras (RLS / Security Rules). A chave service_role NUNCA pode entrar aqui.
 *
 * Firebase: escreva um adaptador com as mesmas seis funções. A interface não muda.
 */
import { normalizar, estadoInicial } from "./dados.js";
import { criarLocal } from "./nuvem/local.js";

const adaptador = criarLocal();

// Uma gravação por vez, na ordem: na nuvem evita que uma antiga chegue depois da nova.
let fila = Promise.resolve();
const emFila = (fn) => { const p = fila.then(fn); fila = p.catch(() => {}); return p; };

export const StorageService = {
  /** @returns {Promise<{metas: object[], categorias: object[]} | null>} null = primeiro uso */
  loadGoals: () => adaptador.loadGoals(),
  saveGoals: (goals) => emFila(() => adaptador.saveGoals(goals)),
  /** @returns {Promise<object[]>} */
  loadReviews: () => adaptador.loadReviews(),
  saveReviews: (reviews) => emFila(() => adaptador.saveReviews(reviews)),
  loadSettings: () => adaptador.loadSettings(),
  saveSettings: (settings) => emFila(() => adaptador.saveSettings(settings)),

  /** Carrega tudo, já validado. Dados da versão 1 são completados aqui, sem perder nada. */
  async loadAll() {
    const [goals, revisoes, settings] = await Promise.all([this.loadGoals(), this.loadReviews(), this.loadSettings()]);
    return (goals && normalizar({ ...settings, ...goals, revisoes })) || estadoInicial();
  },
};
