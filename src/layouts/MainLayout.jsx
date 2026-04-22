import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Echo from '../echo';

const MainLayout = () => {
    const location = useLocation();
    const navigate = useNavigate();

    // Estado de sesión
    const [usuario, setUsuario] = useState(null);

    // Estado para Notificaciones
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    // Estado para Toasts
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Leer sesión del localStorage al montar y al cambiar de ruta
    useEffect(() => {
        const userData = localStorage.getItem('user_data');
        if (userData) setUsuario(JSON.parse(userData));
        else setUsuario(null);
    }, [location.pathname]);

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
    };

    const handleLogout = async() => {
        try {
        await axios.post(
            `${import.meta.env.VITE_API_URL}/api/logout`,
            {},
            { headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` } }
        );
    } catch {
        // Si falla igual limpiamos localmente
    } finally {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
        setUsuario(null);
        showToast('Sesión cerrada correctamente', 'success');
        navigate('/login');
    }
    };

    // Menú según rol
    const menuItems = usuario
        ? usuario.admin
            ? [
                { name: 'Inicio', path: '/' },
                { name: 'Administrar', path: '/admin' },
                { name: 'Caseta', path: '/caseta' },
                { name: 'Chat', path: '/chat' },
                { name: 'Encuestas', path: '/encuestas' },
            ]
            : [
                { name: 'Inicio', path: '/' },
                { name: 'Chat', path: '/chat' },
                { name: 'Encuestas', path: '/encuestas' },
            ]
        : [
            { name: 'Inicio', path: '/' },
        ];

    useEffect(() => {
        const channel = Echo.channel('chat');
        const onMessage = (e) => {
            if (location.pathname !== '/chat') {
                const body = typeof e.message === 'string' ? e.message : '';
                const from = e.username ?? 'Alguien';
                setUnreadCount(prev => prev + 1);
                const newNotif = {
                    id: Date.now(),
                    text: `Mensaje de ${from}`,
                    preview: body.length > 30 ? `${body.substring(0, 30)}…` : body || '—',
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                };
                setNotifications(prev => [newNotif, ...prev].slice(0, 5));
                showToast('Nuevo mensaje en el chat', 'info');
            }
        };
        channel.listen('.message.sent', onMessage);
        return () => channel.stopListening('.message.sent', onMessage);
    }, [location.pathname]);

    useEffect(() => {
        if (location.pathname === '/chat') {
            setUnreadCount(0);
            setIsMenuOpen(false);
        }
    }, [location.pathname]);

    return (
        <div className="flex h-screen bg-[#F0F4ED] relative overflow-hidden font-sans">
            
            {/* TOASTS */}
            <div className={`fixed bottom-8 right-8 z-[200] transition-all duration-500 transform ${
                toast.show ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0 pointer-events-none'
            }`}>
                <div className={`px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 border ${
                    toast.type === 'success'
                        ? 'bg-[#A6C894] border-white/50 text-[#111827]'
                        : toast.type === 'info'
                            ? 'bg-white border-[#889C54]/40 text-[#111827]'
                            : 'bg-[#E76C78] border-white/50 text-white'
                }`}>
                    <span className="text-xl">{toast.type === 'success' ? '✅' : toast.type === 'info' ? '💬' : '📩'}</span>
                    <p className="font-bold text-sm tracking-wide">{toast.message}</p>
                </div>
            </div>

            {/* SIDEBAR */}
            <aside className="w-72 bg-[#889C54] text-white flex flex-col shadow-2xl z-40 relative">
                <div className="p-8 flex items-center gap-4">
                    <div className="bg-white/20 p-3 rounded-xl shadow-inner backdrop-blur-sm">
                        <span className="text-2xl">🏠</span>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-white leading-none">Condos</h1>
                        <h1 className="text-xl font-bold tracking-tight text-[#F8C053] leading-none">Siempreviva</h1>
                    </div>
                </div>

                <nav className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto">
                    {menuItems.map(item => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${
                                location.pathname === item.path 
                                    ? 'bg-white/20 text-white shadow-sm border border-white/10' 
                                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                            }`}
                        >
                            {item.name === 'Inicio' && '📊 '}
                            {item.name === 'Administrar' && '⚙️ '}
                            {item.name === 'Caseta' && '🛡️ '}
                            {item.name === 'Chat' && '💬 '}
                            {item.name === 'Encuestas' && '🗳️ '}
                            {item.name}
                        </Link>
                    ))}
                </nav>

                <div className="p-6 border-t border-white/10">
                    {usuario ? (
                        <div className="space-y-4">
                            {/* Notificaciones y Usuario */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold">
                                        {usuario.admin ? '👑' : '👤'}
                                    </div>
                                    <div className="overflow-hidden">
                                        <p className="text-xs text-white/60 uppercase tracking-wider font-bold">Logueado como</p>
                                        <p className="text-sm font-medium truncate w-32" title={usuario.email}>{usuario.email}</p>
                                    </div>
                                </div>
                                <div className="relative">
                                    <button
                                        type="button"
                                        aria-label={unreadCount > 0 ? `Notificaciones, ${unreadCount} sin leer` : 'Notificaciones'}
                                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                                        className={`hover:bg-white/20 p-2 rounded-xl transition-all relative ${
                                            unreadCount > 0 ? 'ring-2 ring-[#F8C053] ring-offset-2 ring-offset-[#889C54] scale-105' : ''
                                        }`}
                                    >
                                        🔔
                                        {unreadCount > 0 && (
                                            <span className="absolute -top-1 -right-1 flex h-5 w-5">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E76C78] opacity-75"></span>
                                                <span className="relative inline-flex rounded-full h-5 w-5 bg-[#E76C78] text-white text-[10px] items-center justify-center font-bold">
                                                    {unreadCount}
                                                </span>
                                            </span>
                                        )}
                                    </button>

                                    {/* Dropdown Notificaciones */}
                                    {isMenuOpen && (
                                        <div className="absolute bottom-full left-0 mb-4 w-72 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-[60] text-gray-800 origin-bottom-left">
                                            <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center">
                                                <span className="font-bold text-gray-700">Notificaciones</span>
                                                <button
                                                    onClick={() => { setNotifications([]); setUnreadCount(0); }}
                                                    className="text-[10px] text-[#E76C78] font-bold uppercase"
                                                >
                                                    Limpiar
                                                </button>
                                            </div>
                                            <div className="max-h-64 overflow-y-auto">
                                                {notifications.length === 0 ? (
                                                    <div className="p-6 text-center text-gray-400 text-sm">Sin novedades</div>
                                                ) : (
                                                    notifications.map(n => (
                                                        <Link key={n.id} to="/chat" className="block px-5 py-4 hover:bg-[#F0F4ED] border-b border-gray-50 transition-colors">
                                                            <div className="flex justify-between font-bold text-[#889C54] text-sm">
                                                                <span>{n.text}</span>
                                                                <span className="text-[10px] text-gray-400 font-normal">{n.time}</span>
                                                            </div>
                                                            <p className="text-xs text-gray-500 truncate">{n.preview}</p>
                                                        </Link>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            <button
                                onClick={handleLogout}
                                className="w-full bg-[#E76C78] hover:bg-[#d15b67] text-white px-5 py-3 rounded-xl font-bold shadow-md transition-all active:scale-95 text-sm"
                            >
                                Cerrar sesión
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="block w-full text-center bg-[#F8C053] hover:bg-[#e6b043] text-[#111827] px-6 py-3 rounded-xl font-bold shadow-md transition-all active:scale-95"
                        >
                            Iniciar Sesión
                        </Link>
                    )}
                </div>
            </aside>

            {/* CONTENIDO PRINCIPAL */}
            <main key={location.pathname} className="flex-1 overflow-y-auto p-10 relative">
                {/* Elementos decorativos de fondo */}
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#A6C894]/20 rounded-full blur-[100px] pointer-events-none"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#F4AD9A]/20 rounded-full blur-[100px] pointer-events-none"></div>
                
                <div className="relative z-10 max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <Outlet context={{ showToast, usuario, setUsuario }} />
                </div>
            </main>
        </div>
    );
};

export default MainLayout;