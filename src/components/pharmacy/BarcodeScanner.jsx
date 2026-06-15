import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { ScanLine, X, Camera, AlertTriangle } from 'lucide-react';

export default function BarcodeScanner({ onScan, onClose }) {
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef(null);
  const scannerInstanceRef = useRef(null);

  const startScanner = async () => {
    setError(null);
    try {
      const html5QrCode = new Html5Qrcode('barcode-reader');
      scannerInstanceRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 150 },
          aspectRatio: 1.0,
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
    } catch (err) {
      setError('No se pudo acceder a la camara. Verifica los permisos.');
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    try {
      if (scannerInstanceRef.current) {
        await scannerInstanceRef.current.stop();
        scannerInstanceRef.current = null;
      }
    } catch {}
    setScanning(false);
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
            <p className="text-sm text-center px-6">Apunta al codigo de barras del medicamento</p>
            <Button
              onClick={startScanner}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <ScanLine className="h-4 w-4 mr-2" />
              Activar Camara
            </Button>
          </div>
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