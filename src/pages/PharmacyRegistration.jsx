import RegistrationForm from '@/components/pharmacy/RegistrationForm';
import { Store } from 'lucide-react';

export default function PharmacyRegistration() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Store className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Registra tu Farmacia</h1>
          <p className="text-sm text-slate-500 mt-1">
            Forma parte de la red de farmacias de Farmaguinea
          </p>
        </div>

        <RegistrationForm />
      </div>
    </div>
  );
}