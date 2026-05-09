import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, MapPin, Search, FileText, Heart, Shield, Sparkles, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";

const slides = [
  {
    id: 1,
    emoji: "💊",
    color: "from-emerald-400 to-emerald-600",
    bgColor: "from-emerald-50 to-white",
    title: "Encuentra\ntu farmacia",
    description: "Localiza farmacias abiertas cerca de ti en tiempo real. Llama o ve directamente desde la app.",
    icon: MapPin,
  },
  {
    id: 2,
    emoji: "🔍",
    color: "from-blue-400 to-blue-600",
    bgColor: "from-blue-50 to-white",
    title: "Consulta\nprecios al instante",
    description: "Busca cualquier medicamento, compara precios entre farmacias y ahorra tiempo y dinero.",
    icon: Search,
  },
  {
    id: 3,
    emoji: "📋",
    color: "from-purple-400 to-purple-600",
    bgColor: "from-purple-50 to-white",
    title: "Tu historial\nmédico siempre contigo",
    description: "Guarda tus recetas, medicamentos habituales y consulta tu historial clínico cuando lo necesites.",
    icon: FileText,
    comingSoon: true
  }
];

// Pantalla de permiso de ubicación
const LocationPermissionScreen = ({ onAllow, onSkip }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="flex flex-col items-center justify-center flex-1 px-8 text-center"
  >
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
      className="w-28 h-28 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-2xl mb-8"
    >
      <Navigation className="w-14 h-14 text-white" />
    </motion.div>

    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.3 }}
    >
      <h2 className="text-2xl font-bold text-gray-900 mb-3">
        ¿Podemos acceder a tu ubicación?
      </h2>
      <p className="text-gray-500 leading-relaxed mb-2">
        Para mostrarte las farmacias más cercanas y facilitarte las indicaciones de ruta.
      </p>
      <p className="text-xs text-gray-400 mb-10">
        Solo se usa mientras la app está activa. Nunca se comparte.
      </p>
    </motion.div>

    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.4 }}
      className="w-full space-y-3"
    >
      <Button
        onClick={onAllow}
        className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold py-4 rounded-xl shadow-lg text-base"
      >
        <MapPin className="w-5 h-5 mr-2" />
        Permitir ubicación
      </Button>
      <Button
        onClick={onSkip}
        variant="ghost"
        className="w-full text-gray-400 hover:text-gray-600 text-sm"
      >
        Ahora no
      </Button>
    </motion.div>
  </motion.div>
);

export default function OnboardingPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showLocationScreen, setShowLocationScreen] = useState(false);
  const navigate = useNavigate();

  // Si ya completó el onboarding, redirigir directamente a Farmacias
  useEffect(() => {
    if (localStorage.getItem('farmaguinea_onboarding_done') === 'true') {
      navigate(createPageUrl("Farmacias"), { replace: true });
    }
  }, []);

  const goToApp = () => {
    localStorage.setItem('farmaguinea_onboarding_done', 'true');
    navigate(createPageUrl("Farmacias"));
  };

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      setShowLocationScreen(true);
    }
  };

  const handleAllowLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          localStorage.setItem('farmaguinea_location', JSON.stringify({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          }));
          goToApp();
        },
        () => goToApp()
      );
    } else {
      goToApp();
    }
  };

  const slide = slides[currentSlide];

  if (showLocationScreen) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white flex flex-col">
        <div className="flex items-center justify-between p-5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">Farmaguinea</span>
          </div>
        </div>
        <LocationPermissionScreen onAllow={handleAllowLocation} onSkip={goToApp} />
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br ${slide.bgColor} flex flex-col transition-all duration-500`}>
      {/* Header */}
      <div className="flex items-center justify-between p-5">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-gray-900">Farmaguinea</span>
        </div>
        <button
          onClick={goToApp}
          className="text-sm text-gray-400 hover:text-gray-600 font-medium"
        >
          Omitir
        </button>
      </div>

      {/* Slide content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="flex flex-col items-center text-center"
          >
            {/* Big emoji icon */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 200, damping: 15 }}
              className={`w-32 h-32 bg-gradient-to-br ${slide.color} rounded-3xl flex items-center justify-center shadow-2xl mb-10`}
            >
              <span className="text-6xl">{slide.emoji}</span>
            </motion.div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-3xl font-extrabold text-gray-900 mb-4 leading-tight whitespace-pre-line"
            >
              {slide.title}
            </motion.h2>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-gray-500 text-base leading-relaxed max-w-xs"
            >
              {slide.description}
            </motion.p>

            {slide.comingSoon && (
              <motion.span
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-4 bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-medium"
              >
                Próximamente
              </motion.span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom: dots + button */}
      <div className="p-8 space-y-6">
        {/* Dot indicators */}
        <div className="flex justify-center gap-2">
          {slides.map((_, i) => (
            <motion.button
              key={i}
              onClick={() => setCurrentSlide(i)}
              animate={{ width: i === currentSlide ? 28 : 8 }}
              transition={{ duration: 0.3 }}
              className={`h-2 rounded-full transition-colors duration-300 ${
                i === currentSlide ? 'bg-emerald-500' : 'bg-gray-300'
              }`}
            />
          ))}
        </div>

        <Button
          onClick={handleNext}
          className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold py-4 rounded-2xl shadow-lg text-base"
        >
          {currentSlide === slides.length - 1 ? (
            <>
              <Sparkles className="w-5 h-5 mr-2" />
              Comenzar
            </>
          ) : (
            <>
              Siguiente
              <ArrowRight className="w-5 h-5 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}