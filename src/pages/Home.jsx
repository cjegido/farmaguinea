import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Search,
  Store,
  ShieldCheck,
  Clock,
  MapPin,
  Pill,
  ArrowRight,
  Heart,
} from 'lucide-react';

const features = [
  {
    icon: Search,
    title: 'Encuentra medicamentos',
    description: 'Busca por nombre, principio activo o codigo de barras en todas las farmacias.',
    color: 'bg-emerald-100 text-emerald-700',
  },
  {
    icon: MapPin,
    title: 'Farmacias cercanas',
    description: 'Localiza farmacias cerca de ti con precios, horarios y disponibilidad.',
    color: 'bg-blue-100 text-blue-700',
  },
  {
    icon: Clock,
    title: 'Disponible 24/7',
    description: 'Accede al catalogo y compara precios cuando lo necesites.',
    color: 'bg-amber-100 text-amber-700',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="bg-gradient-to-b from-emerald-600 to-emerald-500 text-white">
        <div className="max-w-lg mx-auto px-5 pt-12 pb-16">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
              <Heart className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Farmaguinea</h1>
              <p className="text-emerald-200 text-sm">Tu salud, nuestra prioridad</p>
            </div>
          </div>

          <p className="text-emerald-100 text-base leading-relaxed mb-8 max-w-sm">
            El marketplace de farmacias de Guinea. Encuentra medicamentos, compara precios
            y localiza farmacias cercanas.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/buscar" className="flex-1">
              <Button className="w-full bg-white text-emerald-700 hover:bg-emerald-50 h-12 text-base font-semibold shadow-lg">
                <Search className="h-5 w-5 mr-2" />
                Buscar Medicamentos
              </Button>
            </Link>
            <Link to="/registro-farmacia" className="flex-1">
              <Button className="w-full bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-400/30 h-12 text-base font-semibold">
                <Store className="h-5 w-5 mr-2" />
                Registrar Farmacia
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-lg mx-auto px-5 -mt-8">
        <div className="space-y-3">
          {features.map((feat, i) => (
            <Card key={i} className="border-0 shadow-md hover:shadow-lg transition-shadow">
              <CardContent className="p-4 flex items-start gap-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${feat.color}`}>
                  <feat.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-slate-800">{feat.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{feat.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-4 mb-6">
          <div className="text-center bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
            <Pill className="h-5 w-5 text-emerald-500 mx-auto mb-1.5" />
            <p className="text-lg font-bold text-slate-800">1000+</p>
            <p className="text-[10px] text-slate-500">Medicamentos</p>
          </div>
          <div className="text-center bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
            <Store className="h-5 w-5 text-emerald-500 mx-auto mb-1.5" />
            <p className="text-lg font-bold text-slate-800">50+</p>
            <p className="text-[10px] text-slate-500">Farmacias</p>
          </div>
          <div className="text-center bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
            <ShieldCheck className="h-5 w-5 text-emerald-500 mx-auto mb-1.5" />
            <p className="text-lg font-bold text-slate-800">100%</p>
            <p className="text-[10px] text-slate-500">Verificadas</p>
          </div>
        </div>

        {/* CTA */}
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-2xl p-5 mb-4 text-white">
          <h3 className="font-semibold text-lg">¿Eres dueño de una farmacia?</h3>
          <p className="text-emerald-100 text-sm mt-1 mb-4">
            Registrate gratis y comienza a gestionar tu stock en linea.
          </p>
          <Link to="/registro-farmacia">
            <Button className="bg-white text-emerald-700 hover:bg-emerald-50 font-semibold">
              Comenzar ahora
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}