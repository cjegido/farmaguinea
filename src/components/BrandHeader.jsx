import { Pill } from 'lucide-react';
import ProfileMenu from '@/components/ProfileMenu';

export default function BrandHeader({ subtitle = 'Tu farmacia a un clic' }) {
  return (
    <header className="flex items-center justify-between gap-4 pb-5 border-b border-border mb-8 lg:mb-14">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-md border border-primary/40 bg-primary/10 flex items-center justify-center">
          <Pill className="h-4 w-4 text-primary" />
        </div>
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold tracking-[-0.01em] text-foreground">FarmaGuinea</p>
          <p className="text-[11px] text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <ProfileMenu />
    </header>
  );
}