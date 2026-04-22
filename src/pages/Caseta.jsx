import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import axios from 'axios';

const useAuth = () => {
    const token = localStorage.getItem('auth_token');
    return { token };
};

const api = (token) => axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: { Authorization: `Bearer ${token}` },
});

const initialForm = {
    placa: '',
    marca: '',
    modelo: '',
    es_residente: false,
};

const Caseta = () => {
    const { token } = useAuth();
    const { showToast } = useOutletContext();
    const [ingresos, setIngresos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [editandoId, setEditandoId] = useState(null);
    const [formData, setFormData] = useState(initialForm);

    const cargarIngresos = async () => {
        try {
            const { data } = await api(token).get('/api/admin/caseta/ingresos');
            setIngresos(data);
        } catch {
            showToast('Error al cargar ingresos de autos', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        cargarIngresos();
    }, []);

    const limpiarFormulario = () => {
        setFormData(initialForm);
        setEditandoId(null);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setGuardando(true);

        const payload = {
            ...formData,
            placa: formData.placa.trim().toUpperCase(),
            marca: formData.marca.trim(),
            modelo: formData.modelo.trim(),
        };

        try {
            if (editandoId) {
                await api(token).put(`/api/admin/caseta/ingresos/${editandoId}`, payload);
                showToast('Ingreso actualizado correctamente', 'success');
            } else {
                await api(token).post('/api/admin/caseta/ingresos', payload);
                showToast('Ingreso registrado correctamente', 'success');
            }
            limpiarFormulario();
            cargarIngresos();
        } catch (err) {
            showToast(err.response?.data?.message || 'Error al guardar ingreso', 'error');
        } finally {
            setGuardando(false);
        }
    };

    const editarIngreso = (ingreso) => {
        setEditandoId(ingreso.id);
        setFormData({
            placa: ingreso.placa ?? '',
            marca: ingreso.marca ?? '',
            modelo: ingreso.modelo ?? '',
            es_residente: Boolean(ingreso.es_residente),
        });
    };

    const eliminarIngreso = async (id) => {
        if (!window.confirm('¿Seguro que quieres eliminar este ingreso?')) return;
        try {
            await api(token).delete(`/api/admin/caseta/ingresos/${id}`);
            showToast('Ingreso eliminado correctamente', 'success');
            if (editandoId === id) limpiarFormulario();
            cargarIngresos();
        } catch {
            showToast('Error al eliminar ingreso', 'error');
        }
    };

    return (
        <div className="space-y-8">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-[#889C54] px-8 py-6 text-white">
                    <h2 className="text-2xl font-black">Caseta</h2>
                    <p className="text-blue-100 text-sm mt-1">Registro y control de ingresos de autos</p>
                </div>

                <div className="p-8">
                    <form onSubmit={handleSubmit} className="grid md:grid-cols-4 gap-4 items-end">
                        <div>
                            <label className="text-xs font-bold text-gray-500">Placa *</label>
                            <input
                                name="placa"
                                value={formData.placa}
                                onChange={handleChange}
                                required
                                maxLength={15}
                                className="w-full p-3 bg-gray-50 rounded-xl outline-none focus:ring-2 focus:ring-[#E76C78]"
                                placeholder="ABC-123"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500">Marca *</label>
                            <input
                                name="marca"
                                value={formData.marca}
                                onChange={handleChange}
                                required
                                maxLength={100}
                                className="w-full p-3 bg-gray-50 rounded-xl outline-none focus:ring-2 focus:ring-[#E76C78]"
                                placeholder="Toyota"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500">Modelo *</label>
                            <input
                                name="modelo"
                                value={formData.modelo}
                                onChange={handleChange}
                                required
                                maxLength={100}
                                className="w-full p-3 bg-gray-50 rounded-xl outline-none focus:ring-2 focus:ring-[#E76C78]"
                                placeholder="Corolla"
                            />
                        </div>
                        <div className="flex items-center gap-3 pb-3">
                            <input
                                id="es_residente"
                                type="checkbox"
                                name="es_residente"
                                checked={formData.es_residente}
                                onChange={handleChange}
                                className="w-4 h-4 accent-[#E76C78]"
                            />
                            <label htmlFor="es_residente" className="text-sm font-semibold text-gray-700">
                                Pertenece a residente
                            </label>
                        </div>

                        <div className="md:col-span-4 flex gap-3">
                            <button
                                type="submit"
                                disabled={guardando}
                                className={`px-6 py-3 rounded-xl text-white font-bold transition-colors ${
                                    guardando ? 'bg-gray-300' : 'bg-[#E76C78] hover:bg-[#d15b67]'
                                }`}
                            >
                                {guardando ? 'Guardando...' : editandoId ? 'Actualizar ingreso' : 'Registrar ingreso'}
                            </button>
                            {editandoId && (
                                <button
                                    type="button"
                                    onClick={limpiarFormulario}
                                    className="px-6 py-3 rounded-xl bg-gray-100 text-gray-700 font-bold hover:bg-gray-200 transition-colors"
                                >
                                    Cancelar edición
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            </div>

            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
                <h3 className="text-xl font-black text-gray-800 mb-6">Ingresos registrados</h3>

                {loading ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="w-8 h-8 border-4 border-[#E76C78] border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : ingresos.length === 0 ? (
                    <p className="text-gray-400 text-center py-10 font-semibold">No hay ingresos registrados aún.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-100 text-gray-400 text-left">
                                    <th className="pb-3 font-semibold">Placa</th>
                                    <th className="pb-3 font-semibold">Marca</th>
                                    <th className="pb-3 font-semibold">Modelo</th>
                                    <th className="pb-3 font-semibold">Residente</th>
                                    <th className="pb-3 font-semibold">Fecha registro</th>
                                    <th className="pb-3 font-semibold">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {ingresos.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="py-4 font-semibold text-gray-800">{item.placa}</td>
                                        <td className="py-4 text-gray-600">{item.marca}</td>
                                        <td className="py-4 text-gray-600">{item.modelo}</td>
                                        <td className="py-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                                item.es_residente
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-yellow-100 text-yellow-700'
                                            }`}>
                                                {item.es_residente ? 'Si' : 'No'}
                                            </span>
                                        </td>
                                        <td className="py-4 text-gray-500">
                                            {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                                        </td>
                                        <td className="py-4">
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => editarIngreso(item)}
                                                    className="text-xs px-3 py-1 rounded-lg bg-blue-50 text-blue-600 font-bold hover:bg-blue-100 transition-colors"
                                                >
                                                    Editar
                                                </button>
                                                <button
                                                    onClick={() => eliminarIngreso(item.id)}
                                                    className="text-xs px-3 py-1 rounded-lg bg-red-50 text-red-600 font-bold hover:bg-red-100 transition-colors"
                                                >
                                                    Eliminar
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Caseta;
