// src/pages/Inicio.jsx
const Inicio = () => {
  return (
    <div 
      className="relative w-full min-h-[75vh] rounded-3xl shadow-2xl overflow-hidden flex items-center justify-center border-4 border-white/50"
      style={{ 
        backgroundImage: 'url("https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Capa de superposición para mejorar legibilidad */}
      <div className="absolute inset-0 bg-black/10"></div>

      {/* Mensaje de Bienvenida con Glassmorphism */}
      <div className="relative z-10 bg-[#889C54]/40 backdrop-blur-xl border border-white/50 text-white text-center py-10 px-12 rounded-3xl shadow-2xl max-w-3xl mx-4 transition-transform hover:scale-105 duration-300">
        <h2 className="text-4xl md:text-5xl font-black tracking-tight drop-shadow-md">
          ¡Bienvenido Vecino de Siempreviva!
        </h2>
      </div>
    </div>
  );
};

export default Inicio;