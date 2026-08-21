import { Pill } from 'lucide-react';

export default function BrandHeader({ subtitle = 'Tu farmacia a un clic' }) {
  return (
    <header className="flex items-center gap-2.5 mb-6">
      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-300 to-emerald-400 flex items-center justify-center shadow-lg shadow-teal-500/20">
        <Pill className="h-6 w-6 text-slate-900" />
      </div>
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">FarmaGuinea</h1>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </header>
  );
}