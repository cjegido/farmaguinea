import React from "react";
import { Users, BarChart3, Shield, Zap, Heart, Star } from "lucide-react";

export default function FlyerBeneficios() {
  return (
    <div className="bg-white w-full max-w-[210mm] mx-auto aspect-[210/297] shadow-2xl overflow-hidden">
      {/* Header minimalista */}
      <div className="bg-gradient-to-br from-blue-600 to-purple-600 p-8 text-white">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center">
              <Heart className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-black">Farmaguinea</h1>
              <p className="text-blue-100 text-sm">Innovación Farmacéutica</p>
            </div>
          </div>
        </div>
        <h2 className="text-4xl font-bold mb-3">
          Transforma Tu Farmacia
        </h2>
        <p className="text-xl text-blue-100">
          Únete a la revolución digital del sector farmacéutico
        </p>
      </div>

      {/* Estadísticas destacadas */}
      <div className="grid grid-cols-3 gap-4 p-8 bg-gray-50">
        <div className="text-center">
          <p className="text-4xl font-bold text-blue-600 mb-1">100+</p>
          <p className="text-sm text-gray-600">Farmacias en red</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-bold text-purple-600 mb-1">10K+</p>
          <p className="text-sm text-gray-600">Usuarios activos</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-bold text-emerald-600 mb-1">24/7</p>
          <p className="text-sm text-gray-600">Disponibilidad</p>
        </div>
      </div>

      {/* Beneficios principales */}
      <div className="p-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">
          Beneficios Exclusivos para Tu Farmacia
        </h3>

        <div className="space-y-4 mb-8">
          <div className="flex gap-4 items-start bg-blue-50 p-4 rounded-xl border-2 border-blue-200">
            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-lg mb-1">Aumenta Tu Base de Clientes</h4>
              <p className="text-gray-700">Aparece en las búsquedas de miles de usuarios que necesitan medicamentos y servicios farmacéuticos en tiempo real.</p>
            </div>
          </div>

          <div className="flex gap-4 items-start bg-purple-50 p-4 rounded-xl border-2 border-purple-200">
            <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-lg mb-1">Gestión Inteligente</h4>
              <p className="text-gray-700">Controla tu inventario, actualiza precios y gestiona servicios desde un panel fácil de usar, donde sea que estés.</p>
            </div>
          </div>

          <div className="flex gap-4 items-start bg-emerald-50 p-4 rounded-xl border-2 border-emerald-200">
            <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-lg mb-1">Sello de Verificación</h4>
              <p className="text-gray-700">Obtén el sello oficial de farmacia verificada, generando confianza y credibilidad entre tus clientes potenciales.</p>
            </div>
          </div>

          <div className="flex gap-4 items-start bg-orange-50 p-4 rounded-xl border-2 border-orange-200">
            <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-lg mb-1">Eficiencia Operativa</h4>
              <p className="text-gray-700">Reduce consultas telefónicas y optimiza tu tiempo. Los clientes verifican disponibilidad antes de visitarte.</p>
            </div>
          </div>
        </div>

        {/* Testimonial */}
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 text-white mb-6">
          <div className="flex gap-2 mb-3">
            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
          </div>
          <p className="italic mb-3">"Desde que nos unimos a Farmaguinea, hemos visto un aumento del 40% en clientes nuevos. La plataforma es fácil de usar y realmente nos ayuda a conectar con la comunidad."</p>
          <p className="font-semibold">— Farmacia Central, Malabo</p>
        </div>

        {/* CTA Final */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white text-center">
          <h3 className="text-2xl font-bold mb-2">¡Únete Hoy!</h3>
          <p className="mb-4">Oferta especial de lanzamiento para las primeras 50 farmacias</p>
          <div className="space-y-2 text-sm font-semibold">
            <p>📧 contacto@farmaguinea.com</p>
            <p>🌐 www.farmaguinea.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}