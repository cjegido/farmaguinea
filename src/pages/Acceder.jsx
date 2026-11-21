import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Logo from '@/components/Logo';
import { useAuth } from '@/lib/AuthContext';
import { apiErrorMessage } from '@/lib/apiError';

// Solo rutas internas como destino tras iniciar sesion
function safeNext(value) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

function PasswordInput({ value, onChange, autoComplete, id }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative mt-1">
      <Input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} className="pr-10" required minLength={8} />
      <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground">
        {show ? <Icono nombre="eye-off" size={18} /> : <Icono nombre="eye" size={18} />}
      </button>
    </div>
  );
}

const TITLES = {
  login: ['Inicia sesión', 'Accede a tus suscripciones y avisos, o al panel de tu farmacia.'],
  register: ['Crea tu cuenta', 'Gratis. Te enviaremos un código para confirmar tu correo.'],
  verify: ['Confirma tu correo', ''],
  forgot: ['Recupera tu contraseña', 'Te enviaremos un enlace para crear una nueva.'],
  forgotSent: ['Revisa tu correo', ''],
};

export default function Acceder() {
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const { isAuthenticated } = useAuth();
  const [mode, setMode] = useState(params.get('modo') === 'registro' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => { if (isAuthenticated) window.location.replace(next); }, [isAuthenticated, next]);

  const go = (m) => { setMode(m); setError(''); setInfo(''); };

  // Recarga para que toda la app arranque ya con la sesion
  const finish = async (token) => {
    if (token) base44.auth.setToken(token);
    if (name.trim()) await base44.auth.updateMe({ full_name: name.trim() }).catch(() => {});
    window.location.replace(next);
  };

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (err) { setError(apiErrorMessage(err)); } finally { setBusy(false); }
  };

  const login = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        const res = await base44.auth.loginViaEmailPassword(email.trim(), password);
        await finish(res?.access_token);
      } catch (err) {
        const msg = apiErrorMessage(err, '');
        // Cuenta creada pero sin confirmar: se reenvia el codigo
        if (/verif|confirm|otp/i.test(msg)) {
          await base44.auth.resendOtp(email.trim()).catch(() => {});
          go('verify');
          setInfo('Tu cuenta aún no está confirmada. Te hemos enviado un código nuevo.');
          return;
        }
        throw new Error(/invalid|incorrect|credential|password|not found/i.test(msg) || !msg
          ? 'Correo o contraseña incorrectos.'
          : msg);
      }
    });
  };

  const register = (e) => {
    e.preventDefault();
    if (password !== password2) { setError('Las contraseñas no coinciden.'); return; }
    run(async () => {
      await base44.auth.register({ email: email.trim(), password });
      go('verify');
    });
  };

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await base44.auth.verifyOtp({ email: email.trim(), otpCode: code.trim() });
      let token = res?.access_token;
      if (!token && password) token = (await base44.auth.loginViaEmailPassword(email.trim(), password))?.access_token;
      if (!token) { go('login'); setInfo('Correo confirmado. Ya puedes iniciar sesión.'); return; }
      await finish(token);
    });
  };

  const resend = () => run(async () => {
    await base44.auth.resendOtp(email.trim());
    setInfo('Te hemos enviado un código nuevo.');
  });

  const forgot = (e) => {
    e.preventDefault();
    run(async () => {
      await base44.auth.resetPasswordRequest(email.trim());
      go('forgotSent');
    });
  };

  const [title, subtitle] = TITLES[mode];

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-emerald-50/80 to-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 lg:px-8">
        <Link to="/" aria-label="FarmaGuinea, inicio"><Logo /></Link>
        <Link to={next} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <Icono nombre="left" size={18} /> Volver
        </Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:pt-12">
        <div className="w-full max-w-sm">
          <div className="rounded-xl border border-border bg-card p-6 shadow-lg shadow-emerald-900/5 sm:p-8">
            <h1 className="text-xl font-bold tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}

            {(mode === 'login' || mode === 'register') && (
              <div className="mt-5 grid grid-cols-2 rounded-lg bg-muted p-1 text-sm font-medium">
                {[['login', 'Iniciar sesión'], ['register', 'Crear cuenta']].map(([m, label]) => (
                  <button key={m} type="button" onClick={() => go(m)} className={`rounded-md py-1.5 transition ${mode === m ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                    {label}
                  </button>
                ))}
              </div>
            )}

            {info && <p className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{info}</p>}
            {error && <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

            {mode === 'login' && (
              <form onSubmit={login} className="mt-5 space-y-4">
                <div>
                  <Label htmlFor="email">Correo electrónico</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="mt-1" required autoFocus />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Contraseña</Label>
                    <button type="button" onClick={() => go('forgot')} className="text-xs font-medium text-primary hover:underline">¿La has olvidado?</button>
                  </div>
                  <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy && <Icono nombre="spinner" size={18} className="animate-spin" />} Iniciar sesión
                </Button>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={register} className="mt-5 space-y-4">
                <div>
                  <Label htmlFor="name">Nombre</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="mt-1" required autoFocus />
                </div>
                <div>
                  <Label htmlFor="email-r">Correo electrónico</Label>
                  <Input id="email-r" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="mt-1" required />
                </div>
                <div>
                  <Label htmlFor="password-r">Contraseña</Label>
                  <PasswordInput id="password-r" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
                  <p className="mt-1 text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
                </div>
                <div>
                  <Label htmlFor="password-r2">Repite la contraseña</Label>
                  <PasswordInput id="password-r2" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy && <Icono nombre="spinner" size={18} className="animate-spin" />} Crear cuenta
                </Button>
              </form>
            )}

            {mode === 'verify' && (
              <form onSubmit={verify} className="mt-5 space-y-4">
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Icono nombre="mail" size={18} className="mt-0.5 shrink-0 text-primary" />
                  <span>Hemos enviado un código a <strong className="text-foreground">{email}</strong>. Escríbelo aquí.</span>
                </p>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  className="h-12 text-center font-mono text-xl tracking-[0.5em]"
                  required
                  autoFocus
                />
                <Button type="submit" className="w-full" disabled={busy || code.length < 4}>
                  {busy && <Icono nombre="spinner" size={18} className="animate-spin" />} Confirmar
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  ¿No te ha llegado? Mira en spam o{' '}
                  <button type="button" onClick={resend} disabled={busy} className="font-medium text-primary hover:underline">envíalo de nuevo</button>
                </p>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={forgot} className="mt-5 space-y-4">
                <div>
                  <Label htmlFor="email-f">Correo electrónico</Label>
                  <Input id="email-f" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="mt-1" required autoFocus />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy && <Icono nombre="spinner" size={18} className="animate-spin" />} Enviar enlace
                </Button>
                <button type="button" onClick={() => go('login')} className="w-full text-center text-sm text-muted-foreground hover:text-foreground">Volver a iniciar sesión</button>
              </form>
            )}

            {mode === 'forgotSent' && (
              <div className="mt-5 space-y-4">
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Icono nombre="check-circle" size={18} className="mt-0.5 shrink-0 text-primary" />
                  <span>Si existe una cuenta con <strong className="text-foreground">{email}</strong>, recibirás un enlace para crear una contraseña nueva.</span>
                </p>
                <Button variant="outline" className="w-full" onClick={() => go('login')}>Volver a iniciar sesión</Button>
              </div>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            ¿Problemas para acceder?{' '}
            <button type="button" onClick={() => base44.auth.redirectToLogin(window.location.origin + next)} className="font-medium text-primary hover:underline">
              Usa la página de acceso alternativa
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}