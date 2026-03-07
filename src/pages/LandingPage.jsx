import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Heart, 
  MapPin, 
  Package, 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  Sparkles,
  Users,
  Shield,
  Zap,
  Store,
  Phone
} from "lucide-react";
import { motion } from "framer-motion";
import { notifyNewLead } from "@/functions/notifyNewLead";

export default function LandingPage() {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState({});
  const [userPhone, setUserPhone] = useState("");
  const [userSubmitted, setUserSubmitted] = useState(false);
  const [userSubmitting, setUserSubmitting] = useState(false);
  const [selectedView, setSelectedView] = useState(null);
  const { register, handleSubmit, formState: { errors }, reset } = useForm();

  const userBenefits = [
    {
      icon: MapPin,
      title: "Encuentra Farmacias Cercanas",
      description: "Localiza la farmacia más cercana a ti en segundos",
      color: "text-emerald-500",
      bg: "bg-emerald-100"
    },
    {
      icon: Package,
      title: "Consulta Disponibilidad",
      description: "Verifica si tu medicamento está disponible antes de ir",
      color: "text-blue-500",
      bg: "bg-blue-100"
    },
    {
      icon: Clock,
      title: "Farmacias de Guardia",
      description: "Encuentra farmacias abiertas 24h cuando las necesites",
      color: "text-purple-500",
      bg: "bg-purple-100"
    },
    {
      icon: TrendingUp,
      title: "Compara Precios",
      description: "Encuentra los mejores precios para tus medicamentos",
      color: "text-orange-500",
      bg: "bg-orange-100"
    }
  ];

  // Cuenta atrás hasta el 6 de enero de 2026
  useEffect(() => {
    const calculateTimeLeft = () => {
      const launchDate = new Date('2026-01-06T00:00:00');
      const now = new Date();
      const difference = launchDate - now;

      if (difference > 0) {
        return {
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60)
        };
      }
      return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      await base44.entities.PharmacyLead.create(data);

      // Enviar notificación al admin sobre nuevo lead
      await base44.integrations.Core.SendEmail({
        to: "shinafadambo@gmail.com",
        subject: "🆕 Nuevo Lead en Farmaguinea",
        body: `
  ¡Hola!

  Se ha registrado una nueva farmacia interesada en Farmaguinea:

  📋 Datos del Lead:
  - Nombre: ${data.full_name}
  - Farmacia: ${data.pharmacy_name}
  - Teléfono: ${data.phone}
  - Email: ${data.email}

  Accede al panel de administración para gestionar este lead.

  Saludos,
  Sistema Farmaguinea
        `.trim()
      });

      setSubmitted(true);
      reset();
      setTimeout(() => setSubmitted(false), 5000);
    } catch (error) {
      console.error("Error al enviar el formulario:", error);
      alert("Hubo un error al enviar el formulario. Por favor, intenta de nuevo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const benefits = [
    {
      icon: MapPin,
      title: "Mayor Visibilidad",
      description: "Miles de usuarios te encontrarán fácilmente",
      color: "text-emerald-500",
      bg: "bg-emerald-100"
    },
    {
      icon: Package,
      title: "Gestión de Stock",
      description: "Controla tu inventario en tiempo real",
      color: "text-blue-500",
      bg: "bg-blue-100"
    },
    {
      icon: Clock,
      title: "Ahorra Tiempo",
      description: "Menos consultas telefónicas sobre disponibilidad",
      color: "text-purple-500",
      bg: "bg-purple-100"
    },
    {
      icon: TrendingUp,
      title: "Más Clientes",
      description: "Atrae nuevos clientes que buscan conveniencia",
      color: "text-orange-500",
      bg: "bg-orange-100"
    }
  ];

  const features = [
    {
      icon: Users,
      title: "20+ Farmacias",
      description: "Únete a nuestra creciente red"
    },
    {
      icon: Shield,
      title: "Verificación Oficial",
      description: "Sello de confianza para tus clientes"
    },
    {
      icon: Zap,
      title: "Panel Intuitivo",
      description: "Gestiona todo desde tu móvil"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-r from-emerald-500 via-emerald-600 to-blue-600 text-white">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full -ml-32 -mb-32"></div>
        
        <div className="relative z-10 max-w-6xl mx-auto px-6 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <div className="flex items-center justify-center gap-3 mb-6">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-2xl">
                <Heart className="w-10 h-10 text-emerald-600" />
              </div>
              <div className="text-left">
                <h1 className="text-4xl md:text-5xl font-black">Farmaguinea</h1>
                <p className="text-emerald-100 text-sm md:text-base">Tu Farmacia Digital</p>
              </div>
            </div>
            
            <h2 className="text-3xl md:text-5xl font-bold mb-4 md:mb-6">
              Digitaliza Tu Farmacia<br />y Multiplica Tus Clientes
            </h2>
            
            <p className="text-xl md:text-2xl text-emerald-50 mb-8 max-w-3xl mx-auto">
              Únete a la plataforma que conectará farmacias con la población de Guinea Ecuatorial
            </p>

            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-6 py-3 rounded-full border border-white/30 mb-6">
              <Sparkles className="w-5 h-5" />
              <span className="font-semibold">Próximo Lanzamiento - Regístrate Ahora</span>
            </div>

            {/* Botones de selección */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <Button
                onClick={() => setSelectedView('pharmacy')}
                className={`px-8 py-6 text-lg font-bold rounded-xl transition-all duration-300 ${
                  selectedView === 'pharmacy' 
                    ? 'bg-white text-emerald-600 shadow-xl scale-105' 
                    : 'bg-white/20 text-white border-2 border-white/50 hover:bg-white/30'
                }`}
              >
                <Store className="w-6 h-6 mr-2" />
                Soy Dueño de Farmacia
              </Button>
              <Button
                onClick={() => setSelectedView('user')}
                className={`px-8 py-6 text-lg font-bold rounded-xl transition-all duration-300 ${
                  selectedView === 'user' 
                    ? 'bg-white text-emerald-600 shadow-xl scale-105' 
                    : 'bg-white/20 text-white border-2 border-white/50 hover:bg-white/30'
                }`}
              >
                <Users className="w-6 h-6 mr-2" />
                Soy Usuario
              </Button>
            </div>

            {/* Cuenta Atrás */}
            <div className="bg-white/95 backdrop-blur-md rounded-2xl p-6 md:p-8 max-w-4xl mx-auto shadow-2xl">
              <h3 className="text-gray-900 text-xl md:text-2xl font-bold mb-4">Lanzamiento en:</h3>
              <div className="grid grid-cols-4 gap-3 md:gap-6">
                <div className="text-center">
                  <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-xl p-3 md:p-4 mb-2 shadow-lg">
                    <div className="text-3xl md:text-5xl font-bold">{timeLeft.days || 0}</div>
                  </div>
                  <div className="text-gray-900 text-sm md:text-base font-semibold">Días</div>
                </div>
                <div className="text-center">
                  <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl p-3 md:p-4 mb-2 shadow-lg">
                    <div className="text-3xl md:text-5xl font-bold">{timeLeft.hours || 0}</div>
                  </div>
                  <div className="text-gray-900 text-sm md:text-base font-semibold">Horas</div>
                </div>
                <div className="text-center">
                  <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl p-3 md:p-4 mb-2 shadow-lg">
                    <div className="text-3xl md:text-5xl font-bold">{timeLeft.minutes || 0}</div>
                  </div>
                  <div className="text-gray-900 text-sm md:text-base font-semibold">Minutos</div>
                </div>
                <div className="text-center">
                  <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl p-3 md:p-4 mb-2 shadow-lg">
                    <div className="text-3xl md:text-5xl font-bold">{timeLeft.seconds || 0}</div>
                  </div>
                  <div className="text-gray-900 text-sm md:text-base font-semibold">Segundos</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Contenido dinámico según selección */}
      {selectedView === 'pharmacy' && (
        <>
          {/* Stats Section */}
          <section className="py-12 bg-gray-50 border-y border-gray-100">
            <div className="max-w-6xl mx-auto px-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="text-center"
                  >
                    <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <feature.icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                    <p className="text-gray-600">{feature.description}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* Benefits Section */}
          <section className="py-16 bg-white">
            <div className="max-w-6xl mx-auto px-6">
              <div className="text-center mb-12">
                <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  ¿Por Qué Unirte a Farmaguinea?
                </h3>
                <p className="text-xl text-gray-600">
                  Beneficios exclusivos para tu farmacia
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {benefits.map((benefit, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <Card className="h-full hover:shadow-xl transition-shadow duration-300 border-2 border-gray-100">
                      <CardContent className="p-6">
                        <div className="flex gap-4 items-start">
                          <div className={`w-14 h-14 ${benefit.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                            <benefit.icon className={`w-7 h-7 ${benefit.color}`} />
                          </div>
                          <div>
                            <h4 className="font-bold text-xl text-gray-900 mb-2">{benefit.title}</h4>
                            <p className="text-gray-600">{benefit.description}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* Process Section */}
          <section className="py-16 bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="max-w-6xl mx-auto px-6">
              <div className="text-center mb-12">
                <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  Únete en 3 Pasos Simples
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  { step: "1", title: "Regístrate", description: "Completa el formulario con los datos de tu farmacia" },
                  { step: "2", title: "Te Contactamos", description: "Nuestro equipo te guiará en la configuración" },
                  { step: "3", title: "¡Listo!", description: "Comienza a recibir más clientes" }
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.15 }}
                    className="text-center"
                  >
                    <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-blue-600 text-white rounded-full flex items-center justify-center font-bold text-3xl mx-auto mb-4 shadow-xl">
                      {item.step}
                    </div>
                    <h4 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h4>
                    <p className="text-gray-600">{item.description}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* Form Section */}
          <section className="py-16 bg-white" id="registro">
            <div className="max-w-2xl mx-auto px-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <div className="text-center mb-8">
                  <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                    Regístrate y Sé Parte del Futuro
                  </h3>
                  <p className="text-xl text-gray-600">
                    Las primeras 50 farmacias tendrán beneficios exclusivos
                  </p>
                </div>

                {submitted ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-2 border-emerald-500 rounded-2xl p-8 text-center"
                  >
                    <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
                    <h4 className="text-2xl font-bold text-emerald-900 mb-2">
                      ¡Registro Exitoso!
                    </h4>
                    <p className="text-emerald-800">
                      Gracias por tu interés. Nos pondremos en contacto contigo muy pronto.
                    </p>
                  </motion.div>
                ) : (
                  <Card className="border-2 border-gray-200 shadow-xl">
                    <CardContent className="p-8">
                      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Nombre Completo *
                          </label>
                          <Input
                            {...register("full_name", { required: "Este campo es obligatorio" })}
                            placeholder="Gabriel EGIDO"
                            className={`${errors.full_name ? "border-red-500" : ""}`}
                          />
                          {errors.full_name && (
                            <p className="text-red-500 text-sm mt-1">{errors.full_name.message}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Nombre de la Farmacia *
                          </label>
                          <Input
                            {...register("pharmacy_name", { required: "Este campo es obligatorio" })}
                            placeholder="Farmacia Los Ángeles"
                            className={`${errors.pharmacy_name ? "border-red-500" : ""}`}
                          />
                          {errors.pharmacy_name && (
                            <p className="text-red-500 text-sm mt-1">{errors.pharmacy_name.message}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Número de Teléfono *
                          </label>
                          <Input
                            {...register("phone", { required: "Este campo es obligatorio" })}
                            placeholder="+240 222 123 456"
                            className={`${errors.phone ? "border-red-500" : ""}`}
                          />
                          {errors.phone && (
                            <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Correo Electrónico *
                          </label>
                          <Input
                            type="email"
                            {...register("email", {
                              required: "Este campo es obligatorio",
                              pattern: {
                                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                message: "Correo electrónico inválido"
                              }
                            })}
                            placeholder="ejemplo@correo.com"
                            className={`${errors.email ? "border-red-500" : ""}`}
                          />
                          {errors.email && (
                            <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                          )}
                        </div>

                        <Button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 text-white font-bold text-lg py-6"
                        >
                          {isSubmitting ? "Enviando..." : "Quiero Registrar Mi Farmacia"}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}
              </motion.div>
            </div>
          </section>
        </>
      )}

      {selectedView === 'user' && (
        <>
          {/* User Benefits Section */}
          <section className="py-16 bg-white">
            <div className="max-w-6xl mx-auto px-6">
              <div className="text-center mb-12">
                <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  Todo lo que Farmaguinea hará por ti
                </h3>
                <p className="text-xl text-gray-600">
                  Encuentra tus medicamentos de forma fácil y rápida
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {userBenefits.map((benefit, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <Card className="h-full hover:shadow-xl transition-shadow duration-300 border-2 border-gray-100">
                      <CardContent className="p-6">
                        <div className="flex gap-4 items-start">
                          <div className={`w-14 h-14 ${benefit.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                            <benefit.icon className={`w-7 h-7 ${benefit.color}`} />
                          </div>
                          <div>
                            <h4 className="font-bold text-xl text-gray-900 mb-2">{benefit.title}</h4>
                            <p className="text-gray-600">{benefit.description}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* User Registration Section */}
          <section className="py-16 bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="max-w-md mx-auto px-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <div className="text-center mb-8">
                  <Phone className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
                  <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                    ¡Te avisamos del lanzamiento!
                  </h3>
                  <p className="text-gray-600">
                    Déjanos tu número y serás de los primeros en enterarte
                  </p>
                </div>

                {userSubmitted ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-2 border-emerald-500 rounded-2xl p-8 text-center"
                  >
                    <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
                    <h4 className="text-2xl font-bold text-emerald-900 mb-2">
                      ¡Registro Exitoso!
                    </h4>
                    <p className="text-emerald-800">
                      Te avisaremos cuando lancemos la aplicación.
                    </p>
                  </motion.div>
                ) : (
                  <Card className="border-2 border-gray-200 shadow-xl">
                    <CardContent className="p-8">
                      <form 
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!userPhone) return;
                          setUserSubmitting(true);
                          try {
                            await base44.integrations.Core.SendEmail({
                              to: "shinafadambo@gmail.com",
                              subject: "📱 Nuevo usuario interesado en Farmaguinea",
                              body: `Un usuario quiere ser notificado del lanzamiento:\n\nTeléfono: ${userPhone}`
                            });
                            setUserSubmitted(true);
                          } catch (error) {
                            console.error(error);
                          } finally {
                            setUserSubmitting(false);
                          }
                        }}
                        className="space-y-6"
                      >
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Tu número de teléfono *
                          </label>
                          <Input
                            type="tel"
                            placeholder="+240 222 123 456"
                            value={userPhone}
                            onChange={(e) => setUserPhone(e.target.value)}
                            className="text-lg py-6"
                            required
                          />
                        </div>

                        <Button
                          type="submit"
                          disabled={userSubmitting}
                          className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 text-white font-bold text-lg py-6"
                        >
                          {userSubmitting ? "Enviando..." : "Quiero que me avisen"}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}
              </motion.div>
            </div>
          </section>
        </>
      )}

      {!selectedView && (
        <>
          {/* Stats Section */}
          <section className="py-12 bg-gray-50 border-y border-gray-100">
            <div className="max-w-6xl mx-auto px-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="text-center"
                  >
                    <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <feature.icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                    <p className="text-gray-600">{feature.description}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Form Section - solo mostrar si no hay vista seleccionada */}
      {!selectedView && (
      <section className="py-16 bg-white" id="registro">
        <div className="max-w-2xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-center mb-8">
              <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Regístrate y Sé Parte del Futuro
              </h3>
              <p className="text-xl text-gray-600">
                Las primeras 50 farmacias tendrán beneficios exclusivos
              </p>
            </div>

            {submitted ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-2 border-emerald-500 rounded-2xl p-8 text-center"
              >
                <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
                <h4 className="text-2xl font-bold text-emerald-900 mb-2">
                  ¡Registro Exitoso!
                </h4>
                <p className="text-emerald-800">
                  Gracias por tu interés. Nos pondremos en contacto contigo muy pronto.
                </p>
              </motion.div>
            ) : (
              <Card className="border-2 border-gray-200 shadow-xl">
                <CardContent className="p-8">
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Nombre Completo *
                      </label>
                      <Input
                        {...register("full_name", { required: "Este campo es obligatorio" })}
                        placeholder="Gabriel EGIDO"
                        className={`${errors.full_name ? "border-red-500" : ""}`}
                      />
                      {errors.full_name && (
                        <p className="text-red-500 text-sm mt-1">{errors.full_name.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Nombre de la Farmacia *
                      </label>
                      <Input
                        {...register("pharmacy_name", { required: "Este campo es obligatorio" })}
                        placeholder="Farmacia Los Ángeles"
                        className={`${errors.pharmacy_name ? "border-red-500" : ""}`}
                      />
                      {errors.pharmacy_name && (
                        <p className="text-red-500 text-sm mt-1">{errors.pharmacy_name.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Número de Teléfono *
                      </label>
                      <Input
                        {...register("phone", { required: "Este campo es obligatorio" })}
                        placeholder="+240 222 123 456"
                        className={`${errors.phone ? "border-red-500" : ""}`}
                      />
                      {errors.phone && (
                        <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Correo Electrónico *
                      </label>
                      <Input
                        type="email"
                        {...register("email", {
                          required: "Este campo es obligatorio",
                          pattern: {
                            value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                            message: "Correo electrónico inválido"
                          }
                        })}
                        placeholder="ejemplo@correo.com"
                        className={`${errors.email ? "border-red-500" : ""}`}
                      />
                      {errors.email && (
                        <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 text-white font-bold text-lg py-6"
                    >
                      {isSubmitting ? "Enviando..." : "Quiero Registrar Mi Farmacia"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
              )}
              </motion.div>
              </div>
              </section>
              )}

              {/* Footer */}
      <footer className="bg-gradient-to-br from-gray-800 to-gray-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
              <Heart className="w-7 h-7 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-bold">Farmaguinea</h2>
          </div>
          
          <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
            La plataforma digital que conecta farmacias con pacientes en Guinea Ecuatorial
          </p>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-gray-300">
            <a href="mailto:info@farmaguinea.com" className="hover:text-white transition-colors flex items-center gap-2">
              <span>📧</span>
              <span>info@farmaguinea.com</span>
            </a>
            <span className="hidden md:inline">•</span>
            <a href="https://www.farmaguinea.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors flex items-center gap-2">
              <span>🌐</span>
              <span>www.farmaguinea.com</span>
            </a>
          </div>

          {/* Iconos App Stores */}
          <div className="mt-8 flex items-center justify-center gap-4">
            <div className="opacity-70 hover:opacity-100 transition-opacity cursor-not-allowed">
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" 
                alt="Google Play Store" 
                className="h-12"
              />
            </div>
            <div className="opacity-70 hover:opacity-100 transition-opacity cursor-not-allowed">
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" 
                alt="App Store" 
                className="h-12"
              />
            </div>
          </div>
          <p className="text-gray-400 text-xs mt-2">Próximamente disponible en App Store y Google Play</p>
          
          <div className="mt-8 pt-8 border-t border-gray-700 text-gray-400 text-sm">
            <p>© 2025 Farmaguinea. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}