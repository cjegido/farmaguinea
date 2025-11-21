import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download, Eye, Share2, ArrowLeft, Printer } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import FlyerPrincipal from "../components/marketing/FlyerPrincipal";
import FlyerBeneficios from "../components/marketing/FlyerBeneficios";
import FlyerDigital from "../components/marketing/FlyerDigital";

export default function MaterialMarketingPage() {
  const [selectedFlyer, setSelectedFlyer] = useState(null);

  const flyers = [
    {
      id: "principal",
      title: "Flyer Principal",
      description: "Diseño principal con todos los beneficios clave",
      component: FlyerPrincipal
    },
    {
      id: "beneficios",
      title: "Flyer Beneficios",
      description: "Enfocado en los beneficios para las farmacias",
      component: FlyerBeneficios
    },
    {
      id: "digital",
      title: "Flyer Digital",
      description: "Diseño moderno para redes sociales",
      component: FlyerDigital
    }
  ];

  const handlePrint = () => {
    window.print();
  };

  if (selectedFlyer) {
    const FlyerComponent = selectedFlyer.component;
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="no-print bg-white border-b p-4 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <Button onClick={() => setSelectedFlyer(null)} variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver
            </Button>
            <div className="flex gap-2">
              <Button onClick={handlePrint} className="bg-emerald-600 hover:bg-emerald-700">
                <Download className="w-4 h-4 mr-2" />
                Descargar como PDF
              </Button>
            </div>
          </div>
        </div>
        <div className="p-6 max-w-4xl mx-auto">
          <FlyerComponent />
        </div>
        <style>{`
          @media print {
            .no-print { display: none !important; }
            body { margin: 0; padding: 0; }
            @page { margin: 0; size: A4; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="px-4 py-6 max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Material de Marketing
          </h1>
          <p className="text-gray-600">
            Descarga material promocional en PDF o captura como imagen (haz click derecho {">"} Guardar imagen como...)
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {flyers.map((flyer) => (
            <Card key={flyer.id} className="overflow-hidden hover:shadow-xl transition-shadow">
              <CardContent className="p-6">
                <div className="aspect-[1/1.4] bg-gradient-to-br from-emerald-50 to-blue-50 rounded-lg mb-4 flex items-center justify-center border-2 border-gray-100">
                  <div className="text-center p-4">
                    <div className="w-16 h-16 bg-emerald-500 rounded-full mx-auto mb-3 flex items-center justify-center">
                      <span className="text-2xl font-bold text-white">F</span>
                    </div>
                    <p className="text-sm font-medium text-gray-700">Vista Previa</p>
                  </div>
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">{flyer.title}</h3>
                <p className="text-sm text-gray-600 mb-4">{flyer.description}</p>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => setSelectedFlyer(flyer)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    size="sm"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Ver
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}