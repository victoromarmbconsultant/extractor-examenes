import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { procesarImagenExamen } from '../utils/imageProcessor';
import './CapturaPatron.css';

const CapturaPatron = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [tipoMensaje, setTipoMensaje] = useState(''); // 'success' o 'error'

  useEffect(() => {
    console.log('📷 Componente CapturaPatron montado');
    console.log('📷 Estado inicial - Cámara:', isCameraOn ? 'ON' : 'OFF');
    
    // Limpiar stream al desmontar el componente
    return () => {
      console.log('📷 Componente CapturaPatron desmontado - Limpiando recursos');
      if (stream) {
        stream.getTracks().forEach(track => {
          console.log('📷 Deteniendo track:', track.kind);
          track.stop();
        });
      }
    };
  }, [stream]);

  const encenderCamara = async () => {
    console.log('📷 [ENCENDER] Iniciando solicitud de acceso a cámara...');
    try {
      setMensaje('');
      
      const constraints = {
        video: { 
          facingMode: 'environment', // Cámara trasera en móviles
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      
      console.log('📷 [ENCENDER] Constraints:', JSON.stringify(constraints, null, 2));
      console.log('📷 [ENCENDER] Verificando disponibilidad de mediaDevices...');
      console.log('📷 [ENCENDER] navigator.mediaDevices disponible:', !!navigator.mediaDevices);
      
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('📷 [ENCENDER] ✅ Acceso a cámara concedido');
      console.log('📷 [ENCENDER] Stream tracks:', mediaStream.getTracks().map(t => ({
        kind: t.kind,
        label: t.label,
        enabled: t.enabled,
        readyState: t.readyState
      })));
      
      setStream(mediaStream);
      setIsCameraOn(true);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        console.log('📷 [ENCENDER] Video element configurado');
        
        videoRef.current.addEventListener('loadedmetadata', () => {
          console.log('📷 [ENCENDER] Video metadata cargado:', {
            videoWidth: videoRef.current.videoWidth,
            videoHeight: videoRef.current.videoHeight
          });
        });
      }
      
      setMensaje('Cámara encendida correctamente');
      setTipoMensaje('success');
      console.log('📷 [ENCENDER] ✅ Cámara encendida exitosamente');
    } catch (error) {
      console.error('📷 [ENCENDER] ❌ Error al acceder a la cámara:', error);
      console.error('📷 [ENCENDER] ❌ Error name:', error.name);
      console.error('📷 [ENCENDER] ❌ Error message:', error.message);
      setMensaje('Error al acceder a la cámara. Verifica los permisos.');
      setTipoMensaje('error');
    }
  };

  const apagarCamara = () => {
    console.log('📷 [APAGAR] Iniciando apagado de cámara...');
    if (stream) {
      stream.getTracks().forEach(track => {
        console.log('📷 [APAGAR] Deteniendo track:', track.kind, track.label);
        track.stop();
      });
      setStream(null);
      setIsCameraOn(false);
      
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        console.log('📷 [APAGAR] Video element limpiado');
      }
      
      setMensaje('Cámara apagada');
      setTipoMensaje('success');
      console.log('📷 [APAGAR] ✅ Cámara apagada exitosamente');
    } else {
      console.log('📷 [APAGAR] ⚠️ No hay stream activo para apagar');
    }
  };

  const escanearPatron = async () => {
    console.log('📸 [ESCANEAR] Iniciando escaneo de patrón...');
    
    if (!isCameraOn || !videoRef.current) {
      console.log('📸 [ESCANEAR] ❌ Error: Cámara no está encendida o video no disponible');
      setMensaje('Primero debes encender la cámara');
      setTipoMensaje('error');
      return;
    }

    setIsScanning(true);
    setMensaje('Capturando imagen...');
    console.log('📸 [ESCANEAR] Estado: Capturando imagen...');

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      console.log('📸 [ESCANEAR] Dimensiones del video:', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight
      });
      
      // Configurar canvas con las dimensiones del video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      console.log('📸 [ESCANEAR] Canvas configurado:', {
        width: canvas.width,
        height: canvas.height
      });
      
      // Dibujar el frame actual del video en el canvas
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      console.log('📸 [ESCANEAR] Imagen dibujada en canvas');
      
      // Procesar la imagen usando OCR para reconocer texto
      setMensaje('Reconociendo texto en la imagen (esto puede tomar unos segundos)...');
      console.log('📸 [ESCANEAR] Iniciando reconocimiento OCR...');
      
      try {
        // Procesar la imagen con OCR
        const respuestas = await procesarImagenExamen(canvas);
        
        console.log('📸 [ESCANEAR] Respuestas detectadas:', respuestas);
        
        // Validar que se detectaron al menos algunas respuestas
        const respuestasDetectadas = Object.values(respuestas).filter(r => r !== null).length;
        console.log(`📸 [ESCANEAR] Total de respuestas detectadas: ${respuestasDetectadas}/10`);
        
        if (respuestasDetectadas === 0) {
          setMensaje('No se detectaron respuestas. Asegúrate de que la imagen esté clara y contenga números de reactivo (1-10) y letras (A, B, C, D).');
          setTipoMensaje('error');
          setIsScanning(false);
          return;
        }
        
        setMensaje(`Detectadas ${respuestasDetectadas} respuestas. Guardando patrón...`);
        
        // Convertir canvas a blob
        canvas.toBlob(async (blob) => {
        if (!blob) {
          console.error('📸 [ESCANEAR] ❌ Error: No se pudo crear el blob');
          setMensaje('Error al capturar la imagen');
          setTipoMensaje('error');
          setIsScanning(false);
          return;
        }

        console.log('📸 [ESCANEAR] Blob creado:', {
          size: blob.size,
          type: blob.type
        });

        // Crear FormData para enviar la imagen y las respuestas detectadas
        const formData = new FormData();
        formData.append('imagen', blob, 'patronbase.jpg');
        formData.append('respuestas', JSON.stringify(respuestas));
        console.log('📸 [ESCANEAR] FormData creado con imagen y respuestas, enviando al backend...');
        console.log('📸 [ESCANEAR] Respuestas a enviar:', respuestas);

        try {
          const startTime = Date.now();
          const response = await axios.post('/api/guardar-patron', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          const endTime = Date.now();
          
          console.log('📸 [ESCANEAR] ✅ Respuesta del backend recibida:', {
            status: response.status,
            data: response.data,
            tiempo: `${endTime - startTime}ms`
          });

          if (response.data.success) {
            const respuestasTexto = Object.entries(respuestas)
              .filter(([_, v]) => v !== null)
              .map(([r, o]) => `R${r}:${o}`)
              .join(', ');
            setMensaje(`Patrón guardado. Respuestas: ${respuestasTexto || 'Ninguna detectada'}`);
            setTipoMensaje('success');
            console.log('📸 [ESCANEAR] ✅ Patrón guardado exitosamente');
          } else {
            setMensaje('Error al guardar el patrón base');
            setTipoMensaje('error');
            console.error('📸 [ESCANEAR] ❌ Error en respuesta del servidor');
          }
        } catch (error) {
          console.error('📸 [ESCANEAR] ❌ Error al enviar imagen al backend:', error);
          console.error('📸 [ESCANEAR] ❌ Error details:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
          });
          setMensaje('Error al guardar el patrón. Verifica que el servidor esté corriendo.');
          setTipoMensaje('error');
        } finally {
          setIsScanning(false);
          console.log('📸 [ESCANEAR] Proceso de escaneo finalizado');
        }
      }, 'image/jpeg', 0.9);
      
      } catch (error) {
        console.error('📸 [ESCANEAR] ❌ Error al procesar imagen con OCR:', error);
        console.error('📸 [ESCANEAR] ❌ Stack trace:', error.stack);
        setMensaje('Error al reconocer texto en la imagen. Verifica que la imagen esté clara y bien iluminada.');
        setTipoMensaje('error');
        setIsScanning(false);
      }
      
    } catch (error) {
      console.error('📸 [ESCANEAR] ❌ Error al capturar imagen:', error);
      console.error('📸 [ESCANEAR] ❌ Stack trace:', error.stack);
      setMensaje('Error al procesar la imagen');
      setTipoMensaje('error');
      setIsScanning(false);
    }
  };

  return (
    <div className="captura-patron">
      <div className="video-container">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={isCameraOn ? 'video-active' : 'video-inactive'}
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        {!isCameraOn && (
          <div className="video-placeholder">
            <p>La cámara está apagada</p>
            <p className="placeholder-hint">Presiona "Encender" para activar la cámara</p>
          </div>
        )}
      </div>

      <div className="controles">
        <button
          onClick={encenderCamara}
          disabled={isCameraOn || isScanning}
          className="btn btn-encender"
        >
          📷 Encender
        </button>
        
        <button
          onClick={apagarCamara}
          disabled={!isCameraOn || isScanning}
          className="btn btn-apagar"
        >
          ⏹️ Apagar
        </button>
        
        <button
          onClick={escanearPatron}
          disabled={!isCameraOn || isScanning}
          className="btn btn-escanear"
        >
          {isScanning ? '⏳ Escaneando...' : '📸 Escanear Patrón'}
        </button>
      </div>

      {mensaje && (
        <div className={`mensaje ${tipoMensaje}`}>
          {mensaje}
        </div>
      )}
    </div>
  );
};

export default CapturaPatron;
