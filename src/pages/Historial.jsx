import { motion } from "framer-motion";
import { FileText, Clock, Shield, Bell, Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function HistorialPage() {
  const upcomingFeatures = [
    {
      icon: FileText,
      title: "Historial médico completo",
      description: "Accede a todos tus registros médicos en un solo lugar",
      status: "En desarrollo"
    },
    {
      icon: Calendar,
      title: "Citas y recordatorios",
      description: "Programa citas médicas y recibe recordatorios automáticos",
      status: "Próximamente"
    },
    {
      icon: Bell,
      title: "Alertas de medicamentos",
      description: "Recordatorios para tomar tus medicamentos a tiempo",
      status: "Próximamente"
    },
    {
      icon: Shield,
      title: "Datos seguros y privados",
      description: "Tu información médica protegida con los más altos estándares",
      status: "Garantizado"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="px-4 py-6">
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-20 h-20 bg-gradient-to-r from-purple-400 to-purple-600 rounded-3xl mx-auto mb-6 flex items-center justify-center shadow-xl"
          >
            <FileText className="w-10 h-10 text-white" />
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-2xl font-bold text-gray-900 mb-2"
          >
            Tu historial médico
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-gray-600"
          >
            Toda tu información médica organizada y segura
          </motion.p>
        </div>

        {/* Coming Soon Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl p-6 text-white text-center mb-8 shadow-lg"
        >
          <Clock className="w-8 h-8 mx-auto mb-3" />
          <h2 className="text-xl font-bold mb-2">Próximamente disponible</h2>
          <p className="opacity-90">
            Estamos trabajando en esta funcionalidad para ofrecerte la mejor experiencia médica digital
          </p>
          <Badge variant="secondary" className="mt-3 bg-white/20 text-white border-white/30">
            En desarrollo
          </Badge>
        </motion.div>

        {/* Features List */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            ¿Qué podrás hacer?
          </h3>
          
          {upcomingFeatures.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.4 + index * 0.1 }}
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-all duration-200">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-2">
                        {feature.title}
                      </h4>
                      <p className="text-gray-600 text-sm mb-3">
                        {feature.description}
                      </p>
                      <Badge
                        variant="secondary"
                        className={
                          feature.status === "Garantizado"
                            ? "bg-green-100 text-green-700 border-green-200"
                            : feature.status === "En desarrollo"
                            ? "bg-blue-100 text-blue-700 border-blue-200"
                            : "bg-gray-100 text-gray-700 border-gray-200"
                        }
                      >
                        {feature.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="text-center mt-12"
        >
          <h4 className="text-lg font-semibold text-gray-900 mb-3">
            ¿Quieres ser el primero en saberlo?
          </h4>
          <p className="text-gray-600 mb-6">
            Te notificaremos cuando esta funcionalidad esté lista
          </p>
          <Button className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-8 py-3 rounded-xl shadow-lg">
            Mantenerme informado
          </Button>
        </motion.div>
      </div>
    </div>
  );
}