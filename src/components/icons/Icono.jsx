import {
  ArrowCounterClockwise, ArrowLeft, ArrowLineDown, ArrowLineUp, ArrowRight, ArrowSquareOut,
  ArrowsClockwise, ArrowsDownUp, Baby, Bank, Bell, BellRinging, Brain, Buildings, CalendarBlank,
  Camera, CaretDown, CaretLeft, CaretRight, ChartBar, ChatCircle, Check, CheckCircle, Checks,
  CircleNotch, Clock, ClockCounterClockwise, CloudArrowUp, CloudSlash, Confetti, Copy, Cross,
  Crosshair, CursorClick, Database, DeviceMobile, DotsThreeVertical, DownloadSimple, Drop,
  EnvelopeSimple, Eye, EyeSlash, FileText, FileXls, Flask, Flashlight, FloppyDisk, FolderOpen,
  Gear, GenderFemale, Gift, GitMerge, Globe, Heartbeat, House, Image, Info, Jar, Keyboard, LinkSimple,
  ListChecks, Lock, MagicWand, MagnifyingGlass, MapPin, Megaphone, Minus, Moon, NavigationArrow,
  Package, PencilSimple, Phone, PhoneCall, Pill, Plus, Prescription, Printer, Prohibit, Pulse,
  QrCode, Scan, Scales, SealCheck, ShareNetwork, ShieldCheck, ShieldPlus, Signpost, SignOut,
  SlidersHorizontal, Sparkle, SquaresFour, Stack, Stethoscope, Storefront, Syringe, TestTube,
  Thermometer,
  Trash, Tray, TrendUp, Truck, UploadSimple, UserCheck, UserCircle, Users, Virus, Wallet, Warning,
  WarningCircle, WhatsappLogo, WifiHigh, WifiSlash, X, XCircle,
  } from '@phosphor-icons/react';

// Un solo estilo en toda la app: duotone (trazo del color del tema y relleno al 20 %).
function duotone(Componente) {
  return function IconoDuotone({ size = '1em', weight = 'duotone', ...rest }) {
    return <Componente size={size} weight={weight} {...rest} />;
  };
}

// Phosphor no tiene mosquito: SVG propio con el mismo trazo y relleno suave.
function Mosquito({ size = '1em', color = 'currentColor', ...rest }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true" {...rest}>
      <g fill={color} opacity="0.2">
        <ellipse cx="16" cy="19.5" rx="3.1" ry="6.6" />
        <ellipse cx="10.6" cy="13" rx="4.8" ry="2.6" transform="rotate(-26 10.6 13)" />
        <ellipse cx="21.4" cy="13" rx="4.8" ry="2.6" transform="rotate(26 21.4 13)" />
      </g>
      <g stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="16" cy="19.5" rx="3.1" ry="6.6" />
        <circle cx="16" cy="9.4" r="2" />
        <path d="M16 7.4V4.2" />
        <path d="M14.7 6.7 12.6 4.9M17.3 6.7 19.4 4.9" />
        <path d="M10.6 13c-1.9-1.4-3.6-1.7-5.4-1.2M21.4 13c1.9-1.4 3.6-1.7 5.4-1.2" />
        <path d="M13.3 24.6c-1.3 1.2-2.1 2.5-2.4 4M18.7 24.6c1.3 1.2 2.1 2.5 2.4 4" />
        <path d="M13.1 18.6 8.6 20.4M18.9 18.6 23.4 20.4" />
        <path d="M13.3 21.4 9.2 24.4M18.7 21.4 22.8 24.4" />
      </g>
    </svg>
  );
}

export const ICONO = {
  mosquito: Mosquito,
  thermometer: duotone(Thermometer),
  baby: duotone(Baby),
  pill: duotone(Pill),
  drop: duotone(Drop),
  heartbeat: duotone(Heartbeat),
  moon: duotone(Moon),
  testtube: duotone(TestTube),
  female: duotone(GenderFemale),
  virus: duotone(Virus),
  jar: duotone(Jar),
  cross: duotone(Cross),
  flask: duotone(Flask),
  stethoscope: duotone(Stethoscope),
  syringe: duotone(Syringe),
  scales: duotone(Scales),
  'shield-plus': duotone(ShieldPlus),
  shield: duotone(ShieldCheck),
  chat: duotone(ChatCircle),
  truck: duotone(Truck),
  activity: duotone(Pulse),
  info: duotone(Info),
  warning: duotone(Warning),
  search: duotone(MagnifyingGlass),
  phone: duotone(Phone),
  'phone-call': duotone(PhoneCall),
  route: duotone(Signpost),
  share: duotone(ShareNetwork),
  house: duotone(House),
  user: duotone(UserCircle),
  bell: duotone(Bell),
  'bell-ring': duotone(BellRinging),
  clock: duotone(Clock),
  close: duotone(X),
  prescription: duotone(Prescription),
  file: duotone(FileText),
  list: duotone(ListChecks),
  package: duotone(Package),
  store: duotone(Storefront),
  wallet: duotone(Wallet),
  lock: duotone(Lock),
  check: duotone(Check),
  checks: duotone(Checks),
  plus: duotone(Plus),
  verified: duotone(SealCheck),
  left: duotone(ArrowLeft),
  right: duotone(ArrowRight),
  sort: duotone(ArrowsDownUp),
  filter: duotone(SlidersHorizontal),
  caret: duotone(CaretDown),
  'caret-right': duotone(CaretRight),
  logout: duotone(SignOut),
  pin: duotone(MapPin),
  eye: duotone(Eye),
  'eye-off': duotone(EyeSlash),
  spinner: duotone(CircleNotch),
  mail: duotone(EnvelopeSimple),
  'check-circle': duotone(CheckCircle),
  'x-circle': duotone(XCircle),
  trend: duotone(TrendUp),
  users: duotone(Users),
  trash: duotone(Trash),
  download: duotone(DownloadSimple),
  sparkle: duotone(Sparkle),
  gift: duotone(Gift),
  device: duotone(DeviceMobile),
  save: duotone(FloppyDisk),
  folder: duotone(FolderOpen),
  'cloud-off': duotone(CloudSlash),
  refresh: duotone(ArrowsClockwise),
  'cloud-up': duotone(CloudArrowUp),
  crosshair: duotone(Crosshair),
  party: duotone(Confetti),
  dots: duotone(DotsThreeVertical),
  'caret-left': duotone(CaretLeft),
  whatsapp: ({ size = '1em', ...rest }) => <WhatsappLogo size={size} weight="fill" {...rest} />,

  // Claves usadas por los paneles de farmacia y administracion
  'arrow-down': duotone(ArrowLineDown),
  'arrow-up': duotone(ArrowLineUp),
  history: duotone(ClockCounterClockwise),
  wifi: duotone(WifiHigh),
  'wifi-off': duotone(WifiSlash),
  upload: duotone(UploadSimple),
  wand: duotone(MagicWand),
  printer: duotone(Printer),
  qr: duotone(QrCode),
  copy: duotone(Copy),
  scan: duotone(Scan),
  camera: duotone(Camera),
  flashlight: duotone(Flashlight),
  'flashlight-off': duotone(Flashlight),
  navigation: duotone(NavigationArrow),
  'alert-circle': duotone(WarningCircle),
  locate: duotone(Crosshair),
  building: duotone(Buildings),
  landmark: duotone(Bank),
  image: duotone(Image),
  pencil: duotone(PencilSimple),
  minus: duotone(Minus),
  calendar: duotone(CalendarBlank),
  'package-x': duotone(XCircle),
  'package-check': duotone(CheckCircle),
  keyboard: duotone(Keyboard),
  boxes: duotone(Stack),
  ban: duotone(Prohibit),
  spreadsheet: duotone(FileXls),
  inbox: duotone(Tray),
  brain: duotone(Brain),
  database: duotone(Database),
  'user-check': duotone(UserCheck),
  'copy-check': duotone(Copy),
  merge: duotone(GitMerge),
  reset: duotone(ArrowCounterClockwise),
  link: duotone(LinkSimple),
  click: duotone(CursorClick),
  megaphone: duotone(Megaphone),
  dashboard: duotone(SquaresFour),
  settings: duotone(Gear),
  chart: duotone(ChartBar),
  external: duotone(ArrowSquareOut),
  globe: duotone(Globe),
};

export function icono(clave) {
  return ICONO[clave] || ICONO.info;
}

// Cuadradito de 44 px con radio de 12 px: fondo suave del grupo, icono de 26 px.
const TILES = {
  dolencia: 'icono-tile icono-dolencia',
  categoria: 'icono-tile icono-categoria',
  servicio: 'icono-tile icono-servicio',
  guardia: 'icono-tile icono-guardia',
};

export function IconoTile({ grupo = 'categoria', nombre, size = 26, className = '' }) {
  const Componente = icono(nombre);
  return (
    <span className={`${TILES[grupo] || TILES.categoria} ${className}`}>
      <Componente size={size} />
    </span>
  );
}

export default function Icono({ nombre, size = 26, ...rest }) {
  const Componente = icono(nombre);
  return <Componente size={size} {...rest} />;
}