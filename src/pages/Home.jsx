import { useAuth } from '@/lib/AuthContext';
import { Pill } from 'lucide-react';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Pill className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-3">
          Farmaguinea
        </h1>
        <p className="text-slate-500 leading-relaxed">
          Empecemos de nuevo. Dime qué quieres construir y lo creo desde aqui.
        </p>
        {user && (
          <p className="mt-4 text-xs text-slate-400">
            Sesion: {user.email}
          </p>
        )}
      </div>
    </div>
  );
}