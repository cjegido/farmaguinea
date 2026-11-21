import { useEffect, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, CircleMarker, useMap, useMapEvents } from 'react-leaflet';
import { Button } from '@/components/ui/button';
import { LocateFixed, Loader2, MapPin } from '@/components/icons/IconosPanel';
import { cityCoords } from './registrationUtils';

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Recenter({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (typeof lat === 'number' && typeof lon === 'number') map.setView([lat, lon], 16);
  }, [lat, lon, map]);
  return null;
}

// Pin de la farmacia: se coloca tocando el mapa o con la ubicacion del dispositivo
export default function LocationPicker({ latitude, longitude, city, onChange }) {
  const hasPin = typeof latitude === 'number' && typeof longitude === 'number';
  const cityPoint = cityCoords(city);
  const center = hasPin
    ? [latitude, longitude]
    : cityPoint
      ? [cityPoint.lat, cityPoint.lon]
      : [3.75, 8.78];
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setError('Este dispositivo no permite obtener la ubicación.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChange({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      () => {
        setLocating(false);
        setError('No pudimos obtener tu ubicación. Toca el mapa para colocar el pin.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-lg border border-border">
        <MapContainer
          center={center}
          zoom={hasPin ? 16 : 12}
          scrollWheelZoom={false}
          style={{ height: '220px', width: '100%' }}
          className="z-0"
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
          <ClickHandler onPick={(lat, lon) => onChange({ latitude: lat, longitude: lon })} />
          <Recenter lat={latitude} lon={longitude} />
          {hasPin && (
            <CircleMarker
              center={[latitude, longitude]}
              radius={9}
              pathOptions={{ color: '#0a7553', fillColor: '#0a7553', fillOpacity: 1, weight: 3 }}
            />
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={useMyLocation} disabled={locating} className="h-9">
          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          Estoy en la farmacia, usar mi ubicación
        </Button>
        {hasPin && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            <MapPin className="h-3.5 w-3.5" /> Pin colocado
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {hasPin
          ? 'Puedes tocar otro punto del mapa para mover el pin.'
          : 'Toca el mapa en el lugar exacto de tu farmacia para colocar el pin.'}
      </p>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}