import { useState, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Camera, BarChart2, QrCode, FileText, Upload, AlertCircle, ScanLine, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { pageVariants, scanPulse } from '../lib/animations'
import { runOCR } from '../services/scannerService'
import { identifyMedicineFromText } from '../services/aiService'
import { searchMedicines } from '../services/medicineService'
import { MedicineCard } from '../components/medicine/MedicineCard'
import { Button } from '../components/ui/Button'
import type { Medicine } from '../types/medicine'
import { useLanguage } from '../hooks/useLanguage'

type ScanMode = 'camera' | 'barcode' | 'qr' | 'ocr'

export function ScannerPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [mode, setMode] = useState<ScanMode>('ocr')
  const [isProcessing, setIsProcessing] = useState(false)
  const [result, setResult] = useState<Medicine | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ocrText, setOcrText] = useState<string>('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)

  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      setStream(s)
      if (videoRef.current) videoRef.current.srcObject = s
    } catch {
      setError('Camera access denied. Please allow camera permission.')
    }
  }, [])

  const captureAndOCR = useCallback(async () => {
    if (!videoRef.current) return
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0)
    canvas.toBlob(async (blob) => {
      if (!blob) return
      const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' })
      await processOCR(file)
    }, 'image/jpeg')
  }, [])

  const processOCR = async (file: File) => {
    setIsProcessing(true)
    setError(null)
    setResult(null)
    try {
      const text = await runOCR(file)
      setOcrText(text)
      const medicineName = await identifyMedicineFromText(text)
      if (medicineName === 'UNKNOWN') {
        setError('Could not identify a medicine name from the image. Try a clearer image.')
        return
      }
      const results = await searchMedicines(medicineName)
      if (results.length > 0) {
        setResult(results[0])
      } else {
        setError(`Medicine "${medicineName}" not found in database.`)
      }
    } catch (err) {
      setError('Processing failed. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processOCR(file)
  }

  const reset = () => {
    setResult(null)
    setError(null)
    setOcrText('')
  }

  const tabs: { id: ScanMode; icon: React.ElementType; label: string }[] = [
    { id: 'camera', icon: Camera, label: t('scanner.camera') },
    { id: 'barcode', icon: BarChart2, label: t('scanner.barcode') },
    { id: 'qr', icon: QrCode, label: t('scanner.qr') },
    { id: 'ocr', icon: FileText, label: t('scanner.ocr') },
  ]

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="min-h-screen pt-20 pb-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-extrabold text-white font-display mb-2">{t('scanner.title')}</h1>
          <p className="text-slate-400">{t('scanner.subtitle')}</p>
        </div>

        {/* Mode tabs */}
        <div className="flex bg-slate-900/50 border border-white/10 rounded-2xl p-1 mb-8">
          {tabs.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => { setMode(id); reset() }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-all ${
                mode === id ? 'bg-primary/20 text-primary-300 border border-primary/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:block">{label}</span>
            </button>
          ))}
        </div>

        {/* Scanner area */}
        <div className="bg-slate-900/60 border border-white/10 rounded-3xl overflow-hidden mb-8">
          {mode === 'camera' && (
            <div className="relative aspect-video flex items-center justify-center bg-black">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              {!stream && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Button onClick={startCamera} variant="primary">
                    <Camera className="w-5 h-5" />
                    Start Camera
                  </Button>
                </div>
              )}
              {stream && (
                <>
                  {/* Scan line */}
                  <motion.div
                    animate={{ y: [-100, 100, -100] }}
                    transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                    className="absolute left-4 right-4 h-0.5 bg-primary/80 shadow-glow"
                  />
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                    <Button onClick={captureAndOCR} variant="primary" isLoading={isProcessing}>
                      <ScanLine className="w-5 h-5" />
                      {t('scanner.capture')}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {mode === 'ocr' && (
            <div className="p-10 flex flex-col items-center">
              <motion.div variants={scanPulse} animate="animate" className="mb-6">
                <div className="w-20 h-20 rounded-2xl bg-primary/10 border-2 border-dashed border-primary/40 flex items-center justify-center">
                  <FileText className="w-10 h-10 text-primary/60" />
                </div>
              </motion.div>
              <p className="text-slate-400 text-center mb-6 text-sm">
                Upload a photo of a medicine strip, bottle, or packaging to identify it using OCR + AI
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="flex gap-3">
                <Button onClick={() => fileInputRef.current?.click()} variant="primary" isLoading={isProcessing}>
                  <Upload className="w-4 h-4" />
                  {t('scanner.upload')}
                </Button>
                <Button onClick={() => { if (fileInputRef.current) { fileInputRef.current.setAttribute('capture', 'environment'); fileInputRef.current.click() } }} variant="glass">
                  <Camera className="w-4 h-4" />
                  {t('scanner.capture')}
                </Button>
              </div>
            </div>
          )}

          {(mode === 'barcode' || mode === 'qr') && (
            <div className="p-10 flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl bg-amber-500/10 border-2 border-dashed border-amber-500/40 flex items-center justify-center mb-6">
                {mode === 'barcode' ? <BarChart2 className="w-10 h-10 text-amber-400/60" /> : <QrCode className="w-10 h-10 text-amber-400/60" />}
              </div>
              <p className="text-slate-400 text-center text-sm mb-4">
                {mode === 'barcode' ? 'Barcode scanning requires camera access. Point at medicine barcode.' : 'QR scanning requires camera access. Point at medicine QR code.'}
              </p>
              <div className="p-4 bg-amber-500/5 border border-amber-500/15 rounded-xl text-center">
                <p className="text-xs text-amber-400">
                  Barcode/QR scanning requires real Supabase data with barcode values. Use OCR mode for demo.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* OCR text extracted */}
        {ocrText && (
          <div className="mb-6 p-4 bg-slate-800/50 border border-white/10 rounded-2xl">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">OCR Extracted Text</p>
            <p className="text-sm text-slate-500 font-mono">{ocrText.slice(0, 200)}{ocrText.length > 200 ? '...' : ''}</p>
          </div>
        )}

        {/* Processing */}
        {isProcessing && (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400 text-sm">{t('scanner.processing')}</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/25 rounded-2xl mb-6">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-red-300">{error}</p>
              <div className="flex gap-3 mt-3">
                <Button size="sm" variant="ghost" onClick={reset}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Try Again
                </Button>
                <Button size="sm" variant="ghost" onClick={() => navigate('/search')}>
                  {t('scanner.search_manually')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Result */}
        {result && (
          <div>
            <div className="flex items-center gap-2 mb-4 text-emerald-400 font-semibold">
              <span className="w-2 h-2 bg-emerald-400 rounded-full" />
              {t('scanner.result_found')}
            </div>
            <MedicineCard medicine={result} />
          </div>
        )}
      </div>
    </motion.div>
  )
}
