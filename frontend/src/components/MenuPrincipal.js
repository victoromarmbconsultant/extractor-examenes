import React, { useState } from 'react';
import CapturaPatron from './CapturaPatron';
import ModalImagen from './ModalImagen';
import './MenuPrincipal.css';

const MenuPrincipal = () => {
  const [vistaActiva, setVistaActiva] = useState(null); // null, 'camara', 'imagen'
  const [mostrarModalImagen, setMostrarModalImagen] = useState(false);

  const handleCamara = () => {
    setVistaActiva('camara');
  };

  const handleImagen = () => {
    setMostrarModalImagen(true);
  };

  const handleSalir = () => {
    setVistaActiva(null);
    setMostrarModalImagen(false);
  };

  const cerrarModal = () => {
    setMostrarModalImagen(false);
  };

  // Si hay una vista activa, mostrarla
  if (vistaActiva === 'camara') {
    return (
      <div className="menu-principal">
        <button className="btn-salir" onClick={handleSalir}>
          ← Volver al Menú
        </button>
        <CapturaPatron />
      </div>
    );
  }

  // Vista principal con los 3 botones
  return (
    <div className="menu-principal">
      <div className="menu-botones">
        <button className="btn-menu btn-camara" onClick={handleCamara}>
          📷 CÁMARA
        </button>
        <button className="btn-menu btn-imagen" onClick={handleImagen}>
          🖼️ IMAGEN
        </button>
        <button className="btn-menu btn-salir-menu" onClick={handleSalir}>
          🚪 SALIR
        </button>
      </div>

      {mostrarModalImagen && (
        <ModalImagen onCerrar={cerrarModal} />
      )}
    </div>
  );
};

export default MenuPrincipal;
