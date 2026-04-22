import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import axios from 'axios';
import Echo from '../echo';

const Encuestas = () => {
    const { showToast, usuario } = useOutletContext();
    const [encuestas, setEncuestas] = useState([]);
    const [loading, setLoading] = useState(true);


    const [mostrarFormulario, setMostrarFormulario] = useState(false);
    const [nuevaPregunta, setNuevaPregunta] = useState('');
    const [opciones, setOpciones] = useState(['', '']);

    const fetchEncuestas = async () => {
        try {
            const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/api/encuestas`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
            });
            setEncuestas(data);
        } catch (error) {
            const msg = error.response?.data?.message || 'Error al cargar encuestas';
            showToast(msg, 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEncuestas();

        const channel = Echo.channel('encuestas');
        const onEncuestaActualizada = (e) => {
            const raw = e.encuesta;
            setEncuestas(prev => {
                const nid = Number(raw?.id);
                if (!Number.isFinite(nid)) return prev;

                if (raw.activa === false || raw.activa === 0) {
                    return prev.filter(enc => Number(enc.id) !== nid);
                }

                const existe = prev.some(enc => Number(enc.id) === nid);
                if (existe) {
                    return prev.map(enc =>
                        Number(enc.id) === nid
                            ? { ...enc, ...raw, id: nid, haVotado: enc.haVotado }
                            : enc
                    );
                }
                return [{ ...raw, id: nid }, ...prev];
            });
        };
        channel.listen('.encuesta.actualizada', onEncuestaActualizada);

        return () => channel.stopListening('.encuesta.actualizada', onEncuestaActualizada);
    }, []);

    const handleVote = async (encuestaId, opcionId) => {
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/encuestas/${encuestaId}/vote`, {
                opcion_id: opcionId
            }, {
                headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
            });
            
            await fetchEncuestas();
            showToast('¡Voto registrado!', 'success');
        } catch (error) {
            const msg = error.response?.data?.message || 'Error al votar';
            showToast(msg, 'error');
        }
    };

    const handleCrearEncuesta = async (e) => {
        e.preventDefault();
        const opcionesValidas = opciones.filter(op => op.trim() !== '');
        if (opcionesValidas.length < 2) {
            return showToast('Debes añadir al menos 2 opciones', 'error');
        }

        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/encuestas`, {
                pregunta: nuevaPregunta,
                opciones: opcionesValidas
            }, {
                headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
            });
            
            showToast('Encuesta creada exitosamente', 'success');
            setMostrarFormulario(false);
            setNuevaPregunta('');
            setOpciones(['', '']);
            
            fetchEncuestas();
        } catch (error) {
            const msg = error.response?.data?.message || 'Error al crear la encuesta';
            showToast(msg, 'error');
        }
    };

    const handleCloseEncuesta = async (id) => {
        if (!confirm('¿Seguro que quieres cerrar esta encuesta?')) return;
        try {
            await axios.patch(`${import.meta.env.VITE_API_URL}/api/encuestas/${id}/close`, {}, {
                headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
            });
            showToast('Encuesta cerrada', 'success');
            fetchEncuestas();
        } catch (error) {
            const msg = error.response?.data?.message || 'Error al cerrar la encuesta';
            showToast(msg, 'error');
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-3xl font-black text-gray-800 tracking-tight">Encuestas Comunitarias</h1>
                    <p className="text-gray-500 mt-1">Participa en las decisiones de tu condominio en tiempo real.</p>
                </div>
                {usuario?.admin && (
                    <button
                        onClick={() => setMostrarFormulario(!mostrarFormulario)}
                        className="bg-[#E76C78] hover:bg-[#d15b67] text-white px-6 py-3 rounded-xl font-bold shadow-md transition-all active:scale-95"
                    >
                        {mostrarFormulario ? 'Cancelar' : '+ Nueva Encuesta'}
                    </button>
                )}
            </div>

            {mostrarFormulario && usuario?.admin && (
                <div className="bg-white p-8 rounded-2xl shadow-lg border border-blue-100 animate-in fade-in slide-in-from-top-4">
                    <h2 className="text-xl font-bold text-gray-800 mb-6 border-b pb-2">Crear nueva encuesta</h2>
                    <form onSubmit={handleCrearEncuesta} className="space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Pregunta principal</label>
                            <input
                                type="text"
                                required
                                value={nuevaPregunta}
                                onChange={e => setNuevaPregunta(e.target.value)}
                                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#889C54] outline-none transition-all bg-gray-50 focus:bg-white"
                                placeholder="Ej: ¿De qué color pintamos la fachada?"
                            />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Opciones</label>
                            <div className="space-y-3">
                                {opciones.map((opcion, index) => (
                                    <div key={index} className="flex gap-2">
                                        <input
                                            type="text"
                                            value={opcion}
                                            onChange={e => {
                                                const nuevasOpciones = [...opciones];
                                                nuevasOpciones[index] = e.target.value;
                                                setOpciones(nuevasOpciones);
                                            }}
                                            className="flex-1 p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#889C54] outline-none bg-gray-50 focus:bg-white"
                                            placeholder={`Opción ${index + 1}`}
                                            required={index < 2}
                                        />
                                        {index >= 2 && (
                                            <button 
                                                type="button"
                                                onClick={() => setOpciones(opciones.filter((_, i) => i !== index))}
                                                className="bg-red-100 text-red-500 px-4 rounded-xl font-bold hover:bg-red-200 transition-colors"
                                            >
                                                X
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpciones([...opciones, ''])}
                                className="mt-3 text-[#E76C78] font-bold text-sm hover:underline"
                            >
                                + Añadir otra opción
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-[#E76C78] hover:bg-[#d15b67] text-white py-4 rounded-xl font-black shadow-lg transition-all active:scale-95"
                        >
                            PUBLICAR ENCUESTA
                        </button>
                    </form>
                </div>
            )}

            <div className="space-y-6">
                {loading ? (
                    <div className="text-center py-12 text-gray-400 font-bold animate-pulse">Cargando encuestas...</div>
                ) : encuestas.length === 0 ? (
                    <div className="bg-white p-12 rounded-2xl shadow-sm border border-gray-100 text-center">
                        <span className="text-6xl block mb-4">📊</span>
                        <h3 className="text-xl font-bold text-gray-700">No hay encuestas activas</h3>
                        <p className="text-gray-400 mt-2">Cuando el administrador publique una encuesta, aparecerá aquí.</p>
                    </div>
                ) : (
                    encuestas.map(encuesta => (
                        <div key={encuesta.id} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative overflow-hidden">
                            <div className="absolute left-0 top-0 bottom-0 w-2 bg-[#E76C78]"></div>
                            
                            <div className="flex justify-between items-start mb-6 pl-4">
                                <div>
                                    <h3 className="text-2xl font-bold text-gray-800">{encuesta.pregunta}</h3>
                                    <p className="text-xs text-gray-400 font-medium mt-1 uppercase tracking-wider">
                                        Publicada por {encuesta.creador} • {encuesta.total_votos} votos totales
                                    </p>
                                </div>
                                {usuario?.admin && encuesta.activa && (
                                    <button 
                                        onClick={() => handleCloseEncuesta(encuesta.id)}
                                        className="text-xs font-bold text-red-500 bg-red-50 px-3 py-1 rounded-full border border-red-100 hover:bg-red-100 transition-colors"
                                    >
                                        Cerrar Encuesta
                                    </button>
                                )}
                                {!encuesta.activa && (
                                    <span className="text-xs font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                                        Cerrada
                                    </span>
                                )}
                            </div>

                            <div className="space-y-3 pl-4">
                                {encuesta.opciones.map(opcion => {
                                    const porcentaje = encuesta.total_votos > 0 
                                        ? Math.round((opcion.votos / encuesta.total_votos) * 100) 
                                        : 0;
                                    
                                    return (
                                        <div key={opcion.id} className="relative group">
                                            <button
                                                disabled={encuesta.haVotado || !encuesta.activa}
                                                onClick={() => handleVote(encuesta.id, opcion.id)}
                                                className={`w-full text-left p-4 rounded-xl border relative overflow-hidden transition-all
                                                    ${encuesta.haVotado || !encuesta.activa 
                                                        ? 'border-gray-200 bg-gray-50 cursor-default' 
                                                        : 'border-[#A6C894]/50 hover:border-[#889C54] hover:shadow-md cursor-pointer bg-white'
                                                    }
                                                `}
                                            >
                                                {/* Barra de progreso de fondo */}
                                                {(encuesta.haVotado || !encuesta.activa) && (
                                                    <div 
                                                        className="absolute top-0 left-0 bottom-0 bg-[#A6C894]/30 transition-all duration-1000 ease-out"
                                                        style={{ width: `${porcentaje}%` }}
                                                    ></div>
                                                )}
                                                
                                                <div className="relative flex justify-between items-center z-10">
                                                    <span className="font-semibold text-gray-700">{opcion.texto}</span>
                                                    {(encuesta.haVotado || !encuesta.activa) && (
                                                        <span className="font-bold text-[#889C54] bg-white/80 px-2 py-1 rounded-md text-sm">
                                                            {porcentaje}% <span className="text-xs text-gray-400 font-normal">({opcion.votos})</span>
                                                        </span>
                                                    )}
                                                </div>
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            {encuesta.haVotado && (
                                <p className="text-center text-sm font-bold text-green-500 mt-6 bg-green-50 py-2 rounded-lg pl-4">
                                    ✓ Gracias por tu voto
                                </p>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default Encuestas;
