import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { MapPin, Search, FileText, Heart, ClipboardList, User, Store } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const isOnboarding = location.pathname.includes('Onboarding') || currentPageName === 'Onboarding';
  const isGerenciaPanel = location.pathname.includes('Gerencia') || currentPageName?.includes('Gerencia');
  const isLandingPage = location.pathname.includes('LandingPage') || currentPageName === 'LandingPage';
  
  const [recipeCount, setRecipeCount] = useState(0);
  const [user, setUser] = useState(null);
  const [navigationItems, setNavigationItems] = useState([
    {
      title: "Farmacias",
      url: createPageUrl("Farmacias"),
      icon: MapPin,
      color: "text-emerald-500"
    },
    {
      title: "Medicamentos",
      url: createPageUrl("Medicamentos"),
      icon: Search,
      color: "text-blue-500"
    },
    {
      title: "Historial Clínico",
      url: createPageUrl("Historial"),
      icon: FileText,
      color: "text-purple-500"
    }
  ]);

  useEffect(() => {
    const savedRecipe = localStorage.getItem('farmaguinea_recipe');
    if (savedRecipe) {
      try {
        const recipe = JSON.parse(savedRecipe);
        setRecipeCount(recipe.length || 0);
      } catch (error) {
        console.error('Error loading recipe from localStorage:', error);
      }
    }

    const handleRecipeUpdate = () => {
      const savedRecipe = localStorage.getItem('farmaguinea_recipe');
      if (savedRecipe) {
        try {
          const recipe = JSON.parse(savedRecipe);
          setRecipeCount(recipe.length || 0);
        } catch (error) {
          setRecipeCount(0);
        }
      } else {
        setRecipeCount(0);
      }
    };

    window.addEventListener('recipe-updated', handleRecipeUpdate);
    return () => window.removeEventListener('recipe-updated', handleRecipeUpdate);
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
        
        // Si el usuario tiene pharmacy_id, añadir navegación a Mi Farmacia
        if (currentUser?.pharmacy_id) {
          setNavigationItems([
            {
              title: "Farmacias",
              url: createPageUrl("Farmacias"),
              icon: MapPin,
              color: "text-emerald-500"
            },
            {
              title: "Medicamentos",
              url: createPageUrl("Medicamentos"),
              icon: Search,
              color: "text-blue-500"
            },
            {
              title: "Historial Clínico",
              url: createPageUrl("Historial"),
              icon: FileText,
              color: "text-purple-500"
            },
            {
              title: "Mi Farmacia",
              url: createPageUrl("MiFarmacia"),
              icon: Store,
              color: "text-orange-500"
            }
          ]);
        }
      } catch (error) {
        console.error('Error loading user:', error);
      }
    };
    
    loadUser();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header compacto para móviles */}
      {!isOnboarding && !isGerenciaPanel && !isLandingPage && (
        <header className="bg-white/90 backdrop-blur-md border-b border-gray-100 px-3 py-2 sticky top-0 z-40">
          <div className="flex items-center justify-between max-w-sm mx-auto">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center shadow-md">
                <Heart className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Farmaguinea</h1>
              </div>
            </div>
            
            {/* Ícono de Receta más compacto */}
            <Link 
              to={createPageUrl("Medicamentos")} 
              className="relative bg-gradient-to-r from-purple-500 to-purple-600 text-white p-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
            >
              <ClipboardList className="w-5 h-5" />
              {recipeCount > 0 && (
                <Badge 
                  className="absolute -top-1 -right-1 bg-red-500 text-white text-xs min-w-[18px] h-4 flex items-center justify-center rounded-full border border-white"
                >
                  {recipeCount}
                </Badge>
              )}
            </Link>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className={`${!isOnboarding && !isGerenciaPanel && !isLandingPage ? 'pb-16' : ''}`}>
        {children}
      </main>

      {/* Bottom Navigation más compacto */}
      {!isOnboarding && !isGerenciaPanel && !isLandingPage && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-100 px-2 py-1 z-50">
          <div className="flex justify-around items-center max-w-sm mx-auto">
            {navigationItems.map((item) => {
              const isActive = location.pathname === item.url;
              return (
                <Link
                  key={item.title}
                  to={item.url}
                  className="flex flex-col items-center py-1 px-2 rounded-lg transition-all duration-200 relative"
                >
                  <motion.div
                    initial={false}
                    animate={{
                      scale: isActive ? 1.1 : 1,
                      opacity: isActive ? 1 : 0.7
                    }}
                    transition={{ duration: 0.2 }}
                    className="relative"
                  >
                    <item.icon 
                      className={`w-5 h-5 ${isActive ? item.color : 'text-gray-400'} transition-colors duration-200`} 
                    />
                    {isActive && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute -inset-2 bg-gray-100 rounded-lg -z-10"
                        initial={false}
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 35,
                        }}
                      />
                    )}
                  </motion.div>
                  <span className={`text-xs mt-0.5 font-medium transition-colors duration-200 ${
                    isActive ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {item.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        
        * {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        
        body {
          overflow-x: hidden;
        }
      `}</style>
    </div>
  );
}