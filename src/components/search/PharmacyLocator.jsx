import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  MapPin,
  Clock,
  Phone,
  Store,
  Navigation,
  Globe,
  ShieldCheck,
} from '@/components/icons/IconosPanel';

const haversine = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const getDistanceLabel = (km) => {
  if (km === null || km === undefined) return null;
  if (km < 1) return `${(km * 1000).toFixed(0)} m`;
  return `${km.toFixed(1)} km`;
};

export default function PharmacyLocator({ pharmacies, loading }) {
  const [userLocation, setUserLocation] = useState(null);
  const [locatingUser, setLocatingUser] = useState(true);
  const [sortedPharmacies, setSortedPharmacies] = useState([]);

  useEffect(() => {
    detectUserLocation();
  }, []);

  useEffect(() => {
    if (!userLocation || pharmacies.length === 0) {
      setSortedPharmacies(pharmacies);
      return;
    }

    const sorted = [...pharmacies].map((ph) => {
      let score = 0;
      const uc = (userLocation.city || '').toLowerCase();
      const phCity = (ph.city || '').toLowerCase();

      if (phCity && uc && phCity === uc) score = 3;
      else if (phCity && uc && (phCity.includes(uc) || uc.includes(phCity))) score = 2;

      let distance = null;
      if (userLocation.lat && userLocation.lng && ph.latitude && ph.longitude) {
        distance = haversine(userLocation.lat, userLocation.lng, ph.latitude, ph.longitude);
      }

      return { ...ph, score, distance };
    });

    sorted.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.distance !== null && b.distance !== null) return a.distance - b.distance;
      if (a.distance !== null) return -1;
      if (b.distance !== null) return 1;
      return 0;
    });

    setSortedPharmacies(sorted);
  }, [userLocation, pharmacies]);

  const detectUserLocation = async () => {
    setLocatingUser(true);
    try {
      const res = await fetch('https://ipapi.co/json/');
      const data = await res.json();
      setUserLocation({
        city: data.city || '',
        region: data.region || '',
        country: data.country_name || '',
        lat: data.latitude || 0,
        lng: data.longitude || 0,
      });
    } catch {
      setUserLocation({ city: '', region: '', country: '', lat: 0, lng: 0 });
    }
    setLocatingUser(false);
  };

  if (loading || locatingUser) {
    return (
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">
          {locatingUser ? 'Detectando tu ubicacion...' : 'Cargando farmacias...'}
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Location banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mb-5 flex items-center gap-3">
        <div className="w-9 h-9 bg-emerald-200 rounded-full flex items-center justify-center shrink-0">
          <Navigation className="h-4 w-4 text-emerald-700" />
        </div>
        <div>
          <p className="text-sm font-medium text-emerald-800">
            {userLocation?.city
              ? `Farmacias cerca de ${userLocation.city}`
              : 'Farmacias disponibles'}
          </p>
          <p className="text-xs text-emerald-600">
            {userLocation?.city
              ? `${sortedPharmacies.length} farmacia${sortedPharmacies.length !== 1 ? 's' : ''} encontrada${sortedPharmacies.length !== 1 ? 's' : ''}`
              : 'Ordenadas por ubicacion'}
          </p>
        </div>
        {userLocation?.city && (
          <Badge className="ml-auto bg-emerald-200 text-emerald-800 text-[10px] border-0">
            <Globe className="h-3 w-3 mr-1" />
            IP: {userLocation.city}
          </Badge>
        )}
      </div>

      {sortedPharmacies.length === 0 ? (
        <div className="text-center py-12">
          <Store className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 font-medium">No hay farmacias registradas</p>
          <p className="text-sm text-slate-500 mt-1">
            Las farmacias apareceran aqui cuando se registren
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedPharmacies.map((ph) => (
            <Card
              key={ph.id}
              className={`overflow-hidden border-slate-200 hover:shadow-md transition-shadow ${
                ph.score >= 3 ? 'ring-1 ring-emerald-300' : ''
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      ph.score >= 3 ? 'bg-emerald-100' : 'bg-slate-100'
                    }`}
                  >
                    <Store
                      className={`h-5 w-5 ${
                        ph.score >= 3 ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm text-slate-800">{ph.name}</h3>
                      {ph.distance !== null && (
                        <Badge className="text-[10px] bg-emerald-100 text-emerald-700 border-0">
                          <Navigation className="h-3 w-3 mr-0.5" />
                          {getDistanceLabel(ph.distance)}
                        </Badge>
                      )}
                      {ph.score >= 3 && (
                        <Badge className="text-[10px] bg-emerald-600 text-white border-0">
                          En tu ciudad
                        </Badge>
                      )}
                      {ph.is_24h && (
                        <Badge className="text-[10px] bg-amber-100 text-amber-700 border-0">
                          <Clock className="h-3 w-3 mr-0.5" />
                          24h
                        </Badge>
                      )}
                      {ph.verified && (
                        <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
                      )}
                    </div>

                    {ph.address && (
                      <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {ph.address}
                        {ph.city ? `, ${ph.city}` : ''}
                      </p>
                    )}

                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      {ph.phone && (
                        <a
                          href={`tel:${ph.phone}`}
                          className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                        >
                          <Phone className="h-3 w-3" />
                          {ph.phone}
                        </a>
                      )}
                      {ph.opening_hours && !ph.is_24h && (
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {ph.opening_hours.length > 60
                            ? ph.opening_hours.slice(0, 60) + '...'
                            : ph.opening_hours}
                        </span>
                      )}
                    </div>

                    {ph.description && (
                      <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">
                        {ph.description}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}