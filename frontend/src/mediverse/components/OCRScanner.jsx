import React, { useState, useEffect, useRef } from 'react';
import Tesseract from 'tesseract.js';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, Upload, AlertCircle, RefreshCw, Scan, CheckCircle, Smartphone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function OCRScanner({ onMedicineFound }) {
  const { isTamil, t } = useLanguage();
  const [activeTab, setActiveTab] = useState('ocr'); // 'ocr' | 'barcode'
  
  // OCR State
  const [image, setImage] = useState(null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');

  // Camera State
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Barcode / QR State
  const [barcodeScannerActive, setBarcodeScannerActive] = useState(false);
  const scannerRef = useRef(null);
  const SCANNER_ELEMENT_ID = 'barcode-scanner-viewport';

  // 1. Camera Handling (OCR Snapshot)
  const startCamera = async () => {
    setScanError('');
    setImage(null);
    stopBarcodeScanner();
    try {
      const constraints = {
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      setCameraActive(true);
      
      // Wait for React to render the <video> element before attaching the stream
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(err => console.error('Video play error:', err));
        }
      }, 50);
    } catch (err) {
      console.error('Camera access error:', err);
      setScanError(
        isTamil
          ? 'கேமரா அணுகல் மறுக்கப்பட்டது. மாற்று விருப்பமாக கோப்பை பதிவேற்றவும்.'
          : 'Camera access denied. Please upload an image instead.'
      );
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Match canvas dimensions to video feed
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg');
    setImage(dataUrl);
    stopCamera();
    
    // Auto-trigger OCR after capturing
    processOCR(dataUrl);
  };

  // 2. File Upload Handling
  const handleFileUpload = (e) => {
    setScanError('');
    stopCamera();
    stopBarcodeScanner();
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setImage(dataUrl);
      processOCR(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  // 3. OCR Core Engine (Tesseract.js)
  const processOCR = async (imageSrc) => {
    setIsScanning(true);
    setOcrProgress(0);
    setOcrStatus(
      isTamil
        ? 'படத்திலிருந்து உரையைப் படிக்கிறது...'
        : 'Analyzing image text with OCR...'
    );

    try {
      const result = await Tesseract.recognize(imageSrc, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setOcrProgress(Math.floor(m.progress * 100));
          }
        }
      });

      const text = result.data.text;
      console.log('Extracted OCR Text:', text);

      if (!text || text.trim().length < 3) {
        throw new Error(
          isTamil
            ? 'உரையைத் துல்லியமாகப் படிக்க முடியவில்லை. லேபிள் தெளிவாக உள்ளதா என்பதை உறுதிப்படுத்தவும்.'
            : 'Could not extract readable text. Make sure the medicine name is clear.'
        );
      }

      setOcrStatus(
        isTamil
          ? 'தரவுத்தளத்தில் மருந்து தேடப்படுகிறது...'
          : 'Searching database for matches...'
      );

      // Call Backend Scan Matcher
      const response = await fetch('http://localhost:5000/api/medicines/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      if (response.ok) {
        const data = await response.json();
        onMedicineFound(data.medicine);
        setIsScanning(false);
      } else if (response.status === 404) {
        // Direct database match failed. Fallback to Dynamic AI analysis (or mock fallback)
        setOcrStatus(
          isTamil
            ? 'இருமொழி AI பகுப்பாய்வை இயக்குகிறது...'
            : 'Running Bilingual AI Analysis...'
        );

        const aiResponse = await fetch('http://localhost:5000/api/ai/analyze-raw', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: isTamil ? 'ta' : 'en' })
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          // We have a dynamic structure returned
          onMedicineFound(aiData.medicine);
        } else {
          throw new Error('AI analysis failed.');
        }
        setIsScanning(false);
      } else {
        throw new Error('Scan lookup failed');
      }

    } catch (err) {
      console.error(err);
      setScanError(err.message || 'Error processing scan. Please try again.');
      setIsScanning(false);
    }
  };

  // 4. Barcode / QR Scanning (Html5Qrcode)
  const startBarcodeScanner = async () => {
    setScanError('');
    stopCamera();
    setImage(null);
    setBarcodeScannerActive(true);

    // Wait a brief tick for the container element to mount
    setTimeout(async () => {
      try {
        const html5Qrcode = new Html5Qrcode(SCANNER_ELEMENT_ID);
        scannerRef.current = html5Qrcode;

        await html5Qrcode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: (width, height) => {
              return { width: Math.min(width * 0.8, 250), height: Math.min(height * 0.8, 150) };
            }
          },
          async (decodedText) => {
            console.log('Barcode/QR Decoded:', decodedText);
            // Stop scanner immediately
            stopBarcodeScanner();

            // Treat decoded text as lookup key
            setIsScanning(true);
            try {
              const response = await fetch('http://localhost:5000/api/medicines/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: decodedText })
              });

              if (response.ok) {
                const data = await response.json();
                onMedicineFound(data.medicine);
              } else {
                // If barcode not mapped, run AI raw analysis on decoded value
                const aiResponse = await fetch('http://localhost:5000/api/ai/analyze-raw', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ text: decodedText, language: isTamil ? 'ta' : 'en' })
                });

                if (aiResponse.ok) {
                  const aiData = await aiResponse.json();
                  onMedicineFound(aiData.medicine);
                } else {
                  throw new Error('Code not registered in library.');
                }
              }
            } catch (err) {
              setScanError(
                isTamil
                  ? `ஸ்கேன் செய்யப்பட்ட குறியீடு காணப்படவில்லை: "${decodedText}"`
                  : `Scanned code not recognized: "${decodedText}"`
              );
            } finally {
              setIsScanning(false);
            }
          },
          (errorMessage) => {
            // Keep scanning, ignore frame errors
          }
        );
      } catch (err) {
        console.error('Html5Qrcode start error:', err);
        setScanError('Failed to initialize live camera scanner.');
        setBarcodeScannerActive(false);
      }
    }, 100);
  };

  const stopBarcodeScanner = () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      scannerRef.current.stop().then(() => {
        scannerRef.current = null;
      }).catch(err => console.error('Error stopping scanner:', err));
    }
    setBarcodeScannerActive(false);
  };

  // Cleanup camera streams on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      stopBarcodeScanner();
    };
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto glass-panel rounded-3xl p-6 border border-slate-200/40 dark:border-slate-800/40 shadow-2xl relative overflow-hidden">
      {/* Visual background gradient pulse */}
      <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-medical-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />

      {/* Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-900/80 rounded-2xl p-1.5 mb-6 relative z-10">
        <button
          onClick={() => {
            setActiveTab('ocr');
            stopBarcodeScanner();
            setScanError('');
          }}
          className={`flex-1 flex items-center justify-center py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
            activeTab === 'ocr'
              ? 'bg-white dark:bg-slate-800 text-medical-600 dark:text-medical-400 shadow-md'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Camera className="h-4.5 w-4.5 mr-2" />
          {isTamil ? 'அட்டைப் பகுதி வாசிப்பு (OCR)' : 'Medicine Label (OCR)'}
        </button>
        <button
          onClick={() => {
            setActiveTab('barcode');
            stopCamera();
            setImage(null);
            setScanError('');
            startBarcodeScanner();
          }}
          className={`flex-1 flex items-center justify-center py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
            activeTab === 'barcode'
              ? 'bg-white dark:bg-slate-800 text-medical-600 dark:text-medical-400 shadow-md'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Scan className="h-4.5 w-4.5 mr-2" />
          {isTamil ? 'பார்கோடு / QR ஸ்கேன்' : 'Barcode / QR Scanner'}
        </button>
      </div>

      {/* Content Area */}
      <div className="relative z-10">
        {/* Tab 1: OCR scanner */}
        {activeTab === 'ocr' && (
          <div className="space-y-6">
            {!cameraActive && !image && !isScanning && (
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={startCamera}
                  className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-medical-500 dark:hover:border-medical-400 hover:bg-medical-500/5 rounded-3xl p-8 transition-all group"
                >
                  <div className="p-4 rounded-full bg-medical-50 dark:bg-medical-950/30 text-medical-500 mb-3 group-hover:scale-110 transition-transform">
                    <Camera className="h-8 w-8" />
                  </div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                    {isTamil ? 'கேமராவைத் திறக்கவும்' : 'Open Camera'}
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    {isTamil ? 'நேரடியாகப் படம் பிடிக்க' : 'Snap photo of medicine pack'}
                  </span>
                </button>

                <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-400 hover:bg-teal-500/5 rounded-3xl p-8 cursor-pointer transition-all group">
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                  <div className="p-4 rounded-full bg-teal-50 dark:bg-teal-950/30 text-teal-500 mb-3 group-hover:scale-110 transition-transform">
                    <Upload className="h-8 w-8" />
                  </div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                    {isTamil ? 'கோப்பைப் பதிவேற்று' : 'Upload Image'}
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    {isTamil ? 'கேலரியிலிருந்து படம் தேர்வு செய்ய' : 'JPEG, PNG from photo gallery'}
                  </span>
                </label>
              </div>
            )}

            {/* Live Camera Feed */}
            {cameraActive && (
              <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-300 dark:border-slate-800 bg-black">
                <video ref={videoRef} className="w-full h-64 object-cover" playsInline muted />
                <div className="absolute inset-0 border-[30px] border-black/40 flex items-center justify-center">
                  <div className="w-full h-full border-2 border-medical-400 rounded-xl relative">
                    {/* Targeting reticle lines */}
                    <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-medical-500" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-medical-500" />
                    <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-medical-500" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-medical-500" />
                  </div>
                </div>

                <div className="absolute bottom-4 inset-x-0 flex justify-center space-x-3 px-4">
                  <button
                    onClick={capturePhoto}
                    className="px-6 py-2.5 bg-medical-500 text-white font-bold rounded-xl shadow-lg shadow-medical-500/25 hover:bg-medical-600 transition-colors"
                  >
                    {isTamil ? 'படம் பிடிக்கவும்' : 'Capture & Scan'}
                  </button>
                  <button
                    onClick={stopCamera}
                    className="px-4 py-2.5 bg-slate-900/80 text-white font-semibold rounded-xl hover:bg-slate-900 transition-colors"
                  >
                    {isTamil ? 'ரத்து' : 'Cancel'}
                  </button>
                </div>
              </div>
            )}

            {/* Hidden canvas helper */}
            <canvas ref={canvasRef} className="hidden" />

            {/* OCR Processing / Scanning State */}
            {isScanning && (
              <div className="flex flex-col items-center justify-center p-8 bg-slate-50/50 dark:bg-slate-900/50 rounded-3xl border border-slate-100 dark:border-slate-800">
                <div className="relative mb-4">
                  <RefreshCw className="h-12 w-12 text-medical-500 animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-medical-600">
                    {ocrProgress}%
                  </div>
                </div>
                <h4 className="font-bold text-slate-800 dark:text-slate-200">{ocrStatus}</h4>
                <p className="text-xs text-slate-400 mt-1.5">
                  {isTamil ? 'உரைகள் பிரித்தெடுக்கப்பட்டு தங்களுக்கு ஏற்ற மொழியாக்கம் செய்யப்படுகிறது...' : 'Extracting active ingredients and matching drug profiles...'}
                </p>

                {/* Progress bar container */}
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full mt-4 overflow-hidden max-w-xs">
                  <div
                    className="bg-medical-500 h-full transition-all duration-300"
                    style={{ width: `${ocrProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Scanned Image Preview & Reset option */}
            {image && !isScanning && (
              <div className="flex flex-col items-center">
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-48 mb-4">
                  <img src={image} alt="Scanned medicine" className="object-contain h-48 w-full" />
                </div>
                <button
                  onClick={() => {
                    setImage(null);
                    setScanError('');
                  }}
                  className="flex items-center text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  <RefreshCw className="h-3 w-3 mr-1.5" />
                  {isTamil ? 'மறுபடியும் ஸ்கேன் செய்க' : 'Scan Another Photo'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Barcode/QR scanner container */}
        {activeTab === 'barcode' && (
          <div className="space-y-6">
            {barcodeScannerActive ? (
              <div className="flex flex-col items-center">
                <div
                  id={SCANNER_ELEMENT_ID}
                  className="w-full max-w-md h-64 bg-slate-900 rounded-3xl overflow-hidden shadow-lg border border-slate-800"
                />
                <button
                  onClick={stopBarcodeScanner}
                  className="mt-4 px-6 py-2.5 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-colors"
                >
                  {isTamil ? 'ஸ்கேனரை நிறுத்து' : 'Stop Scanner'}
                </button>
              </div>
            ) : (
              <div className="text-center p-8">
                <button
                  onClick={startBarcodeScanner}
                  className="inline-flex items-center px-6 py-3 bg-medical-500 text-white font-bold rounded-2xl hover:bg-medical-600 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-medical-500/20"
                >
                  <Smartphone className="h-5 w-5 mr-2" />
                  {isTamil ? 'ஸ்கேன் செய்யத் தொடங்குக' : 'Activate Live Barcode Scanner'}
                </button>
                <p className="text-xs text-slate-400 mt-3">
                  {isTamil ? 'மருந்து அட்டையின் பின்னால் உள்ள பார்கோடு அல்லது கியூஆர் குறியீட்டை கேமரா முன் காட்டவும்.' : 'Hold the medicine strip barcode or QR code steady in front of your camera.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Error reporting card */}
        {scanError && (
          <div className="mt-4 flex items-start bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-800/40 rounded-2xl p-4 text-rose-800 dark:text-rose-300">
            <AlertCircle className="h-5 w-5 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <h5 className="font-bold text-sm">{isTamil ? 'ஸ்கேன் பிழை' : 'Scan Notification'}</h5>
              <p className="text-xs mt-0.5 leading-relaxed">{scanError}</p>
              <button
                onClick={() => {
                  setScanError('');
                  if (activeTab === 'ocr') {
                    setImage(null);
                    setCameraActive(false);
                  } else {
                    startBarcodeScanner();
                  }
                }}
                className="mt-2 text-[10px] font-bold underline cursor-pointer uppercase tracking-wider"
              >
                {isTamil ? 'மீண்டும் முயற்சிக்கவும்' : 'Retry'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
