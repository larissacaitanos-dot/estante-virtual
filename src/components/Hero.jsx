/** Título grande em caixa alta com um detalhe em letra cursiva. */
export default function Hero({ lines, script, children }) {
  return (
    <div className="hero">
      <h2 className="display">{lines.map((l, i) => <span key={i}>{l}</span>)}</h2>
      {script && <span className="script">{script}</span>}
      {children}
    </div>
  )
}
