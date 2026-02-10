import React, { useEffect } from 'react';
import './App.css';
import MenuPrincipal from './components/MenuPrincipal';

function App() {
  useEffect(() => {
    console.log('========================================');
    console.log('🚀 Aplicación React iniciada');
    console.log('📅 Fecha/Hora:', new Date().toISOString());
    console.log('🌐 URL actual:', window.location.href);
    console.log('========================================');
    
    // Verificar conexión con el backend
    const verificarBackend = async () => {
      try {
        const response = await fetch('http://localhost:3003/api/obtener-patron');
        console.log('✅ Backend accesible - Status:', response.status);
      } catch (error) {
        console.error('❌ Error al conectar con el backend:', error.message);
        console.error('⚠️ Asegúrate de que el servidor backend esté corriendo en http://localhost:3003');
      }
    };
    
    verificarBackend();
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>Sistema de Calificación Automática de Exámenes</h1>
        <p className="subtitle">Sistema de Captura y Análisis de Exámenes</p>
      </header>
      <main>
        <MenuPrincipal />
      </main>
    </div>
  );
}

export default App;
