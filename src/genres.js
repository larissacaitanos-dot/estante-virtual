export const GENRES = [
  'Romance', 'Fantasia', 'Ficção científica', 'Suspense', 'Mistério', 'Terror',
  'Clássico', 'Literatura brasileira', 'Contos', 'Poesia', 'Jovem adulto',
  'Infantil', 'HQ / Mangá', 'Biografia', 'História', 'Não-ficção', 'Autoajuda',
  'Negócios', 'Filosofia', 'Psicologia', 'Ciência', 'Religião', 'Outro',
]

const MAP = [
  [/fantasy|fantasia/i, 'Fantasia'],
  [/science fiction|ficção científica|sci-?fi/i, 'Ficção científica'],
  [/horror|terror/i, 'Terror'],
  [/thriller|suspense/i, 'Suspense'],
  [/mystery|detective|mistério|policial/i, 'Mistério'],
  [/romance|love/i, 'Romance'],
  [/young adult|juvenil/i, 'Jovem adulto'],
  [/juvenile|children|infantil/i, 'Infantil'],
  [/comics|graphic|manga|mangá|quadrinhos/i, 'HQ / Mangá'],
  [/poetry|poesia/i, 'Poesia'],
  [/short stories|contos/i, 'Contos'],
  [/biograph|memoir|autobiograf/i, 'Biografia'],
  [/history|história/i, 'História'],
  [/self-help|autoajuda|auto-ajuda|personal growth/i, 'Autoajuda'],
  [/business|economics|negócios|administração|finance/i, 'Negócios'],
  [/philosoph|filosofia/i, 'Filosofia'],
  [/psycholog|psicologia/i, 'Psicologia'],
  [/science|ciência|physics|biology|mathemat/i, 'Ciência'],
  [/religio|christian|bible|espiritual/i, 'Religião'],
  [/classic|clássico/i, 'Clássico'],
  [/brazilian|brasileira/i, 'Literatura brasileira'],
  [/fiction|ficção|literatura|novel/i, 'Romance'],
]

/** Converte categorias vindas das APIs (geralmente em inglês) num gênero da lista. */
export function guessGenre(categories = []) {
  const text = categories.filter(Boolean).join(' | ')
  if (!text) return ''
  for (const [re, g] of MAP) if (re.test(text)) return g
  return ''
}
