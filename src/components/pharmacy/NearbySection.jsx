import { MapPin } from 'lucide-react';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';

export default function NearbySection({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="mb-6">
      <h2 className="rotulo mb-1">Cerca de ti</h2>
      <div>
        {items.map(p => (
          <PharmacyListItem key={p.id} pharmacy={p} distanceKm={p._distanceKm} />
        ))}
      </div>
    </div>
  );
}