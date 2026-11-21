import { useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Navigation, MapPin } from '@/components/icons/IconosPanel';

export default function PharmacyMap({ pharmacy, userLocation }) {
  const [abierto, setAbierto] = useState(false);

  if (!pharmacy || typeof pharmacy.latitude !== 'number' || typeof pharmacy.longitude !== 'number') {
    return (
      <div className="panel p-5 text-center">
        <p className="text-sm leading-relaxed text-muted-foreground">Esta farmacia no tiene coordenadas para mostrar el mapa.</p>
      </div>
    );
  }

  const center = [pharmacy.latitude, pharmacy.longitude];
  const hasUser = userLocation && typeof userLocation.lat === 'number';

  const routeUrl = hasUser
    ? `https://www.openstreetmap.org/directions?from=${userLocation.lat},${userLocation.lon}&to=${pharmacy.latitude},${pharmacy.longitude}`
    : `https://www.openstreetmap.org/?mlat=${pharmacy.latitude}&mlon=${pharmacy.longitude}#map=16/${pharmacy.latitude}/${pharmacy.longitude}`;

  // El mapa (y sus teselas) solo se descargan si el visitante lo abre.
  if (!abierto) {
    return (
      <div className="panel p-4">
        <p className="text-sm font-semibold text-foreground">Mapa y cómo llegar</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {[pharmacy.address, pharmacy.street, pharmacy.city].filter(Boolean).join(', ')}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">El mapa se carga solo si lo abres, para ahorrar datos.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAbierto(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
          >
            <MapPin className="h-3.5 w-3.5" /> Ver mapa
          </button>
          <a
            href={routeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-xs font-semibold text-foreground"
          >
            <Navigation className="h-3.5 w-3.5" /> Cómo llegar
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="panel overflow-hidden">
      <MapContainer center={center} zoom={15} scrollWheelZoom={false} style={{ height: '220px', width: '100%' }} className="z-0">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap'
        />
        <Marker position={center}>
          <Popup>{pharmacy.name}</Popup>
        </Marker>
      </MapContainer>
      <div className="p-3">
        <a
          href={routeUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-opacity hover:opacity-80"
        >
          <Navigation className="h-4 w-4" /> Cómo llegar {hasUser ? '(a pie / vehículo)' : ''}
        </a>
      </div>
    </div>
  );
}