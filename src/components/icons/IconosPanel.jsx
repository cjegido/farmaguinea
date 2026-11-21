import { ICONO } from '@/components/icons/Icono';

// Los paneles de farmacia y administracion se escribieron con nombres de Lucide.
// Cada nombre de aqui dibuja el mismo icono de Phosphor en duotone, con el
// tamano por defecto de antes (24 px), para no mover ninguna medida ajustada.
function iconoPanel(clave) {
  return function IconoPanel({ size = 24, weight = 'duotone', ...rest }) {
    const Componente = ICONO[clave];
    return <Componente size={size} weight={weight} {...rest} />;
  };
}

export const ArrowDownToLine = iconoPanel('arrow-down');
export const ArrowUpFromLine = iconoPanel('arrow-up');
export const History = iconoPanel('history');
export const Wifi = iconoPanel('wifi');
export const WifiOff = iconoPanel('wifi-off');
export const CloudUpload = iconoPanel('cloud-up');
export const CloudOff = iconoPanel('cloud-off');
export const Loader2 = iconoPanel('spinner');
export const RefreshCw = iconoPanel('refresh');

export const Store = iconoPanel('store');
export const User = iconoPanel('user');
export const UserRound = iconoPanel('user');
export const UserCheck = iconoPanel('user-check');
export const Phone = iconoPanel('phone');
export const MessageCircle = iconoPanel('chat');
export const Mail = iconoPanel('mail');
export const MapPin = iconoPanel('pin');
export const Navigation = iconoPanel('navigation');
export const LocateFixed = iconoPanel('locate');
export const Building2 = iconoPanel('building');
export const Landmark = iconoPanel('landmark');
export const ExternalLink = iconoPanel('external');
export const Link2 = iconoPanel('link');
export const Globe = iconoPanel('globe');

export const FileText = iconoPanel('file');
export const FileSpreadsheet = iconoPanel('spreadsheet');
export const ImagePlus = iconoPanel('image');
export const ImageIcon = iconoPanel('image');
export const Image = iconoPanel('image');
export const QrCode = iconoPanel('qr');
export const ScanLine = iconoPanel('scan');
export const Camera = iconoPanel('camera');
export const Flashlight = iconoPanel('flashlight');
// Linterna encendida: mismo icono en trazo simple, para que el boton cambie al tocarlo.
export const FlashlightOff = (props) => <Flashlight {...props} weight="regular" />;
export const Keyboard = iconoPanel('keyboard');
export const Printer = iconoPanel('printer');
export const Download = iconoPanel('download');
export const Upload = iconoPanel('upload');
export const Copy = iconoPanel('copy');
export const CopyCheck = iconoPanel('copy-check');
export const GitMerge = iconoPanel('merge');

export const Package = iconoPanel('package');
export const PackageX = iconoPanel('package-x');
export const PackageCheck = iconoPanel('package-check');
export const Boxes = iconoPanel('boxes');
export const Pill = iconoPanel('pill');
export const ListChecks = iconoPanel('list');
export const Stethoscope = iconoPanel('stethoscope');
export const HeartPulse = iconoPanel('heartbeat');

export const Clock = iconoPanel('clock');
export const Clock3 = iconoPanel('clock');
export const CalendarClock = iconoPanel('calendar');
export const MoonStar = iconoPanel('moon');
export const HistoryClock = iconoPanel('history');

export const Check = iconoPanel('check');
export const CheckCheck = iconoPanel('checks');
export const CheckCircle2 = iconoPanel('check-circle');
export const X = iconoPanel('close');
export const XCircle = iconoPanel('x-circle');
export const AlertTriangle = iconoPanel('warning');
export const AlertCircle = iconoPanel('alert-circle');
export const CircleAlert = iconoPanel('alert-circle');
export const Info = iconoPanel('info');
export const Ban = iconoPanel('ban');
export const ShieldCheck = iconoPanel('shield');
export const Shield = iconoPanel('shield');
export const BadgeCheck = iconoPanel('verified');
export const Plus = iconoPanel('plus');
export const Minus = iconoPanel('minus');
export const Pencil = iconoPanel('pencil');
export const Trash2 = iconoPanel('trash');
export const Save = iconoPanel('save');
export const RotateCcw = iconoPanel('reset');
export const Search = iconoPanel('search');
export const ArrowLeft = iconoPanel('left');
export const ArrowRight = iconoPanel('right');
export const Eye = iconoPanel('eye');
export const EyeOff = iconoPanel('eye-off');
export const Sparkles = iconoPanel('sparkle');
export const Wand2 = iconoPanel('wand');
export const Bell = iconoPanel('bell');
export const BellRing = iconoPanel('bell-ring');
export const TrendingUp = iconoPanel('trend');
export const MousePointerClick = iconoPanel('click');
export const Brain = iconoPanel('brain');
export const Database = iconoPanel('database');
export const Inbox = iconoPanel('inbox');
export const Megaphone = iconoPanel('megaphone');
export const LayoutDashboard = iconoPanel('dashboard');
export const Settings = iconoPanel('settings');
export const BarChart3 = iconoPanel('chart');