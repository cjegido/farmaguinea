import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Navigation } from 'lucide-react';

export default function PharmacyMap({ pharmacy, userLocation }) {
  if (!pharmacy || typeof pharmacy.latitude !== 'number' || typeof pharmacy.longitude !== 'number') {
    return (
      <div className="glow-card rounded-2xl p-4 text-center">
        <p className="text-sm text-muted-foreground">Esta farmacia no tiene coordenadas para mostrar el mapa.</p>
      </div>
    );
  }

  const center = [pharmacy.latitude, pharmacy.longitude];
  const hasUser = userLocation && typeof userLocation.lat === 'number';

  const routeUrl = hasUser
    ? `https://www.openstreetmap.org/directions?from=${userLocation.lat},${userLocation.lon}&to=${pharmacy.latitude},${pharmacy.longitude}`
    : `https://www.openstreetmap.org/?mlat=${pharmacy.latitude}&mlon=${pharmacy.longitude}#map=16/${pharmacy.latitude}/${pharmacy.longitude}`;

  return (
    <div className="glow-card rounded-2xl overflow-hidden">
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
          className="inline-flex items-center gap-2 text-sm text-teal-300 font-medium hover:text-teal-200"
        >
          <Navigation className="h-4 w-4" /> Cómo llegar {hasUser ? '(a pie / vehículo)' : ''}
        </a>
      </div>
    </div>
  );
}