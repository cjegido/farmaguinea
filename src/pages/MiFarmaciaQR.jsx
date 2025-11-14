import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Pharmacy } from "@/entities/Pharmacy";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { QrCode, ArrowLeft, Download, Share2, Shield, Copy, CheckCircle } from "lucide-react";

export default function MiFarmaciaQRPage() {
  const [user, setUser] = useState(null);
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      if (currentUser.pharmacy_id) {
        let pharmacyData = await Pharmacy.get(currentUser.pharmacy_id);
        
        // Generar código QR único si no existe
        if (!pharmacyData.qr_code) {
          const qrCode = `FG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          await Pharmacy.update(currentUser.pharmacy_id, { qr_code: qrCode });
          pharmacyData = await Pharmacy.get(currentUser.pharmacy_id);
        }
        
        setPharmacy(pharmacyData);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const publicUrl = pharmacy?.qr_code 
    ? `${window.location.origin}${createPageUrl("FarmaciaPublica")}?code=${pharmacy.qr_code}`
    : "";

  const qrApiUrl = pharmacy?.qr_code
    ? `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(publicUrl)}`
    : "";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    const link = document.createElement('a');
    link.href = qrApiUrl;
    link.download = `farmaguinea-qr-${pharmacy.qr_code}.png`;
    link.click();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${pharmacy.name} - Farmaguinea`,
          text: `Visita el perfil de ${pharmacy.name} en Farmaguinea`,
          url: publicUrl
        });
      } catch (error) {
        console.log("Error sharing:", error);
      }
    } else {
      handleCopyLink();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!user?.pharmacy_id) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <QrCode className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">No hay farmacia asociada</h2>
            <p className="text-gray-600">Tu cuenta no está vinculada a ninguna farmacia.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Link to={createPageUrl("MiFarmacia")}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Mi Código QR</h1>
            <p className="text-sm text-gray-500">Comparte tu perfil verificado</p>
          </div>
        </div>
      </div>

      <div className="p-4 max-w-2xl mx-auto">
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>{pharmacy.name}</span>
              {pharmacy.verified && (
                <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                  <Shield className="w-3 h-3 mr-1" />
                  Verificada
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-white p-6 rounded-lg border-2 border-dashed border-gray-300 text-center">
              {qrApiUrl && (
                <img
                  src={qrApiUrl}
                  alt="Código QR"
                  className="mx-auto mb-4"
                  style={{ width: '300px', height: '300px' }}
                />
              )}
              <p className="text-sm text-gray-600 mb-4">
                Escanea este código para ver el perfil público de tu farmacia
              </p>
              <p className="text-xs text-gray-500 font-mono bg-gray-50 p-2 rounded">
                {pharmacy.qr_code}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Enlace Público</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <input
                type="text"
                value={publicUrl}
                readOnly
                className="flex-1 px-3 py-2 border rounded-lg bg-gray-50 text-sm"
              />
              <Button onClick={handleCopyLink} variant="outline">
                {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Button onClick={handleDownloadQR} className="bg-emerald-600 hover:bg-emerald-700">
            <Download className="w-4 h-4 mr-2" />
            Descargar QR
          </Button>
          <Button onClick={handleShare} variant="outline">
            <Share2 className="w-4 h-4 mr-2" />
            Compartir
          </Button>
        </div>

        <Card className="mt-6 bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Sello de Farmacia Verificada
            </h3>
            <p className="text-sm text-blue-700">
              Este código QR certifica que tu farmacia está registrada y verificada en Farmaguinea. 
              Los clientes pueden escanearlo para ver tu perfil, stock y contacto.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}