import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'

/** Lê o código de barras (ISBN) com a câmera traseira. */
export default function Scanner({ onCode }) {
  const video = useRef(null)
  const [error, setError] = useState('')
  const done = useRef(false)

  useEffect(() => {
    let controls
    const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS,
      [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A]]])
    const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 })
    reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } },
        video.current,
        (result, _err, ctrl) => {
          if (!result || done.current) return
          const code = result.getText()
          if (!/^97[89]/.test(code) && code.length === 13) return // não é ISBN
          done.current = true
          navigator.vibrate?.(60)
          ctrl.stop()
          onCode(code)
        },
      )
      .then((c) => { controls = c; if (done.current) c.stop() })
      .catch((e) => setError(
        e?.name === 'NotAllowedError'
          ? 'Permita o acesso à câmera para escanear.'
          : 'Não foi possível abrir a câmera neste dispositivo.'))
    return () => controls?.stop()
  }, [onCode])

  return (
    <div className="scanner">
      {error ? <p className="muted center">{error}</p> : (
        <>
          <video ref={video} muted playsInline />
          <div className="scan-frame" />
          <p className="scan-hint">Aponte para o código de barras no verso do livro</p>
        </>
      )}
    </div>
  )
}
