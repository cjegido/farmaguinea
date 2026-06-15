import React from "react";
import { Heart, Store } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white flex flex-col items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <div className="w-20 h-20 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-6">
          <Heart className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Farmaguinea</h1>
        <p className="text-gray-500 text-lg mb-8">Tu salud, nuestra prioridad</p>

        <div className="space-y-3">
          <Link to="/registro-farmacia">
            <Button className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base">
              <Store className="h-5 w-5 mr-2" />
              Registrar mi Farmacia
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}