import React from "react";
import { Smartphone, MapPin, Clock, QrCode, Heart } from "lucide-react";

export default function FlyerDigital() {
  return (
    <div className="bg-gradient-to-br from-emerald-400 via-blue-500 to-purple-600 w-full max-w-[210mm] mx-auto aspect-[210/297] shadow-2xl overflow-hidden relative">
      {/* Elementos decorativos */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full -ml-32 -mb-32"></div>
      <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-white/5 rounded-full -ml-40 -mt-40"></div>

      <div className="relative z-10 h-full flex flex-col p-10 text-white">
        {/* Logo y marca */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-2xl">
            <Heart className="w-14 h-14 text-emerald-500" />
          </div>
          <h1 className="text-5xl font-black mb-2 text-white drop-shadow-lg">
            Farmaguinea
          </h1>
          <p className="text-2xl text-white/90 font-medium">
            La Revolución Farmacéutica Digital
          </p>
        </div>

        {/* Mensaje principal */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="bg-white/20 backdrop-blur-md rounded-3xl p-8 mb-6 border-2 border-white/30">
            <h2 className="text-4xl font-bold mb-4 text-center">
              Tu Farmacia Merece<br />Estar en el Futuro
            </h2>
            <p className="text-xl text-center text-white/90 leading-relaxed">
              Únete a la plataforma que conecta farmacias con miles de usuarios en Guinea Ecuatorial
            </p>
          </div>

          {/* Features rápidos */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 border border-white/30">
              <Smartphone className="w-10 h-10 mb-3" />
              <h3 className="font-bold text-lg mb-1">100% Digital</h3>
              <p className="text-sm text-white/80">Gestiona todo desde tu móvil</p>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 border border-white/30">
              <MapPin className="w-10 h-10 mb-3" />
              <h3 className="font-bold text-lg mb-1">Más Visibilidad</h3>
              <p className="text-sm text-white/80">Miles de usuarios te verán</p>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 border border-white/30">
              <Clock className="w-10 h-10 mb-3" />
              <h3 className="font-bold text-lg mb-1">Ahorra Tiempo</h3>
              <p className="text-sm text-white/80">Menos consultas telefónicas</p>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 border border-white/30">
              <QrCode className="w-10 h-10 mb-3" />
              <h3 className="font-bold text-lg mb-1">Tu Código QR</h3>
              <p className="text-sm text-white/80">Perfil verificado único</p>
            </div>
          </div>
        </div>

        {/* CTA gigante */}
        <div className="bg-white text-gray-900 rounded-3xl p-8 text-center shadow-2xl">
          <h3 className="text-3xl font-black mb-3 text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-blue-600">
            ¡Registra Tu Farmacia GRATIS!
          </h3>
          <p className="text-lg mb-4 text-gray-700">
            Las primeras 50 farmacias tendrán beneficios exclusivos
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2 text-lg font-bold text-emerald-600">
              <span>📧</span>
              <span>info@farmaguinea.com</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-lg font-bold text-blue-600">
              <span>📱</span>
              <span>+240 XXX XXX XXX</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-lg font-bold text-purple-600">
              <span>🌐</span>
              <span>www.farmaguinea.com</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}