// A chave "publishable" é pública por natureza: os dados ficam protegidos
// pelas políticas de RLS (cada pessoa só enxerga os próprios livros).
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://aviruazshhzszqmgukix.supabase.co'
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_vouj1EC8_cGivQZ7D64aVw_H4wapc-M'
