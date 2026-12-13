import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { loadMedicinesByIds } from '@/lib/catalogo';
import { usePageMeta } from '@/lib/seo';

export default function MisListas() {
  const { user, isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const navigate = useNavigate();
  const [listas, setListas] = useState([]);
  const [medicinas, setMedicinas] = useState({});
  const [cargando, setCargando] = useState(true);

  usePageMeta({ title: 'Mis listas de medicamentos | FarmaGuinea' });

  useEffect(() => {
    if (isLoadingAuth) return;
    if (!isAuthenticated) { setCargando(false); return; }
    base44.entities.MedicineList.filter({ user_id: user.id })
      .then(async (rows) => {
        setListas(rows || []);
        const ids = [...new Set((rows || []).flatMap((l) => (l.medicines || []).map((m) => m.medicine_id)))].filter(Boolean);
        if (ids.length) setMedicinas(await loadMedicinesByIds(ids));
      })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, [isAuthenticated, isLoadingAuth, user]);

  const borrar = async (id) => {
    await base44.entities.MedicineList.delete(id).catch(() => {});
    setListas((prev) => prev.filter((l) => l.id !== id));
  };

  if (isLoadingAuth || cargando) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 text-center">
        <Icono nombre="list" size={32} className="mx-auto text-muted-foreground/60" />
        <p className="mt-3 font-semibold text-foreground">Inicia sesión para guardar tus listas</p>
        <p className="mt-1 text-sm text-muted-foreground">Guarda una receta completa y compruébala en cualquier farmacia.</p>
        <button
          type="button"
          onClick={() => navigateToLogin()}
          className="mt-4 h-12 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
        >
          Iniciar sesión
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-4">
      <h1 className="text-xl font-bold tracking-tight text-foreground">Mis listas</h1>
      <p className="mt-1 text-sm text-muted-foreground">Recetas y listas que has guardado.</p>

      {listas.length === 0 ? (
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">Todavía no tienes listas guardadas.</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-4 h-12 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            Buscar medicamentos
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {listas.map((l) => (
            <div key={l.id} className="surface p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-foreground">{l.name}</p>
                <button type="button" onClick={() => borrar(l.id)} aria-label="Eliminar lista" className="p-1 text-muted-foreground">
                  <Icono nombre="trash" size={18} />
                </button>
              </div>
              <ul className="mt-2 divide-y divide-border">
                {(l.medicines || []).map((m) => {
                  const med = medicinas[m.medicine_id];
                  return (
                    <li key={`${l.id}-${m.medicine_id}`}>
                      <Link
                        to={med ? `/medicamento/${med.id}` : '/'}
                        className="flex min-h-12 items-center justify-between gap-2 py-2 text-sm text-foreground"
                      >
                        <span className="min-w-0 truncate">{med?.name || m.medicine_name}</span>
                        <Icono nombre="caret-right" size={18} className="shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}