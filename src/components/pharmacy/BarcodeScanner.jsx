import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { ScanLine, X, Camera, AlertTriangle, Flashlight, FlashlightOff } from '@/components/icons/IconosPanel';

const FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
  Html5QrcodeSupportedFormats.QR_CODE,
];

export default function BarcodeScanner({ onScan, onClose }) {
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const scannerRef = useRef(null);
  const scannerInstanceRef = useRef(null);
  const streamRef = useRef(null);

  const computeQrbox = () => {
    const el = document.getElementById('barcode-reader');
    const w = el?.clientWidth || 300;
    const scanW = Math.floor(w * 0.85);
    const scanH = Math.floor(scanW * 0.4);
    return { width: scanW, height: scanH };
  };

  const startScanner = async () => {
    setError(null);
    try {
      const html5QrCode = new Html5Qrcode('barcode-reader', {
        formatsToSupport: FORMATS,
        verbose: false,
        useBarCodeDetectorIfSupported: true,
      });
      scannerInstanceRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 15,
          qrbox: computeQrbox,
          aspectRatio: 1.3333,
        },
        (decodedText) => {
          html5QrCode.pause(true);
          setScanning(false);
          if (onScan) {
            onScan(decodedText);
          }
        },
        () => {}
      );
      setScanning(true);

      const track = html5QrCode.getRunningTrackCameraCapabilities?.();
      if (track && typeof track.torchFeature === 'function') {
        const torch = track.torchFeature();
        if (torch?.isSupported?.()) {
          setTorchAvailable(true);
          streamRef.current = torch;
        }
      }
    } catch (err) {
      setError('No se pudo acceder a la cámara. Revisa los permisos del navegador.');
      setScanning(false);
    }
  };

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    try {
      await streamRef.current.apply(!torchOn);
      setTorchOn(!torchOn);
    } catch {}
  };

  const stopScanner = async () => {
    try {
      if (scannerInstanceRef.current) {
        await scannerInstanceRef.current.stop();
        scannerInstanceRef.current = null;
      }
    } catch {}
    setScanning(false);
    setTorchOn(false);
    setTorchAvailable(false);
  };

  useEffect(() => {
    return () => {
      if (scannerInstanceRef.current) {
        scannerInstanceRef.current.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="bg-black rounded-xl overflow-hidden">
      <div className="relative">
        <div id="barcode-reader" className="w-full aspect-[4/3]" ref={scannerRef} />

        {!scanning && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-white gap-4">
            <Camera className="h-12 w-12 text-emerald-400" />
            <p className="text-sm text-center px-6">Apunta al código de barras, DataMatrix o QR de la caja</p>
            <Button
              onClick={startScanner}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <ScanLine className="h-4 w-4 mr-2" />
              Activar cámara
            </Button>
          </div>
        )}

        {scanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="border-2 border-emerald-400 rounded-lg w-[80%] h-[30%] relative">
              <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-emerald-400 animate-pulse" />
            </div>
          </div>
        )}

        {torchAvailable && scanning && (
          <button
            onClick={toggleTorch}
            className="absolute bottom-3 right-3 h-10 w-10 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80 z-10"
          >
            {torchOn ? <FlashlightOff className="h-5 w-5" /> : <Flashlight className="h-5 w-5" />}
          </button>
        )}

        <button
          onClick={() => {
            stopScanner();
            if (onClose) onClose();
          }}
          className="absolute top-3 right-3 h-8 w-8 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80 z-10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border-t border-red-200 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm text-red-700">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={startScanner}
              className="mt-2"
            >
              Reintentar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}