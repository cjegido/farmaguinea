import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  Store,
  Clock,
  Package,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  MapPin,
  Phone,
} from 'lucide-react';

const STEPS = [
  { key: 'profile', label: 'Perfil', icon: Store },
  { key: 'hours', label: 'Horarios', icon: Clock },
  { key: 'stock', label: 'Stock Inicial', icon: Package },
  { key: 'done', label: 'Listo', icon: CheckCircle2 },
];

export default function PharmacyOnboarding() {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');

  // Hours
  const [openingHours, setOpeningHours] = useState('');
  const [is24h, setIs24h] = useState(false);

  // Initial stock
  const [stockItems, setStockItems] = useState([]);
  const [newStock, setNewStock] = useState({ medicineName: '', price: '', quantity: '', expiry: '' });

  useEffect(() => {
    loadPharmacy();
  }, []);

  const loadPharmacy = async () => {
    const phId = user?.pharmacy_id || user?.data?.pharmacy_id;
    if (!phId) {
      setLoading(false);
      return;
    }
    try {
      const ph = await base44.entities.Pharmacy.get(phId);
      setPharmacy(ph);
      setName(ph.name || '');
      setAddress(ph.address || '');
      setCity(ph.city || '');
      setPhone(ph.phone || '');
      setDescription(ph.description || '');
      setOpeningHours(ph.opening_hours || '');
      setIs24h(ph.is_24h || false);
    } catch (err) {
      console.error('Error cargando farmacia:', err);
    }
    setLoading(false);
  };

  const handleSaveProfile = async () => {
    if (!name.trim() || !address.trim()) {
      toast.error('Nombre y direccion son obligatorios');
      return;
    }
    setSaving(true);
    try {
      await base44.entities.Pharmacy.update(pharmacy.id, {
        name: name.trim(),
        address: address.trim(),
        city: city.trim(),
        phone: phone.trim(),
        description: description.trim(),
      });
      toast.success('Perfil actualizado');
      setStep(1);
    } catch (err) {
      toast.error('Error al guardar');
    }
    setSaving(false);
  };

  const handleSaveHours = async () => {
    setSaving(true);
    try {
      await base44.entities.Pharmacy.update(pharmacy.id, {
        opening_hours: openingHours.trim(),
        is_24h: is24h,
      });
      toast.success('Horarios guardados');
      setStep(2);
    } catch (err) {
      toast.error('Error al guardar');
    }
    setSaving(false);
  };

  const handleAddStockItem = () => {
    if (!newStock.medicineName || !newStock.price || !newStock.quantity) return;
    setStockItems([...stockItems, { ...newStock, id: Date.now().toString() }]);
    setNewStock({ medicineName: '', price: '', quantity: '', expiry: '' });
  };

  const handleRemoveStockItem = (id) => {
    setStockItems(stockItems.filter((s) => s.id !== id));
  };

  const handleSaveStock = async () => {
    setSaving(true);
    try {
      for (const item of stockItems) {
        const medName = item.medicineName.trim();
        if (!medName) continue;

        const existing = await base44.entities.Medicine.filter({ name: medName }, null, 1);
        let medicine;
        if (existing.length > 0) {
          medicine = existing[0];
        } else {
          medicine = await base44.entities.Medicine.create({
            name: medName,
            barcode: `onboarding_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          });
        }

        await base44.entities.StockItem.create({
          pharmacy_id: pharmacy.id,
          medicine_id: medicine.id,
          price: parseFloat(item.price) || 0,
          quantity: parseInt(item.quantity) || 0,
          expiry_date: item.expiry || '2027-01-01',
          last_updated_by_pharmacy: new Date().toISOString(),
        });
      }
      toast.success(`${stockItems.length} productos guardados`);
      setStep(3);
    } catch (err) {
      toast.error('Error al guardar el stock');
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!pharmacy) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <Store className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-slate-700 mb-2">Sin farmacia asignada</h2>
          <p className="text-sm text-slate-500">
            Contacta al administrador para completar el registro de tu farmacia.
          </p>
        </div>
      </div>
    );
  }

  const StepIcon = STEPS[step].icon;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const isActive = i === step;
              const isDone = i < step;
              return (
                <div key={s.key} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : isActive
                          ? 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-500'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                    </div>
                    <span
                      className={`text-[10px] mt-1 ${
                        isActive ? 'text-emerald-700 font-medium' : 'text-slate-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div
                      className={`w-8 h-0.5 mx-1 mt-[-12px] ${
                        i < step ? 'bg-emerald-600' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        {step === 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-emerald-600" />
                <CardTitle className="text-lg">Informacion de la Farmacia</CardTitle>
              </div>
              <p className="text-sm text-slate-500">
                Completa los datos de tu farmacia para que los clientes te encuentren.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Nombre de la farmacia *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Farmacia..." className="mt-1" />
              </div>
              <div>
                <Label>Direccion *</Label>
                <div className="relative mt-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Calle, barrio..." className="pl-10" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Ciudad</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ej: Malabo" className="mt-1" />
                </div>
                <div>
                  <Label>Telefono</Label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+240..." className="pl-10" />
                  </div>
                </div>
              </div>
              <div>
                <Label>Descripcion</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Breve descripcion de tu farmacia..." className="mt-1 h-20" />
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveProfile} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
                  {saving ? 'Guardando...' : 'Siguiente'}
                  {!saving && <ChevronRight className="h-4 w-4 ml-1" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 1 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-emerald-600" />
                <CardTitle className="text-lg">Horarios de Atencion</CardTitle>
              </div>
              <p className="text-sm text-slate-500">
                Indica tus horarios para que los clientes sepan cuando visitarte.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                <div>
                  <p className="font-medium text-sm text-slate-700">Abierto 24 horas</p>
                  <p className="text-xs text-slate-500">Farmacia de guardia</p>
                </div>
                <Switch checked={is24h} onCheckedChange={setIs24h} />
              </div>

              {!is24h && (
                <div>
                  <Label>Horario de apertura</Label>
                  <Textarea
                    value={openingHours}
                    onChange={(e) => setOpeningHours(e.target.value)}
                    placeholder="Ej: Lunes a Viernes: 8:00 - 20:00&#10;Sabados: 8:00 - 14:00&#10;Domingos: Cerrado"
                    className="mt-1 h-28"
                  />
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(0)}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
                </Button>
                <Button onClick={handleSaveHours} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
                  {saving ? 'Guardando...' : 'Siguiente'}
                  {!saving && <ChevronRight className="h-4 w-4 ml-1" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-emerald-600" />
                <CardTitle className="text-lg">Stock Inicial</CardTitle>
              </div>
              <p className="text-sm text-slate-500">
                Añade los medicamentos que tienes disponibles y sus precios.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Add stock form */}
              <div className="p-3 bg-slate-50 rounded-lg space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Medicamento *</Label>
                    <Input
                      value={newStock.medicineName}
                      onChange={(e) => setNewStock({ ...newStock, medicineName: e.target.value })}
                      placeholder="Nombre"
                      className="h-9 text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Precio (XAF) *</Label>
                    <Input
                      type="number"
                      value={newStock.price}
                      onChange={(e) => setNewStock({ ...newStock, price: e.target.value })}
                      placeholder="500"
                      className="h-9 text-sm mt-0.5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Cantidad *</Label>
                    <Input
                      type="number"
                      value={newStock.quantity}
                      onChange={(e) => setNewStock({ ...newStock, quantity: e.target.value })}
                      placeholder="10"
                      className="h-9 text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Caducidad</Label>
                    <Input
                      type="date"
                      value={newStock.expiry}
                      onChange={(e) => setNewStock({ ...newStock, expiry: e.target.value })}
                      className="h-9 text-sm mt-0.5"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={handleAddStockItem}
                  disabled={!newStock.medicineName || !newStock.price || !newStock.quantity}
                  variant="outline"
                  className="w-full h-9 text-sm text-emerald-600 border-emerald-200"
                >
                  <Plus className="h-4 w-4 mr-1" /> Añadir
                </Button>
              </div>

              {/* Stock list */}
              {stockItems.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 font-medium">
                    {stockItems.length} producto{stockItems.length !== 1 ? 's' : ''} añadido{stockItems.length !== 1 ? 's' : ''}
                  </p>
                  <div className="divide-y divide-slate-100 border rounded-lg overflow-hidden">
                    {stockItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between px-3 py-2 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-slate-700 truncate">{item.medicineName}</p>
                          <p className="text-xs text-slate-500">
                            {item.price} XAF x {item.quantity}
                            {item.expiry ? ` | Cad: ${item.expiry}` : ''}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-slate-400 hover:text-red-500"
                          onClick={() => handleRemoveStockItem(item.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
                </Button>
                <Button
                  onClick={handleSaveStock}
                  disabled={saving || stockItems.length === 0}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {saving ? 'Guardando...' : 'Finalizar'}
                  {!saving && <CheckCircle2 className="h-4 w-4 ml-1" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardContent className="text-center py-10">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-800 mb-2">Farmacia configurada</h2>
              <p className="text-sm text-slate-500 mb-6 max-w-xs mx-auto">
                Tu farmacia <strong>{pharmacy.name}</strong> esta lista. Ya puedes gestionar tu stock desde el panel de control.
              </p>
              <div className="flex flex-col gap-2 max-w-[200px] mx-auto">
                <Button
                  onClick={() => { window.location.href = '/mi-farmacia'; }}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  <Store className="h-4 w-4 mr-2" />
                  Ir al Panel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => { window.location.href = '/buscar'; }}
                >
                  <Package className="h-4 w-4 mr-2" />
                  Buscar Medicamentos
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}