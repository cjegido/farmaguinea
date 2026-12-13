import Icono from '@/components/icons/Icono';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';

export default function NearbySection({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="mb-6">
      <h2 className="font-semibold text-foreground flex items-center gap-2 mb-3">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-primary/10 border border-primary/25">
          <Icono nombre="pin" size={16} className="text-primary" />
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