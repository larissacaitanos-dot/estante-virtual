import { Spine } from './Bookcase'
import { useThemeData } from '../theme'
import { spineSize, useFontsReady } from '../spine'

const DEMO = [
  ['Dom Casmurro', 'Machado de Assis', 256], ['Vidas Secas', 'Graciliano Ramos', 176],
  ['A Hora da Estrela', 'Clarice Lispector', 88], ['Macunaíma', 'Mário de Andrade', 208],
  ['Torto Arado', 'Itamar Vieira Junior', 264], ['Capitães da Areia', 'Jorge Amado', 280],
  ['O Cortiço', 'Aluísio Azevedo', 300],
]

/** Prateleira decorativa (tela de entrada e estante vazia). */
export default function DemoShelf({ count = 7, maxH = 230 }) {
  const theme = useThemeData()
  useFontsReady()
  return (
    <div className="bookcase demo" aria-hidden="true">
      <div className="shelf-row">
        {DEMO.slice(0, count).map(([title, author, pages], i) => {
          const b = { id: title, title, author, pages }
          const { width, height } = spineSize(b, maxH, 0.9)
          return <Spine key={title} book={b} width={width} height={height} index={i} still
            colors={theme.spines[(i * 2) % theme.spines.length]} />
        })}
      </div>
    </div>
  )
}
