import { useState } from 'react';
import { useOutletContext, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect } from 'react';
import axios from 'axios';



const InputField = ({ name, type, placeholder, value, onChange, error }) => (
    <div className="flex flex-col space-y-1 w-full">
        <input
            name={name}
            type={type}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            className={`w-full py-2 border-b-2 outline-none transition-colors bg-transparent ${error ? 'border-red-500' : 'border-gray-300 focus:border-[#889C54]'
                }`}
        />
        {error && (
            <span className="text-[10px] text-red-500 font-bold animate-pulse">{error}</span>
        )}
    </div>
);



const Login = () => {
    const { showToast, setUsuario } = useOutletContext();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({ email: '', pass: '' });

    const [mostrarRecuperacion, setMostrarRecuperacion] = useState(false);
    const [pasoRecuperacion, setPasoRecuperacion] = useState(1); // 1=email, 2=codigo+pass
    const [emailRecuperacion, setEmailRecuperacion] = useState('');
    const [codigoRecuperacion, setCodigoRecuperacion] = useState('');
    const [passNueva, setPassNueva] = useState('');
    const [passNuevaConfirmacion, setPassNuevaConfirmacion] = useState('');
    const [loadingRecuperacion, setLoadingRecuperacion] = useState(false);

    const [mostrarRegistro, setMostrarRegistro] = useState(false);
    const [regData, setRegData] = useState({ nombre: '', apellido_p: '', email: '', pass: '', is_admin: false });
    // Mostrar mensaje si viene de activar cuenta
    useEffect(() => {
        if (searchParams.get('verified') === '1') {
            showToast('¡Correo verificado! Ya puedes iniciar sesión', 'success');
        }
    }, []);

    const validateField = (name, value) => {
        let error = '';
        if (name === 'email') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (value.length > 0 && !emailRegex.test(value)) error = 'Correo no válido';
        }
        if (name === 'pass') {
            if (value.length > 0 && value.length < 6) error = 'Mínimo 6 caracteres';
        }
        setErrors(prev => ({ ...prev, [name]: error }));
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        validateField(name, value);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const hasErrors = Object.values(errors).some(e => e !== '');
        if (hasErrors) return showToast('Revisa los campos en rojo', 'error');

        setLoading(true);
        try {
            const { data } = await axios.post(
                `${import.meta.env.VITE_API_URL}/api/login`,
                {
                    ...formData,
                    dispositivo: `${navigator.platform} - ${navigator.userAgent.split(')')[0].split('(')[1]}`
                }

            );

            // Guardar token y datos del usuario
            localStorage.setItem('auth_token', data.access_token);
            localStorage.setItem('user_data', JSON.stringify(data.user));

            showToast(`¡Bienvenido!`, 'success');

            // Redirigir según rol
            if (data.user.admin) {
                navigate('/admin');
            } else {
                navigate('/');
            }

        } catch (error) {
            const msg = error.response?.data?.message || 'Error de conexión';
            showToast(msg, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleRegisterSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/register`, regData);
            showToast('¡Registro exitoso! Por favor revisa tu correo para verificar tu cuenta.', 'success');
            setMostrarRegistro(false);
            setRegData({ nombre: '', apellido_p: '', email: '', pass: '', is_admin: false });
        } catch (error) {
            const msg = error.response?.data?.message || error.response?.data?.error || 'Error al registrarse';
            showToast(msg, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleSolicitarCodigo = async (e) => {
        e.preventDefault();
        setLoadingRecuperacion(true);
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/recuperar-password`, {
                email: emailRecuperacion
            });
            showToast('Código enviado, revisa tu correo', 'success');
            setPasoRecuperacion(2);
        } catch (error) {
            const msg = error.response?.data?.message || 'Error al enviar el código';
            showToast(msg, 'error');
        } finally {
            setLoadingRecuperacion(false);
        }
    };
    const handleVerificarCodigo = async (e) => {
        e.preventDefault();
        setLoadingRecuperacion(true);
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/verificar-codigo`, {
                email: emailRecuperacion,
                codigo: codigoRecuperacion,
            });
            // Código válido — avanzar al paso 3
            setPasoRecuperacion(3);
        } catch (error) {
            const msg = error.response?.data?.message || 'Código incorrecto o expirado';
            showToast(msg, 'error');
        } finally {
            setLoadingRecuperacion(false);
        }
    };
    const handleRestablecerConCodigo = async (e) => {
        e.preventDefault();
        if (passNueva.length < 6) return showToast('Mínimo 6 caracteres', 'error');
        if (passNueva !== passNuevaConfirmacion) return showToast('Las contraseñas no coinciden', 'error');

        setLoadingRecuperacion(true);
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/restablecer-password`, {
                email: emailRecuperacion,
                codigo: codigoRecuperacion,
                pass_nueva: passNueva,
                pass_nueva_confirmation: passNuevaConfirmacion,
            });
            showToast('¡Contraseña actualizada! Inicia sesión', 'success');
            // Limpiar sesión local por si estaba logueado
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_data');
            setUsuario(null);
            // Resetear estado
            setMostrarRecuperacion(false);
            setPasoRecuperacion(1);
            setEmailRecuperacion('');
            setCodigoRecuperacion('');
            setPassNueva('');
            setPassNuevaConfirmacion('');
        } catch (error) {
            const msg = error.response?.data?.message || 'Código incorrecto o expirado';
            showToast(msg, 'error');
        } finally {
            setLoadingRecuperacion(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto bg-white/40 backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px] border border-white/60 mt-10 relative">

            {/* Branding */}
            <div className="flex-1 flex flex-col items-center justify-center p-12 bg-[#889C54]/10 relative overflow-hidden">
                <div className="w-32 h-32 bg-white/60 rounded-2xl shadow-lg flex items-center justify-center mb-6 border border-white/50 backdrop-blur-sm">
                    <span className="text-5xl">🏠</span>
                </div>
                <h2 className="text-3xl font-bold text-[#889C54] tracking-tight">Condos Siempreviva</h2>
                <p className="text-[#889C54]/70 text-sm mt-2 uppercase tracking-widest font-bold">Seguridad y Hogar</p>
                <div className="mt-8 bg-white/50 border border-white/60 rounded-2xl p-4 max-w-xs text-center backdrop-blur-sm shadow-sm">
                    <p className="text-sm text-[#889C54] font-medium">
                        El acceso a este sistema es exclusivo para residentes y administradores registrados.
                    </p>
                </div>
            </div>

            {/* Formulario */}
            <div className="flex-1 p-12 flex flex-col justify-center bg-white/60 backdrop-blur-md relative z-10">
                <div className="mb-10">
                    <h3 className="text-4xl font-black text-gray-800 leading-tight">¡Hola!</h3>
                    <p className="text-gray-500 mt-2 font-medium">Ingresa para gestionar tu comunidad.</p>
                </div>

                {!mostrarRegistro ? (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <InputField
                            name="email"
                            type="email"
                            placeholder="Correo electrónico"
                            value={formData.email}
                            onChange={handleChange}
                            error={errors.email}
                        />
                        <InputField
                            name="pass"
                            type="password"
                            placeholder="Contraseña"
                            value={formData.pass}
                            onChange={handleChange}
                            error={errors.pass}
                        />

                        <button
                            disabled={loading || Object.values(errors).some(e => e !== '')}
                            type="submit"
                            className={`w-full py-4 rounded-xl font-black text-white shadow-xl transition-all active:scale-95 mt-4 ${loading ? 'bg-gray-300' : 'bg-[#E76C78] hover:bg-[#d15b67]'
                                }`}
                        >
                            {loading ? 'CARGANDO...' : 'INICIAR SESIÓN'}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                        <div className="flex gap-4">
                            <InputField
                                name="nombre"
                                type="text"
                                placeholder="Nombre"
                                value={regData.nombre}
                                onChange={(e) => setRegData({...regData, nombre: e.target.value})}
                            />
                            <InputField
                                name="apellido_p"
                                type="text"
                                placeholder="Apellido Paterno"
                                value={regData.apellido_p}
                                onChange={(e) => setRegData({...regData, apellido_p: e.target.value})}
                            />
                        </div>
                        <InputField
                            name="email"
                            type="email"
                            placeholder="Correo electrónico"
                            value={regData.email}
                            onChange={(e) => setRegData({...regData, email: e.target.value})}
                        />
                        <InputField
                            name="pass"
                            type="password"
                            placeholder="Contraseña"
                            value={regData.pass}
                            onChange={(e) => setRegData({...regData, pass: e.target.value})}
                        />
                        
                        <div className="flex items-center gap-2 mt-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
                            <input 
                                type="checkbox" 
                                id="is_admin" 
                                checked={regData.is_admin}
                                onChange={(e) => setRegData({...regData, is_admin: e.target.checked})}
                                className="w-5 h-5 text-[#889C54] rounded border-gray-300 focus:ring-[#889C54]"
                            />
                            <label htmlFor="is_admin" className="text-sm font-medium text-gray-700 cursor-pointer select-none">
                                Registrarme como Administrador
                            </label>
                        </div>

                        <button
                            disabled={loading || !regData.nombre || !regData.email || regData.pass.length < 6}
                            type="submit"
                            className={`w-full py-4 rounded-xl font-black text-white shadow-xl transition-all active:scale-95 mt-4 ${loading ? 'bg-gray-300' : 'bg-[#E76C78] hover:bg-[#d15b67]'
                                }`}
                        >
                            {loading ? 'REGISTRANDO...' : 'CREAR CUENTA'}
                        </button>
                    </form>
                )}

                <div className="mt-8 pt-6 border-t border-gray-50 text-center">
                    {mostrarRecuperacion ? (
                        <div className="space-y-4">

                            {/* PASO 1 — Solicitar código */}
                            {pasoRecuperacion === 1 && (
                                <form onSubmit={handleSolicitarCodigo} className="space-y-4">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Ingresa tu correo y te enviaremos un código de 6 dígitos.
                                    </p>
                                    <input
                                        type="email"
                                        placeholder="Correo electrónico"
                                        value={emailRecuperacion}
                                        onChange={(e) => setEmailRecuperacion(e.target.value)}
                                        className="w-full py-2 border-b-2 border-gray-300 focus:border-[#889C54] outline-none transition-colors bg-transparent text-sm"
                                        required
                                    />
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={() => { setMostrarRecuperacion(false); setPasoRecuperacion(1); }}
                                            className="flex-1 py-2 rounded-xl font-bold text-gray-400 hover:text-gray-600 transition-colors text-sm"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            disabled={loadingRecuperacion}
                                            type="submit"
                                            className={`flex-1 py-2 rounded-xl font-bold text-white transition-all text-sm ${loadingRecuperacion ? 'bg-gray-300' : 'bg-[#F8C053] hover:bg-[#e6b043] text-gray-900'
                                                }`}
                                        >
                                            {loadingRecuperacion ? 'Enviando...' : 'Enviar código'}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {/* PASO 2 — Validar código */}
                            {pasoRecuperacion === 2 && (
                                <form onSubmit={handleVerificarCodigo} className="space-y-4">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Ingresa el código que enviamos a <strong>{emailRecuperacion}</strong>.
                                    </p>
                                    <input
                                        type="text"
                                        placeholder="000000"
                                        value={codigoRecuperacion}
                                        onChange={(e) => setCodigoRecuperacion(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        className="w-full py-2 border-b-2 border-gray-300 focus:border-[#889C54] outline-none transition-colors bg-transparent text-center tracking-widest font-bold text-lg"
                                        maxLength={6}
                                        required
                                    />
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setPasoRecuperacion(1)}
                                            className="flex-1 py-2 rounded-xl font-bold text-gray-400 hover:text-gray-600 transition-colors text-sm"
                                        >
                                            Atrás
                                        </button>
                                        <button
                                            disabled={loadingRecuperacion || codigoRecuperacion.length !== 6}
                                            type="submit"
                                            className={`flex-1 py-2 rounded-xl font-bold text-white transition-all text-sm ${loadingRecuperacion || codigoRecuperacion.length !== 6
                                                ? 'bg-gray-300' : 'bg-[#F8C053] hover:bg-[#e6b043] text-gray-900'
                                                }`}
                                        >
                                            {loadingRecuperacion ? 'Verificando...' : 'Verificar código'}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {/* PASO 3 — Nueva contraseña */}
                            {pasoRecuperacion === 3 && (
                                <form onSubmit={handleRestablecerConCodigo} className="space-y-4">
                                    <p className="text-sm text-gray-500 font-medium">
                                        Elige una nueva contraseña segura.
                                    </p>
                                    <input
                                        type="password"
                                        placeholder="Nueva contraseña"
                                        value={passNueva}
                                        onChange={(e) => setPassNueva(e.target.value)}
                                        className="w-full py-2 border-b-2 border-gray-300 focus:border-[#889C54] outline-none transition-colors bg-transparent text-sm"
                                        required
                                    />
                                    <input
                                        type="password"
                                        placeholder="Confirmar contraseña"
                                        value={passNuevaConfirmacion}
                                        onChange={(e) => setPassNuevaConfirmacion(e.target.value)}
                                        className="w-full py-2 border-b-2 border-gray-300 focus:border-[#889C54] outline-none transition-colors bg-transparent text-sm"
                                        required
                                    />
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setPasoRecuperacion(2)}
                                            className="flex-1 py-2 rounded-xl font-bold text-gray-400 hover:text-gray-600 transition-colors text-sm"
                                        >
                                            Atrás
                                        </button>
                                        <button
                                            disabled={loadingRecuperacion}
                                            type="submit"
                                            className={`flex-1 py-2 rounded-xl font-bold text-white transition-all text-sm ${loadingRecuperacion ? 'bg-gray-300' : 'bg-[#F8C053] hover:bg-[#e6b043] text-gray-900'
                                                }`}
                                        >
                                            {loadingRecuperacion ? 'Guardando...' : 'Cambiar contraseña'}
                                        </button>
                                    </div>
                                </form>
                            )}

                        </div>
                    ) : (
                        <div className="space-y-2">
                            {mostrarRegistro ? (
                                <p className="text-sm text-gray-400">
                                    ¿Ya tienes una cuenta?{' '}
                                    <button
                                        onClick={() => setMostrarRegistro(false)}
                                        className="text-sm font-semibold text-[#E76C78] hover:underline transition-colors"
                                    >
                                        Inicia sesión
                                    </button>
                                </p>
                            ) : (
                                <>
                                    <p className="text-sm text-gray-400">
                                        ¿No tienes acceso?{' '}
                                        <button
                                            onClick={() => setMostrarRegistro(true)}
                                            className="text-sm font-semibold text-[#E76C78] hover:underline transition-colors"
                                        >
                                            Crea una cuenta nueva
                                        </button>
                                    </p>
                                    <button
                                        onClick={() => setMostrarRecuperacion(true)}
                                        className="text-sm font-semibold text-[#E76C78] hover:underline transition-colors block mx-auto mt-2"
                                    >
                                        ¿Olvidaste tu contraseña?
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Login;