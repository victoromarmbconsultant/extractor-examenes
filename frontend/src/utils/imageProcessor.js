import Tesseract from 'tesseract.js';

/**
 * Procesa una imagen usando OCR para reconocer números de reactivo y letras de respuesta
 * Mejorado para detectar mejor números y letras en formato vertical
 */
export const procesarImagenExamen = async (canvas) => {
  console.log('🖼️ [PROCESAR OCR] Iniciando reconocimiento de texto...');
  console.log('🖼️ [PROCESAR OCR] Dimensiones:', { width: canvas.width, height: canvas.height });

  // Aplicar preprocesamiento para mejorar el OCR
  const canvasProcesado = preprocesarImagen(canvas);
  
  const respuestas = {};
  
  // Inicializar todas las respuestas como null
  for (let i = 1; i <= 10; i++) {
    respuestas[i] = null;
  }

  try {
    // Realizar OCR en la imagen con configuración mejorada
    console.log('🖼️ [PROCESAR OCR] Ejecutando OCR con Tesseract...');
    
    const { data: { text, words, lines, paragraphs } } = await Tesseract.recognize(canvasProcesado, 'eng', {
      logger: m => {
        if (m.status === 'recognizing text') {
          console.log(`🖼️ [PROCESAR OCR] Progreso: ${Math.round(m.progress * 100)}%`);
        }
      },
      // Configuración mejorada para reconocer números y letras
      tessedit_char_whitelist: '0123456789ABCD',
      psm: 6, // Assume a single uniform block of text
    });

    console.log('🖼️ [PROCESAR OCR] ✅ Texto reconocido completo:');
    console.log('🖼️ [PROCESAR OCR] Texto completo:', text);
    console.log('🖼️ [PROCESAR OCR] Total de palabras detectadas:', words.length);
    console.log('🖼️ [PROCESAR OCR] Total de líneas detectadas:', lines.length);
    
    // Mostrar todas las palabras detectadas con sus posiciones
    console.log('🖼️ [PROCESAR OCR] Palabras detectadas:');
    words.forEach((word, idx) => {
      console.log(`  [${idx}] "${word.text}" - Pos: (${word.bbox.x0}, ${word.bbox.y0}) - Confianza: ${word.confidence}`);
    });

    // Método 1: Buscar patrones en el texto completo
    console.log('🖼️ [PROCESAR OCR] Método 1: Buscando patrones en texto...');
    const patrones = [
      /(\d+)\s*[:\-\.]?\s*([ABCD])/gi,  // "1 A", "2: B", "3-B", "4. C", etc.
      /(\d+)\s+([ABCD])/gi,  // "1  A" (con espacios)
      /(\d+)([ABCD])/gi,  // "1A", "2B" (sin espacios)
      /^(\d+)\s*([ABCD])$/gmi,  // Líneas que solo contienen número y letra
    ];

    for (const patron of patrones) {
      let match;
      // Resetear el índice del regex
      patron.lastIndex = 0;
      while ((match = patron.exec(text)) !== null) {
        const numeroReactivo = parseInt(match[1], 10);
        const letraRespuesta = match[2].toUpperCase();

        if (numeroReactivo >= 1 && numeroReactivo <= 10 && ['A', 'B', 'C', 'D'].includes(letraRespuesta)) {
          respuestas[numeroReactivo] = letraRespuesta;
          console.log(`🖼️ [PROCESAR OCR] ✅ Reactivo ${numeroReactivo}: ${letraRespuesta} (patrón: ${patron})`);
        }
      }
    }

    // Método 2: Análisis por líneas (para formato vertical)
    console.log('🖼️ [PROCESAR OCR] Método 2: Analizando líneas...');
    if (lines && lines.length > 0) {
      for (const line of lines) {
        const lineText = line.text.trim();
        console.log(`🖼️ [PROCESAR OCR] Línea: "${lineText}"`);
        
        // Buscar número y letra en la misma línea
        const match = lineText.match(/(\d+)\s*([ABCD])?/i);
        if (match) {
          const numero = parseInt(match[1], 10);
          const letra = match[2] ? match[2].toUpperCase() : null;
          
          if (numero >= 1 && numero <= 10) {
            if (letra && ['A', 'B', 'C', 'D'].includes(letra)) {
              respuestas[numero] = letra;
              console.log(`🖼️ [PROCESAR OCR] ✅ Reactivo ${numero}: ${letra} (de línea)`);
            }
          }
        }
      }
    }

    // Método 3: Análisis por proximidad espacial (mejorado)
    console.log('🖼️ [PROCESAR OCR] Método 3: Analizando por proximidad espacial...');
    
    // Separar números y letras
    const numeros = [];
    const letras = [];
    
    words.forEach(word => {
      const text = word.text.trim();
      // Buscar números
      const numeroMatch = text.match(/^(\d+)$/);
      if (numeroMatch) {
        const numero = parseInt(numeroMatch[1], 10);
        if (numero >= 1 && numero <= 10) {
          numeros.push({
            numero,
            bbox: word.bbox,
            confidence: word.confidence
          });
        }
      }
      // Buscar letras
      const letraMatch = text.match(/^([ABCD])$/i);
      if (letraMatch) {
        letras.push({
          letra: letraMatch[1].toUpperCase(),
          bbox: word.bbox,
          confidence: word.confidence
        });
      }
    });
    
    console.log(`🖼️ [PROCESAR OCR] Números encontrados: ${numeros.length}`);
    console.log(`🖼️ [PROCESAR OCR] Letras encontradas: ${letras.length}`);
    
    // Asociar números con letras por proximidad
    for (const numObj of numeros) {
      let mejorLetra = null;
      let mejorDistancia = Infinity;
      
      for (const letraObj of letras) {
        // Calcular distancia entre número y letra
        const distanciaX = Math.abs(numObj.bbox.x0 - letraObj.bbox.x0);
        const distanciaY = Math.abs(numObj.bbox.y0 - letraObj.bbox.y0);
        const distancia = Math.sqrt(distanciaX * distanciaX + distanciaY * distanciaY);
        
        // Si la letra está a la derecha del número (o abajo) y cerca
        const estaALaDerecha = letraObj.bbox.x0 >= numObj.bbox.x0;
        const estaAbajo = letraObj.bbox.y0 >= numObj.bbox.y0;
        const distanciaHorizontal = distanciaX;
        const distanciaVertical = distanciaY;
        
        // Criterios de proximidad más flexibles
        // Para formato vertical: letra puede estar abajo o a la derecha
        if ((estaALaDerecha || estaAbajo) && distancia < mejorDistancia) {
          // Aceptar si está dentro de un rango razonable
          if (distanciaHorizontal < 300 && distanciaVertical < 150) {
            mejorDistancia = distancia;
            mejorLetra = letraObj.letra;
          }
        }
      }
      
      if (mejorLetra && !respuestas[numObj.numero]) {
        respuestas[numObj.numero] = mejorLetra;
        console.log(`🖼️ [PROCESAR OCR] ✅ Reactivo ${numObj.numero}: ${mejorLetra} (proximidad: ${mejorDistancia.toFixed(1)}px)`);
      }
    }

    // Método 4: Buscar en el texto por líneas individuales
    console.log('🖼️ [PROCESAR OCR] Método 4: Búsqueda línea por línea...');
    const lineas = text.split('\n').filter(l => l.trim());
    for (let i = 0; i < lineas.length; i++) {
      const linea = lineas[i].trim();
      console.log(`🖼️ [PROCESAR OCR] Línea ${i}: "${linea}"`);
      
      // Buscar cualquier número seguido de cualquier letra A-D
      const match = linea.match(/(\d+)\s*([ABCD])/i);
      if (match) {
        const numero = parseInt(match[1], 10);
        const letra = match[2].toUpperCase();
        if (numero >= 1 && numero <= 10 && ['A', 'B', 'C', 'D'].includes(letra)) {
          if (!respuestas[numero]) {
            respuestas[numero] = letra;
            console.log(`🖼️ [PROCESAR OCR] ✅ Reactivo ${numero}: ${letra} (línea ${i})`);
          }
        }
      }
    }

    // Contar respuestas detectadas
    const respuestasDetectadas = Object.values(respuestas).filter(r => r !== null).length;
    console.log(`🖼️ [PROCESAR OCR] Total de respuestas detectadas: ${respuestasDetectadas}/10`);
    console.log('🖼️ [PROCESAR OCR] Respuestas finales:', respuestas);

    return respuestas;

  } catch (error) {
    console.error('🖼️ [PROCESAR OCR] ❌ Error en OCR:', error);
    console.error('🖼️ [PROCESAR OCR] ❌ Stack trace:', error.stack);
    throw error;
  }
};

/**
 * Preprocesa la imagen para mejorar el reconocimiento OCR
 */
function preprocesarImagen(canvas) {
  console.log('🖼️ [PREPROCESAR] Aplicando mejoras a la imagen...');
  
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  
  // Obtener datos de la imagen
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  
  // Convertir a escala de grises y aplicar umbralización
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Convertir a escala de grises
    const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    
    // Aplicar contraste mejorado
    const contrast = 1.8;
    const adjusted = Math.min(255, Math.max(0, (gray - 128) * contrast + 128));
    
    // Umbralización (binarización) para texto más claro
    const threshold = 140;
    const binary = adjusted > threshold ? 255 : 0;
    
    // Aplicar a todos los canales
    data[i] = binary;
    data[i + 1] = binary;
    data[i + 2] = binary;
    // Mantener alpha
    data[i + 3] = 255;
  }
  
  // Crear un nuevo canvas con la imagen procesada
  const canvasProcesado = document.createElement('canvas');
  canvasProcesado.width = width;
  canvasProcesado.height = height;
  const ctxProcesado = canvasProcesado.getContext('2d');
  ctxProcesado.putImageData(imageData, 0, 0);
  
  console.log('🖼️ [PREPROCESAR] ✅ Preprocesamiento completado');
  return canvasProcesado;
}

/**
 * Versión alternativa que procesa la imagen con preprocesamiento
 * para mejorar la calidad del OCR
 */
export const procesarImagenExamenMejorado = async (canvas) => {
  console.log('🖼️ [PROCESAR OCR MEJORADO] Usando versión mejorada...');
  return await procesarImagenExamen(canvas);
};
