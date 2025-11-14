import { useState, useEffect, useCallback } from "react";
import { StockItem } from "@/entities/StockItem";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Package, AlertTriangle } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const StockForm = ({ stockItem, onSubmit, onCancel, medicines, pharmacyId }) => {
    const [formData, setFormData] = useState({
        pharmacy_id: pharmacyId,
        medicine_id: "",
        price: "",
        quantity: ""
    });

    useEffect(() => {
        if (stockItem) {
            setFormData({
                pharmacy_id: stockItem.pharmacy_id || pharmacyId,
                medicine_id: stockItem.medicine_id || "",
                price: stockItem.price?.toString() || "",
                quantity: stockItem.quantity?.toString() || ""
            });
        }
    }, [stockItem, pharmacyId]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit({
            ...formData,
            price: parseFloat(formData.price),
            quantity: parseInt(formData.quantity)
        });
    };

    return (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <form onSubmit={handleSubmit}>
                <Card className="mt-4">
                    <CardHeader><CardTitle>{stockItem ? "Editar Stock" : "Añadir Stock"}</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="medicine">Medicamento</Label>
                            <Select value={formData.medicine_id} onValueChange={(value) => setFormData({ ...formData, medicine_id: value })} required>
                                <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                <SelectContent>{medicines.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="price">Precio (XAF)</Label>
                            <Input id="price" type="number" step="1" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="quantity">Cantidad</Label>
                            <Input id="quantity" type="number" value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} required />
                        </div>
                    </CardContent>
                    <div className="flex justify-end gap-3 p-6">
                        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                        <Button type="submit" className="bg-purple-600 hover:bg-purple-700">Guardar</Button>
                    </div>
                </Card>
            </form>
        </motion.div>
    );
};

export default function StockManager({ pharmacyId, allMedicines }) {
    const [stockItems, setStockItems] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingStock, setEditingStock] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadStock = useCallback(async () => {
        setLoading(true);
        try {
            const data = await StockItem.filter({ pharmacy_id: pharmacyId }, "-created_date");
            setStockItems(data);
        } catch (error) {
            console.error("Error loading stock items:", error);
        }
        setLoading(false);
    }, [pharmacyId]);

    useEffect(() => {
        loadStock();
    }, [loadStock]);

    const getMedicineName = (medicineId) => allMedicines.find(m => m.id === medicineId)?.name || 'Desconocido';

    const handleAddNew = () => { setEditingStock(null); setShowForm(true); };
    const handleEdit = (stock) => { setEditingStock(stock); setShowForm(true); };
    const handleCancel = () => { setShowForm(false); setEditingStock(null); };

    const handleDelete = async (id) => {
        if (window.confirm("¿Seguro que quieres eliminar este item del stock?")) {
            try { await StockItem.delete(id); loadStock(); } catch (e) { console.error("Error:", e); }
        }
    };

    const handleSubmit = async (formData) => {
        try {
            if (editingStock) {
                await StockItem.update(editingStock.id, formData);
            } else {
                await StockItem.create(formData);
            }
            handleCancel();
            loadStock();
        } catch (error) { console.error("Error saving stock:", error); }
    };

    return (
        <div>
            <div className="flex justify-end mb-4">
                <Button onClick={handleAddNew}><Plus className="w-4 h-4 mr-2" />Añadir al Stock</Button>
            </div>
            <AnimatePresence>{showForm && <StockForm {...{ stockItem: editingStock, onSubmit: handleSubmit, onCancel: handleCancel, medicines: allMedicines, pharmacyId }} />}</AnimatePresence>
            
            <div className="mt-6 space-y-4">
                {loading ? <p>Cargando stock...</p> : stockItems.length === 0 ? (
                    <div className="text-center py-8"><Package className="w-12 h-12 text-gray-300 mx-auto" /><p className="mt-2 text-gray-500">Esta farmacia no tiene stock registrado.</p></div>
                ) : (
                    stockItems.map((stock) => (
                        <motion.div key={stock.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border rounded-lg p-4 flex justify-between items-center">
                            <div>
                                <h4 className="font-semibold">{getMedicineName(stock.medicine_id)}</h4>
                                <div className="flex items-center gap-4 text-sm mt-1">
                                    <span className="font-bold text-emerald-600">{stock.price?.toLocaleString('es-ES')} XAF</span>
                                    <Badge variant={stock.quantity > 10 ? "default" : "secondary"} className={stock.quantity > 10 ? "bg-emerald-100 text-emerald-700" : stock.quantity > 0 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}>
                                        {stock.quantity > 0 ? <Package className="w-3 h-3 mr-1" /> : <AlertTriangle className="w-3 h-3 mr-1" />}
                                        {stock.quantity > 0 ? `${stock.quantity} en stock` : 'Agotado'}
                                    </Badge>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" size="icon" onClick={() => handleEdit(stock)}><Pencil className="w-4 h-4" /></Button>
                                <Button variant="destructive" size="icon" onClick={() => handleDelete(stock.id)}><Trash2 className="w-4 h-4" /></Button>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>
        </div>
    );
}