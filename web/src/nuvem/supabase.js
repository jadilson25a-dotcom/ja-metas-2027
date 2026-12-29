/**
 * Adaptador Supabase (opcional, não entra no app enquanto não for importado no StorageService).
 * Precisa de um usuário logado: chame cliente.auth.signInWithOtp ou signInWithPassword antes do loadAll.
 *
 * Rode uma vez no SQL Editor do Supabase:
 *
 *   create table metas_dados (
 *     user_id uuid not null default auth.uid() references auth.users on delete cascade,
 *     tipo text not null check (tipo in ('goals', 'reviews', 'settings')),
 *     dados jsonb not null,
 *     atualizado_em timestamptz not null default now(),
 *     primary key (user_id, tipo)
 *   );
 *   alter table metas_dados enable row level security;
 *   create policy "cada um vê o seu" on metas_dados for all to authenticated
 *     using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
 */
export function criarSupabase(cliente) {
  const usuario = async () => {
    const { data, error } = await cliente.auth.getUser();
    if (error || !data.user) throw error || new Error("Faça login para sincronizar");
    return data.user.id;
  };
  const ler = async (tipo) => {
    const { data, error } = await cliente.from("metas_dados").select("dados").eq("user_id", await usuario()).eq("tipo", tipo).maybeSingle();
    if (error) throw error;
    return data ? data.dados : null;
  };
  const gravar = async (tipo, dados) => {
    const { error } = await cliente.from("metas_dados").upsert({ user_id: await usuario(), tipo, dados, atualizado_em: new Date().toISOString() });
    if (error) throw error;
  };
  return {
    loadGoals: () => ler("goals"), saveGoals: (d) => gravar("goals", d),
    loadReviews: async () => (await ler("reviews")) || [], saveReviews: (d) => gravar("reviews", d),
    loadSettings: async () => (await ler("settings")) || {}, saveSettings: (d) => gravar("settings", d),
  };
}
