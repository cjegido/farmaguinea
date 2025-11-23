import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, XCircle, AlertCircle, Shield } from "lucide-react";

export default function VerificationProgress({ pharmacy }) {
  const requirements = [
    {
      id: "name",
      label: "Nombre de la farmacia",
      completed: !!pharmacy?.name,
      icon: pharmacy?.name ? CheckCircle : XCircle
    },
    {
      id: "city",
      label: "Ciudad",
      completed: !!pharmacy?.city,
      icon: pharmacy?.city ? CheckCircle : XCircle
    },
    {
      id: "phone_verified",
      label: "Teléfono verificado",
      completed: !!pharmacy?.phone_verified,
      icon: pharmacy?.phone_verified ? CheckCircle : XCircle
    },
    {
      id: "email_verified",
      label: "Correo electrónico verificado",
      completed: !!pharmacy?.email_verified,
      icon: pharmacy?.email_verified ? CheckCircle : XCircle
    },
    {
      id: "health_permit",
      label: "Permiso del Ministerio de Sanidad",
      completed: !!pharmacy?.health_permit_url,
      icon: pharmacy?.health_permit_url ? CheckCircle : XCircle
    }
  ];

  const completedCount = requirements.filter(r => r.completed).length;
  const totalCount = requirements.length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const isFullyVerified = percentage === 100;

  return (
    <Card className={`${isFullyVerified ? 'border-2 border-green-500 bg-green-50' : 'border-2 border-orange-300 bg-orange-50'}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className={`w-5 h-5 ${isFullyVerified ? 'text-green-600' : 'text-orange-600'}`} />
            <span>Estado de Verificación</span>
          </div>
          <Badge className={`${isFullyVerified ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
            {percentage}% Completo
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span>{completedCount} de {totalCount} requisitos completados</span>
            <span>{percentage}%</span>
          </div>
          <Progress value={percentage} className="h-3" />
        </div>

        {isFullyVerified && (
          <div className="bg-green-100 border border-green-200 rounded-lg p-3 flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-green-900">¡Farmacia 100% Verificada!</p>
              <p className="text-sm text-green-700">Tu farmacia cumple con todos los requisitos y tiene el sello oficial de verificación.</p>
            </div>
          </div>
        )}

        {!isFullyVerified && (
          <div className="bg-orange-100 border border-orange-200 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-orange-900">Completa tu verificación</p>
              <p className="text-sm text-orange-700">Completa todos los requisitos para obtener el sello de farmacia verificada.</p>
            </div>
          </div>
        )}

        <div className="space-y-2 pt-2">
          <h4 className="font-semibold text-sm text-gray-700 mb-3">Requisitos:</h4>
          {requirements.map((req) => {
            const Icon = req.icon;
            return (
              <div key={req.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/50 transition-colors">
                <Icon className={`w-5 h-5 ${req.completed ? 'text-green-600' : 'text-gray-400'}`} />
                <span className={`text-sm ${req.completed ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                  {req.label}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}