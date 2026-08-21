import { MapPin } from 'lucide-react';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';

export default function NearbySection({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="mb-6">
      <h2 className="font-semibold text-foreground flex items-center gap-2 mb-3">
        <MapPin className="h-4 w-4 text-teal-400" /> Cerca de ti
      </h2>
      <div className="space-y-3">
        {items.map(p => (
          <PharmacyListItem key={p.id} pharmacy={p} distanceKm={p._distanceKm} />
        ))}
      </div>
    </div>
  );
}