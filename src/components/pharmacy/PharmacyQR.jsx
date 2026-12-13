import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, QrCode, Copy, Check } from '@/components/icons/IconosPanel';
import { Button } from '@/components/ui/button';
import { LogoMark } from '@/components/Logo';

export function pharmacyPublicUrl(pharmacy) {
  return `${window.location.origin}/pharmacy/${pharmacy.id}`;
}

// QR que lleva a la ficha publica de la farmacia: para el mostrador, el escaparate o redes.
export default function PharmacyQR({ pharmacy }) {
  const [dataUrl, setDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const url = pharmacy ? pharmacyPublicUrl(pharmacy) : '';

  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { width: 640, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0f172a', light: '#ffffff' } })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [url]);

  if (!pharmacy) return null;

  const fileName = `qr-${(pharmacy.name || 'farmacia').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* sin portapapeles */ }
  };

  const print = () => {
    const name = String(pharmacy.name || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const w = window.open('', '_blank', 'width=600,height=800');
    if (!w) return;
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${name} · QR</title>
      <style>body{font-family:Inter,system-ui,sans-serif;text-align:center;padding:48px;color:#0f172a}
      h1{font-size:28px;margin:0 0 6px}p{color:#475569;margin:0 0 28px;font-size:16px}
      img{width:320px;height:320px}small{display:block;margin-top:24px;color:#047857;font-weight:600;font-size:15px}</style></head>
      <body><h1>${name}</h1><p>Escanea para ver nuestra ficha: dirección, horario y contacto</p>
      <img src="${dataUrl}" alt="QR"/><small>FarmaGuinea</small>
      <script>window.onload=()=>{window.print()}</script></body></html>`);
    w.document.close();
  };

  return (
    <div className="surface overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border px-5 py-3">
        <QrCode className="h-4 w-4 text-primary" />
        <p className="text-sm font-semibold text-foreground">Código QR de tu farmacia</p>
      </div>
      <div className="flex flex-col items-center gap-5 p-5">
        <div className="relative h-48 w-48 rounded-lg border border-border bg-white p-2">
          {dataUrl && <img src={dataUrl} alt={`QR de ${pharmacy.name}`} className="h-full w-full" />}
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md bg-white p-1">
            <LogoMark className="h-6 w-6" />
          </span>
        </div>
        <div className="w-full min-w-0">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Ponlo en el mostrador o en el escaparate. Al escanearlo, el cliente abre tu ficha
            con dirección, horario, teléfono y el mapa.
          </p>
          <p className="mt-2 truncate rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs text-muted-foreground">{url}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={print} disabled={!dataUrl}>
              <Printer className="h-4 w-4" /> Imprimir cartel
            </Button>
            <Button size="sm" variant="outline" asChild disabled={!dataUrl}>
              <a href={dataUrl} download={fileName}><Download className="h-4 w-4" /> Descargar PNG</a>
            </Button>
            <Button size="sm" variant="ghost" onClick={copy}>
              {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />} {copied ? 'Copiado' : 'Copiar enlace'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}