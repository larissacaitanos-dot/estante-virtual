export const GENRES = [
  'Ficção', 'Romance', 'Fantasia', 'Ficção científica', 'Ficção histórica', 'Suspense', 'Mistério',
  'Terror', 'Clássico', 'Literatura brasileira', 'Contos', 'Poesia', 'Jovem adulto', 'Infantil',
  'HQ / Mangá', 'Biografia', 'História', 'Não-ficção', 'Autoajuda', 'Negócios', 'Filosofia',
  'Psicologia', 'Ciência', 'Religião', 'Outro',
]

// [gênero, padrão, peso, éNãoFicção]
// Os mais específicos têm peso maior; "Ficção" é o gênero genérico de reserva.
const RULES = [
  ['HQ / Mangá', /comics|graphic novel|manga|mangá|quadrinhos/, 6],
  ['Poesia', /poetry|poesia|poems|poemas|verse/, 6],
  ['Biografia', /biograph|memoir|autobiograph|memórias|diaries|diários/, 6, true],
  ['Ficção histórica', /historical fiction|ficção histórica|romance histórico|fiction \/ historical/, 6],
  ['Fantasia', /fantasy|fantasia|wizard|dragon|magic\b(?! realism)|magia(?! realista)|elves|fairy|fairies|sword and sorcery/, 5],
  ['Ficção científica', /science fiction|ficção científica|sci-fi|dystopi|distopia|space opera|cyberpunk|time travel|extraterrestrial|robots?\b/, 5],
  ['Terror', /horror|terror|ghost stories|vampire|zombie|haunted|monsters/, 5],
  ['Suspense', /thriller|suspense|psychological fiction|fiction \/ psychological/, 4.5],
  ['Mistério', /mystery|mistério|detective|policial|crime fiction|fiction \/ crime|murder|whodunit/, 4.5],
  ['Romance', /love stories|romance fiction|romantic|fiction \/ romance|chick lit|histórias de amor|romance contemporâneo|new adult/, 5],
  ['Contos', /short stories|contos|crônicas|anthologies|antologia/, 4],
  ['Autoajuda', /self-help|autoajuda|auto-ajuda|personal growth|desenvolvimento pessoal|motivational|happiness|success/, 5, true],
  ['Negócios', /business|economics|management|finance|negócios|administração|empreend|marketing|investing|leadership|liderança/, 5, true],
  ['Filosofia', /philosoph|filosofia|ethics|ética|stoic|estoic/, 5, true],
  ['Psicologia', /psycholog|psicologia|psychiatry|neuroscience|neurociência|mental health/, 4.5, true],
  ['Religião', /religio|christian|cristã|bible|bíblia|spiritual|espiritual|theology|teologia|buddhis|islam/, 4.5, true],
  ['Ciência', /\bscience\b|ciência|physics|física|biology|biologia|astronom|mathemat|matemática|chemistry|evolution|nature\b/, 4, true],
  ['História', /\bhistory\b|história|historia|world war|guerra mundial|civilization|civilização/, 3.5, true],
  ['Não-ficção', /nonfiction|non-fiction|não ficção|não-ficção|essays|ensaios|true crime|journalism|jornalismo|politic|política|sociology|sociologia|social science|feminis/, 3, true],
  ['Jovem adulto', /young adult|jovem adulto|juvenil|infantojuvenil|infanto-juvenil|teen|adolescen/, 3.5],
  ['Infantil', /children|infantil|picture books|literatura infantil|juvenile fiction|juvenile literature|bedtime/, 3],
  ['Clássico', /classic|clássico|classics|cânone/, 3],
  ['Literatura brasileira', /brazil|brasil/, 3],
  ['Ficção', /literary fiction|fiction \/ literary|magic(al)? realism|realismo mágico|realismo fantástico/, 4],
  ['Ficção', /fiction|ficção|novel|romance\b|literatura|literature/, 1],
]

/**
 * Escolhe o gênero somando pistas de todas as categorias/assuntos encontrados.
 * subjects: lista de textos; weighted: textos de fontes mais confiáveis (ex.: categorias do Google).
 */
export function classifyGenre(subjects = [], weighted = []) {
  const score = new Map()
  const add = (text, mult) => {
    const t = String(text).toLowerCase()
    const fictional = /fiction|ficção|romance\b|novel/.test(t) && !/non-?fiction|não.?ficção/.test(t)
    for (const [genre, re, w, nonfiction] of RULES) {
      if (!re.test(t)) continue
      const m = nonfiction && fictional ? 0.25 : 1
      score.set(genre, (score.get(genre) || 0) + w * m * mult)
    }
  }
  // muitos assuntos parecidos não devem pesar demais: limita a 40
  subjects.filter(Boolean).slice(0, 40).forEach((s) => add(s, 1))
  weighted.filter(Boolean).forEach((s) => add(s, 2))

  let best = '', top = 0
  for (const [genre] of RULES) {
    const s = score.get(genre) || 0
    if (s > top + 0.01) { best = genre; top = s }
  }
  // "Ficção" só ganha se nada mais específico tiver pontuação parecida
  if (best === 'Ficção') {
    const second = [...score.entries()].filter(([g]) => g !== 'Ficção').sort((a, b) => b[1] - a[1])[0]
    if (second && second[1] >= top * 0.5) best = second[0]
  }
  return top >= 1 ? best : ''
}

export const guessGenre = (categories = []) => classifyGenre(categories)
