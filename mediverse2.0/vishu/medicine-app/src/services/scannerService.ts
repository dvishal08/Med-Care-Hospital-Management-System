import Tesseract from 'tesseract.js'

let activeQRScanner: { clear: () => Promise<void> } | null = null

// ─── runOCR ───────────────────────────────────────────────────────────────────
export async function runOCR(imageFile: File | string): Promise<string> {
  const { data: { text } } = await Tesseract.recognize(imageFile, 'eng', {
    logger: () => {},
  })
  return text.trim()
}

// ─── startBarcodeScanner ──────────────────────────────────────────────────────
export async function startBarcodeScanner(
  videoEl: HTMLVideoElement,
  onDetect: (code: string) => void
): Promise<() => void> {
  const Quagga = (await import('quagga')).default
  return new Promise((resolve, reject) => {
    Quagga.init(
      {
        inputStream: {
          name: 'Live',
          type: 'LiveStream',
          target: videoEl,
          constraints: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        },
        decoder: {
          readers: ['ean_reader', 'ean_8_reader', 'code_128_reader', 'code_39_reader', 'upc_reader'],
        },
        locate: true,
      },
      (err: Error | null) => {
        if (err) { reject(err); return }
        Quagga.start()
        Quagga.onDetected((result: { codeResult: { code: string | null } }) => {
          if (result.codeResult.code) {
            onDetect(result.codeResult.code)
          }
        })
        resolve(() => {
          Quagga.offDetected()
          Quagga.stop()
        })
      }
    )
  })
}

// ─── startQRScanner ───────────────────────────────────────────────────────────
export async function startQRScanner(
  elementId: string,
  onDetect: (data: string) => void
): Promise<() => void> {
  const { Html5Qrcode } = await import('html5-qrcode')
  const scanner = new Html5Qrcode(elementId)
  activeQRScanner = scanner
  await scanner.start(
    { facingMode: 'environment' },
    { fps: 10, qrbox: { width: 250, height: 250 } },
    (decodedText: string) => { onDetect(decodedText) },
    () => {}
  )
  return async () => {
    try {
      await scanner.stop()
      await scanner.clear()
    } catch {
      // Ignore cleanup errors
    }
    activeQRScanner = null
  }
}

// ─── stopScanner ──────────────────────────────────────────────────────────────
export async function stopScanner(): Promise<void> {
  if (activeQRScanner) {
    try {
      await activeQRScanner.clear()
    } catch {
      // Ignore
    }
    activeQRScanner = null
  }
}
