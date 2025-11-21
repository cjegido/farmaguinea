import React from "react";
import { MapPin, Package, Clock, TrendingUp, Smartphone, CheckCircle } from "lucide-react";

export default function FlyerPrincipal() {
  return (
    <div className="bg-white w-full max-w-[210mm] mx-auto aspect-[210/297] shadow-2xl overflow-hidden">
      {/* Header con gradiente */}
      <div className="bg-gradient-to-r from-emerald-500 via-emerald-600 to-blue-600 p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-3xl font-bold text-emerald-600">F</span>
            </div>
            <div>
              <h1 className="text-4xl font-black">Farmaguinea</h1>
              <p className="text-emerald-100">Tu Farmacia Digital</p>
            </div>
          </div>
          <h2 className="text-3xl font-bold mb-3">
            Conecta Tu Farmacia<br />con el Futuro Digital
          </h2>
          <p className="text-xl text-emerald-50">
            La plataforma que impulsa tu visibilidad y eficiencia
          </p>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="p-8">
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            ¿Por Qué Unirte a Farmaguinea?
          </h3>
          <p className="text-gray-600">
            Descubre los beneficios que transformarán tu farmacia
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-8">
          <div className="flex gap-3">
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <MapPin className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Mayor Visibilidad</h4>
              <p className="text-sm text-gray-600">Miles de usuarios te encontrarán fácilmente</p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Gestión de Stock</h4>
              <p className="text-sm text-gray-600">Controla tu inventario en tiempo real</p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Ahorra Tiempo</h4>
              <p className="text-sm text-gray-600">Menos consultas telefónicas sobre disponibilidad</p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Más Clientes</h4>
              <p className="text-sm text-gray-600">Atrae nuevos clientes que buscan conveniencia</p>
            </div>
          </div>
        </div>

        {/* Proceso de registro */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 mb-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">
            Únete en 3 Pasos Simples
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center font-bold text-xl mx-auto mb-2">1</div>
              <p className="text-sm font-medium text-gray-900">Regístrate</p>
              <p className="text-xs text-gray-600">En nuestra web</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center font-bold text-xl mx-auto mb-2">2</div>
              <p className="text-sm font-medium text-gray-900">Configura</p>
              <p className="text-xs text-gray-600">Tu perfil y stock</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center font-bold text-xl mx-auto mb-2">3</div>
              <p className="text-sm font-medium text-gray-900">¡Listo!</p>
              <p className="text-xs text-gray-600">Conecta con clientes</p>
            </div>
          </div>
        </div>

        {/* CTA y contacto */}
        <div className="bg-gradient-to-r from-emerald-600 to-blue-600 rounded-2xl p-6 text-white text-center">
          <h3 className="text-2xl font-bold mb-2">¿Listo para Digitalizar Tu Farmacia?</h3>
          <p className="mb-4 text-emerald-50">Contáctanos hoy y comienza a crecer</p>
          <div className="space-y-2 text-sm">
            <p className="font-semibold">📧 info@farmaguinea.com</p>
            <p className="font-semibold">📱 +240 XXX XXX XXX</p>
            <p className="font-semibold">🌐 www.farmaguinea.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}