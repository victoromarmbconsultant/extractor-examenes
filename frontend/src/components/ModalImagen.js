import React, { useState, useRef } from 'react';
import { procesarImagenExamen } from '../utils/imageProcessor';
import axios from 'axios';
import './ModalImagen.css';

const ModalImagen = ({ onCerrar }) => {
  const [imagen, setImagen] = useState(null);
  const [imagenPreview, setImagenPreview] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [mostrarRespuestas, setMostrarRespuestas] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [tipoMensaje, setTipoMensaje] = useState('');
  const [nombreAlumno, setNombreAlumno] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'image/png') {
        setMensaje('Por favor, sube un archivo PNG');
        setTipoMensaje('error');
        return;
      }
      
      setImagen(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagenPreview(event.target.result);
        setMensaje('Imagen cargada correctamente');
        setTipoMensaje('success');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubir = () => {
    fileInputRef.current?.click();
  };

  const handleGenerarPatron = async () => {
    if (!imagenPreview) {
      setMensaje('Primero debes subir una imagen');
      setTipoMensaje('error');
      return;
    }

    setProcesando(true);
    setMensaje('Procesando imagen para generar patrón...');
    
    try {
      // Crear canvas con la imagen
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        
        // Procesar con OCR (solo genera/actualiza respuestas, no guarda aún)
        const respuestasDetectadas = await procesarImagenExamen(canvas);
        setRespuestas(respuestasDetectadas);
        setMostrarRespuestas(true);
        setMensaje('Patrón generado. Revisa las respuestas antes de guardar el patrón.');
        setTipoMensaje('success');
        setProcesando(false);
      };
      img.src = imagenPreview;
    } catch (error) {
      console.error('Error al generar patrón:', error);
      setMensaje('Error al procesar la imagen');
      setTipoMensaje('error');
      setProcesando(false);
    }
  };

  const handleComprobarRespuestas = async () => {
    if (!imagenPreview) {
      setMensaje('Primero debes subir una imagen');
      setTipoMensaje('error');
      return;
    }

    setProcesando(true);
    setMensaje('Analizando imagen y extrayendo respuestas...');
    setMostrarRespuestas(false);
    
    try {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        
        // Procesar con OCR
        const respuestasDetectadas = await procesarImagenExamen(canvas);
        setRespuestas(respuestasDetectadas);
        setMostrarRespuestas(true);
        setMensaje('Respuestas extraídas. Revisa y valida los resultados');
        setTipoMensaje('success');
        setProcesando(false);
      };
      img.src = imagenPreview;
    } catch (error) {
      console.error('Error al comprobar respuestas:', error);
      setMensaje('Error al procesar la imagen');
      setTipoMensaje('error');
      setProcesando(false);
    }
  };

  const handleGuardarPatron = async () => {
    if (!mostrarRespuestas || Object.keys(respuestas).length === 0) {
      setMensaje('Primero debes comprobar las respuestas');
      setTipoMensaje('error');
      return;
    }

    // Contar respuestas válidas
    const respuestasValidas = Object.values(respuestas).filter(r => r !== null).length;
    if (respuestasValidas === 0) {
      setMensaje('No hay respuestas válidas para guardar');
      setTipoMensaje('error');
      return;
    }

    setProcesando(true);
    setMensaje('Guardando patrón en el archivo de calificaciones...');
    
    try {
      // Enviar al backend para guardar como PATRON
      const formData = new FormData();
      formData.append('imagen', imagen, 'patron.png');
      formData.append('respuestas', JSON.stringify(respuestas));
      
      const response = await axios.post('/api/guardar-patron', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      if (response.data.success) {
        setMensaje('Patrón guardado correctamente como primer registro del CSV');
        setTipoMensaje('success');
      } else {
        setMensaje('Error al guardar el patrón');
        setTipoMensaje('error');
      }
      
      setProcesando(false);
    } catch (error) {
      console.error('Error al guardar patrón:', error);
      setMensaje('Error al guardar el patrón');
      setTipoMensaje('error');
      setProcesando(false);
    }
  };

  const handleGuardarExamen = async () => {
    if (!mostrarRespuestas || Object.keys(respuestas).length === 0) {
      setMensaje('Primero debes comprobar las respuestas del examen');
      setTipoMensaje('error');
      return;
    }

    // Contar respuestas válidas
    const respuestasValidas = Object.values(respuestas).filter(r => r !== null).length;
    if (respuestasValidas === 0) {
      setMensaje('No hay respuestas válidas para guardar el examen');
      setTipoMensaje('error');
      return;
    }

    setProcesando(true);
    setMensaje('Guardando examen...');
    
    try {
      // Enviar al backend para guardar como registro de examen
      const formData = new FormData();
      formData.append('imagen', imagen, 'examen.png');
      formData.append('respuestas', JSON.stringify(respuestas));
      formData.append('esPatron', 'false');
      if (nombreAlumno) {
        formData.append('nombre', nombreAlumno);
      }
      
      const response = await axios.post('/api/guardar-examen', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      if (response.data.success) {
        setMensaje(`Examen guardado correctamente. ${respuestasValidas} respuestas detectadas. Calificación: ${response.data.total}`);
        setTipoMensaje('success');
        // Limpiar después de guardar
        setTimeout(() => {
          setImagen(null);
          setImagenPreview(null);
          setRespuestas({});
          setMostrarRespuestas(false);
          setNombreAlumno('');
          setMensaje('');
        }, 2000);
      } else {
        setMensaje('Error al guardar el examen');
        setTipoMensaje('error');
      }
      
      setProcesando(false);
    } catch (error) {
      console.error('Error al guardar examen:', error);
      setMensaje('Error al guardar el examen');
      setTipoMensaje('error');
      setProcesando(false);
    }
  };

  const actualizarRespuesta = (reactivo, letra) => {
    setRespuestas(prev => ({
      ...prev,
      [reactivo]: letra
    }));
  };

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>
        <button className="modal-cerrar" onClick={onCerrar}>×</button>
        
        <h2 className="modal-titulo">Subir Imagen PNG</h2>
        
        {/* Botón Subir (sin cambios) */}
        <div className="modal-botones">
          <div className="botones-row">
            <button 
              className="btn-modal btn-subir" 
              onClick={handleSubir}
              disabled={procesando}
            >
              📤 Subir
            </button>
          </div>

          {/* Fila 1: flujo de PATRÓN */}
          <div className="botones-row">
            <button 
              className="btn-modal btn-generar" 
              onClick={handleGenerarPatron}
              disabled={!imagenPreview || procesando}
            >
              {procesando ? '⏳ Procesando...' : '✨ Generar Patrón'}
            </button>
            
            <button 
              className="btn-modal btn-comprobar" 
              onClick={handleComprobarRespuestas}
              disabled={!imagenPreview || procesando}
            >
              {procesando ? '⏳ Analizando...' : '🔍 Comprobar Respuestas'}
            </button>
            
            <button 
              className="btn-modal btn-guardar" 
              onClick={handleGuardarPatron}
              disabled={!mostrarRespuestas || procesando}
            >
              💾 Guardar Patrón
            </button>
          </div>

          {/* Fila 2: flujo de EXAMEN */}
          <div className="botones-row">
            <button 
              className="btn-modal btn-comprobar" 
              onClick={handleComprobarRespuestas}
              disabled={!imagenPreview || procesando}
            >
              {procesando ? '⏳ Analizando...' : '📝 Comprobar Examen'}
            </button>
            
            <button 
              className="btn-modal btn-guardar" 
              onClick={handleGuardarExamen}
              disabled={!mostrarRespuestas || procesando}
            >
              💾 Guardar Examen
            </button>

            <button 
              className="btn-modal btn-salir-modal" 
              onClick={onCerrar}
              disabled={procesando}
            >
              🚪 Salir
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        {imagenPreview && (
          <div className="imagen-preview">
            <img src={imagenPreview} alt="Preview" />
          </div>
        )}

        {/* Nombre del alumno para guardar examen */}
        <div className="nombre-alumno-container">
          <label>Nombre del alumno para Guardar Examen:</label>
          <input
            type="text"
            value={nombreAlumno}
            onChange={(e) => setNombreAlumno(e.target.value)}
            placeholder="Ej. VICTOR MUNOZ"
          />
        </div>

        {mostrarRespuestas && (
          <div className="respuestas-container">
            <h3>Respuestas Detectadas (Valida y corrige si es necesario):</h3>
            <div className="respuestas-grid">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(reactivo => (
                <div key={reactivo} className="respuesta-item">
                  <label>Reactivo {reactivo}:</label>
                  <select
                    value={respuestas[reactivo] || ''}
                    onChange={(e) => actualizarRespuesta(reactivo, e.target.value || null)}
                    className="select-respuesta"
                  >
                    <option value="">--</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {mensaje && (
          <div className={`mensaje-modal ${tipoMensaje}`}>
            {mensaje}
          </div>
        )}
      </div>
    </div>
  );
};

export default ModalImagen;
