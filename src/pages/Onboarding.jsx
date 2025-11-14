
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, MapPin, Search, FileText, Heart, Clock, Euro, Shield, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const onboardingSteps = [
  {
    id: 1,
    title: "Localizar farmacia",
    subtitle: "Encuentra las farmacias más cercanas",
    description: "Descubre farmacias cercanas a tu ubicación con información en tiempo real sobre si están abiertas o cerradas.",
    icon: MapPin,
    color: "from-emerald-400 to-emerald-600",
    features: [
      { icon: MapPin, text: "Ubicación precisa" },
      { icon: Clock, text: "Estado abierto/cerrado" }
    ]
  },
  {
    id: 2,
    title: "Conocer el precio de los medicamentos",
    subtitle: "Busca y compara precios fácilmente",
    description: "Encuentra rápidamente cualquier medicamento, su precio en XAF y la disponibilidad en las farmacias cercanas.",
    icon: Search,
    color: "from-blue-400 to-blue-600",
    features: [
      { icon: Search, text: "Búsqueda inteligente" },
      { icon: Euro, text: "Precios y stock en tiempo real" }
    ]
  },
  {
    id: 3,
    title: "Tener tu historial médico a mano",
    subtitle: "Tu información médica siempre contigo",
    description: "Mantén tu historial médico organizado y accesible desde cualquier lugar. Próximamente disponible.",
    icon: FileText,
    color: "from-purple-400 to-purple-600",
    features: [
      { icon: Shield, text: "Información segura" },
      { icon: FileText, text: "Historial completo" }
    ],
    comingSoon: true
  },
  {
    id: 4,
    title: "¡Todo listo!",
    subtitle: "Tu salud, simplificada.",
    description: "Has explorado las herramientas de Farmaguinea. Ahora estás listo para tomar el control de tu bienestar.",
    icon: Sparkles,
    color: "from-emerald-500 to-blue-500",
    features: [
      { icon: MapPin, text: "Farmacias a tu alcance" },
      { icon: Search, text: "Precios y stock claros" },
      { icon: FileText, text: "Historial unificado (próximamente)" }
    ]
  }
];

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();

  const nextStep = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      navigate(createPageUrl("Farmacias"));
    }
  };

  const skipOnboarding = () => {
    navigate(createPageUrl("Farmacias"));
  };

  const step = onboardingSteps[currentStep];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Farmaguinea</h1>
            <p className="text-xs text-gray-500">Tu farmacia digital</p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          onClick={skipOnboarding}
          className="text-gray-500 hover:text-gray-700"
        >
          Omitir
        </Button>
      </div>

      {/* Progress Indicator */}
      <div className="px-6 mb-8">
        <div className="flex items-center justify-center gap-2">
          {onboardingSteps.map((_, index) => (
            <motion.div
              key={index}
              className={`h-2 rounded-full transition-all duration-300 ${
                index <= currentStep 
                  ? 'bg-emerald-500' 
                  : 'bg-gray-200'
              }`}
              initial={{ width: 8 }}
              animate={{ width: index === currentStep ? 32 : 8 }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
        <p className="text-center text-sm text-gray-500 mt-3">
          {currentStep + 1} de {onboardingSteps.length}
        </p>
      </div>

      {/* Content */}
      <div className="flex-1 px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="text-center"
          >
            {/* Icon */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className={`w-24 h-24 mx-auto mb-8 bg-gradient-to-r ${step.color} rounded-3xl flex items-center justify-center shadow-xl`}
            >
              <step.icon className="w-12 h-12 text-white" />
            </motion.div>

            {/* Title and Description */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="mb-8"
            >
              <h2 className="text-3xl font-bold text-gray-900 mb-3">
                {step.title}
              </h2>
              <p className="text-lg text-emerald-600 font-medium mb-4">
                {step.subtitle}
              </p>
              <p className="text-gray-600 leading-relaxed max-w-sm mx-auto">
                {step.description}
              </p>
              {step.comingSoon && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="inline-block mt-3"
                >
                  <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-medium">
                    Próximamente
                  </span>
                </motion.div>
              )}
            </motion.div>

            {/* Features */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="space-y-4 mb-12"
            >
              {step.features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="flex items-center justify-center gap-3 text-gray-700"
                >
                  <feature.icon className="w-5 h-5 text-emerald-500" />
                  <span className="font-medium">{feature.text}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="p-6">
        <Button
          onClick={nextStep}
          className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold py-4 rounded-xl shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
        >
          <span className="flex items-center justify-center gap-2">
            {currentStep === onboardingSteps.length - 1 ? "Comenzar" : "Continuar"}
            <ArrowRight className="w-5 h-5" />
          </span>
        </Button>
      </div>
    </div>
  );
}
