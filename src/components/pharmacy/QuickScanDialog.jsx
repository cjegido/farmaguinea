import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import BarcodeScanner from '@/components/pharmacy/BarcodeScanner';
import StockForm from '@/components/pharmacy/StockForm';
import { ScanLine, CheckCircle2 } from '@/components/icons/IconosPanel';

export default function QuickScanDialog({ pharmacyId, medicines = [], onSaved, trigger }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('scan'); // 'scan' | 'form'
  const [barcode, setBarcode] = useState('');

  const handleScan = (code) => {
    setBarcode(code);
    setPhase('form');
  };

  const handleSaved = () => {
    setOpen(false);
    setPhase('scan');
    setBarcode('');
    onSaved?.();
  };

  const handleOpenChange = (v) => {
    setOpen(v);
    if (!v) {
      setPhase('scan');
      setBarcode('');
    }
  };

  return (
    <>
      <div onClick={() => { setPhase('scan'); setOpen(true); }}>{trigger}</div>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-primary" />
              {phase === 'scan' ? 'Escanear medicamento' : 'Completar datos del stock'}
            </DialogTitle>
          </DialogHeader>
          {phase === 'scan' ? (
            <div className="space-y-3">
              <BarcodeScanner onScan={handleScan} onClose={() => setOpen(false)} />
              <button
                onClick={() => { setPhase('form'); }}
                className="w-full text-center text-sm text-primary hover:underline py-1"
              >
                Omitir escaneo y rellenar manualmente
              </button>
            </div>
          ) : (
            <>
              {barcode && (
                <div className="flex items-center gap-2 text-sm text-primary bg-primary/10 border border-primary/25 rounded-lg px-3 py-2 mb-2">
                  <CheckCircle2 className="h-4 w-4" /> Código leído: <span className="font-mono">{barcode}</span>
                </div>
              )}
              <StockForm
                pharmacyId={pharmacyId}
                initialBarcode={barcode}
                onSaved={handleSaved}
                onCancel={() => handleOpenChange(false)}
                medicines={medicines}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}