import { MapPin } from 'lucide-react';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';

export default function NearbySection({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="mb-6">
      <h2 className="font-semibold text-foreground flex items-center gap-2 mb-3">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-teal-400/15 border border-teal-400/30">
          <MapPin className="h-3.5 w-3.5 text-teal-300" />
        </span>
        Cerca de ti
      </h2>
      <div className="space-y-3">
        {items.map(p => (
          <PharmacyListItem key={p.id} pharmacy={p} distanceKm={p._distanceKm} />
        ))}
      </div>
    </div>
  );
}