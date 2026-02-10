const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;

const app = express();
const PORT = 3003;

// Middleware de logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  console.log(`[${timestamp}] Headers:`, JSON.stringify(req.headers, null, 2));
  if (req.body && Object.keys(req.body).length > 0) {
    console.log(`[${timestamp}] Body:`, JSON.stringify(req.body, null, 2));
  }
  next();
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

console.log('========================================');
console.log('🚀 Iniciando servidor backend...');
console.log('========================================');

// Configurar multer para guardar imágenes
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../assets');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, 'patronbase-' + Date.now() + '.jpg');
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB límite
});

// Ruta para guardar el PATRONBASE
app.post('/api/guardar-patron', upload.single('imagen'), async (req, res) => {
  const requestTime = new Date().toISOString();
  console.log(`[${requestTime}] 📸 POST /api/guardar-patron - Iniciando guardado de patrón base`);
  
  try {
    if (!req.file) {
      console.log(`[${requestTime}] ❌ Error: No se recibió ninguna imagen`);
      return res.status(400).json({ error: 'No se recibió ninguna imagen' });
    }

    console.log(`[${requestTime}] ✅ Imagen recibida:`, {
      filename: req.file.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    });

    // Obtener respuestas detectadas del body
    // Con multer, los campos de texto del FormData están en req.body
    let respuestas = {};
    if (req.body && req.body.respuestas) {
      try {
        // Si viene como string JSON, parsearlo
        const respuestasStr = typeof req.body.respuestas === 'string' 
          ? req.body.respuestas 
          : JSON.stringify(req.body.respuestas);
        respuestas = JSON.parse(respuestasStr);
        console.log(`[${requestTime}] ✅ Respuestas recibidas:`, respuestas);
      } catch (error) {
        console.log(`[${requestTime}] ⚠️ Error al parsear respuestas:`, error.message);
        console.log(`[${requestTime}] ⚠️ Valor recibido:`, req.body.respuestas);
      }
    } else {
      console.log(`[${requestTime}] ⚠️ No se recibieron respuestas en el body`);
      console.log(`[${requestTime}] ⚠️ Body completo:`, req.body);
    }

    const csvPath = path.join(__dirname, '../assets/calificaciones.csv');
    const imagenPath = req.file.filename;
    
    console.log(`[${requestTime}] 📁 Ruta CSV:`, csvPath);
    console.log(`[${requestTime}] 📁 Ruta imagen:`, imagenPath);

    // Verificar si el archivo CSV existe
    const csvExists = fs.existsSync(csvPath);
    console.log(`[${requestTime}] ${csvExists ? '📄 CSV existe, se reemplazará' : '📄 CSV no existe, se creará nuevo archivo'}`);
    
    // Construir el registro con el nuevo formato
    // Formato: NOMBRE, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, TOTAL
    const registro = {
      NOMBRE: 'PATRON',
      '1': respuestas[1] || '',
      '2': respuestas[2] || '',
      '3': respuestas[3] || '',
      '4': respuestas[4] || '',
      '5': respuestas[5] || '',
      '6': respuestas[6] || '',
      '7': respuestas[7] || '',
      '8': respuestas[8] || '',
      '9': respuestas[9] || '',
      '10': respuestas[10] || '',
      'TOTAL': '100'
    };
    
    console.log(`[${requestTime}] 💾 Registro a guardar:`, registro);
    
    // Si el CSV existe, leerlo y preservar otros registros (excluyendo el patrón)
    let registros = [];
    if (csvExists) {
      const csvContent = fs.readFileSync(csvPath, 'utf-8');
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length > 0) {
        const header = lines[0].trim();
        const headerUpper = header.toUpperCase();
        
        // Verificar si el CSV tiene el formato nuevo o el antiguo
        const tieneFormatoNuevo = headerUpper === 'NOMBRE,1,2,3,4,5,6,7,8,9,10,TOTAL';
        const tieneFormatoAntiguo = headerUpper.includes('TIPO') || 
                                    headerUpper.includes('IMAGEN') || 
                                    headerUpper.includes('CALIFICACION') ||
                                    headerUpper.includes('RESPUESTAS_CORRECTAS') ||
                                    headerUpper.includes('TOTAL_RESPUESTAS') ||
                                    headerUpper.includes('FECHA');
        
        console.log(`[${requestTime}] 📄 Header detectado: "${header}"`);
        console.log(`[${requestTime}] 📄 Header (upper): "${headerUpper}"`);
        console.log(`[${requestTime}] 📄 Formato nuevo: ${tieneFormatoNuevo}, Formato antiguo: ${tieneFormatoAntiguo}`);
        
        if (tieneFormatoNuevo) {
          // CSV ya tiene el formato correcto, preservar otros registros
          console.log(`[${requestTime}] ✅ CSV tiene formato correcto, preservando otros registros`);
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            // Solo agregar líneas que no sean el patrón anterior
            if (line && !line.startsWith('PATRON,')) {
              registros.push(line);
            }
          }
        } else {
          // CSV tiene formato antiguo o desconocido, ignorar todo y empezar de cero
          console.log(`[${requestTime}] ⚠️ CSV tiene formato antiguo o desconocido, se reemplazará completamente`);
          console.log(`[${requestTime}] ⚠️ Se creará un nuevo CSV con el formato correcto`);
          registros = [];
        }
      }
    }
    
    // SIEMPRE crear el CSV con el nuevo formato (forzar formato correcto)
    const headerNuevo = 'NOMBRE,1,2,3,4,5,6,7,8,9,10,TOTAL';
    const registroLine = [
      registro.NOMBRE,
      registro['1'] || '',
      registro['2'] || '',
      registro['3'] || '',
      registro['4'] || '',
      registro['5'] || '',
      registro['6'] || '',
      registro['7'] || '',
      registro['8'] || '',
      registro['9'] || '',
      registro['10'] || '',
      registro.TOTAL
    ].join(',');
    
    // Escribir el CSV: header nuevo + patrón + otros registros (solo si tienen el formato correcto)
    let csvContent = headerNuevo + '\n' + registroLine;
    
    // Solo agregar otros registros si tienen el formato correcto (mismo número de columnas)
    if (registros.length > 0) {
      const columnasEsperadas = 12; // NOMBRE + 10 reactivos + TOTAL
      for (const registroExistente of registros) {
        const columnas = registroExistente.split(',').length;
        if (columnas === columnasEsperadas) {
          csvContent += '\n' + registroExistente;
        } else {
          console.log(`[${requestTime}] ⚠️ Registro ignorado (formato incorrecto): ${registroExistente}`);
        }
      }
    }
    
    csvContent += '\n';
    fs.writeFileSync(csvPath, csvContent, 'utf-8');
    
    console.log(`[${requestTime}] ✅ Patrón base guardado exitosamente en CSV`);
    console.log(`[${requestTime}] 📄 Header usado: "${headerNuevo}"`);
    console.log(`[${requestTime}] 📄 Registro guardado: "${registroLine}"`);
    console.log(`[${requestTime}] 📄 Contenido completo del CSV:\n${csvContent}`);

    const response = { 
      success: true, 
      message: 'Patrón base guardado correctamente',
      imagen: imagenPath,
      respuestas: respuestas,
      fecha: new Date().toISOString()
    };
    
    console.log(`[${requestTime}] 📤 Enviando respuesta:`, response);
    res.json(response);

  } catch (error) {
    console.error(`[${requestTime}] ❌ Error al guardar patrón:`, error);
    console.error(`[${requestTime}] ❌ Stack trace:`, error.stack);
    res.status(500).json({ error: 'Error al guardar el patrón base' });
  }
});

// Ruta para obtener el patrón base
app.get('/api/obtener-patron', (req, res) => {
  const requestTime = new Date().toISOString();
  console.log(`[${requestTime}] 🔍 GET /api/obtener-patron - Buscando patrón base`);
  
  try {
    const csvPath = path.join(__dirname, '../assets/calificaciones.csv');
    console.log(`[${requestTime}] 📁 Ruta CSV:`, csvPath);
    
    if (!fs.existsSync(csvPath)) {
      console.log(`[${requestTime}] ⚠️ CSV no existe`);
      return res.json({ existe: false });
    }

    // Leer el CSV y buscar el patrón base
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      return res.json({ existe: false });
    }

    // Buscar la línea del patrón (debe empezar con "PATRON,")
    console.log(`[${requestTime}] 📊 Total de líneas en CSV: ${lines.length}`);
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith('PATRON,')) {
        const columns = line.split(',');
        const respuestas = {};
        for (let j = 1; j <= 10; j++) {
          respuestas[j] = columns[j] || '';
        }
        
        const resultado = { 
          existe: true,
          respuestas: respuestas,
          total: columns[11] || '100'
        };
        console.log(`[${requestTime}] ✅ Patrón encontrado:`, resultado);
        return res.json(resultado);
      }
    }

    console.log(`[${requestTime}] ⚠️ Patrón no encontrado en CSV`);
    res.json({ existe: false });
  } catch (error) {
    console.error(`[${requestTime}] ❌ Error al obtener patrón:`, error);
    console.error(`[${requestTime}] ❌ Stack trace:`, error.stack);
    res.status(500).json({ error: 'Error al obtener el patrón base' });
  }
});

// Ruta para guardar un examen (no patrón)
app.post('/api/guardar-examen', upload.single('imagen'), async (req, res) => {
  const requestTime = new Date().toISOString();
  console.log(`[${requestTime}] 📝 POST /api/guardar-examen - Guardando examen`);
  
  try {
    if (!req.file) {
      console.log(`[${requestTime}] ❌ Error: No se recibió ninguna imagen`);
      return res.status(400).json({ error: 'No se recibió ninguna imagen' });
    }

    // Obtener respuestas detectadas del body
    let respuestas = {};
    if (req.body && req.body.respuestas) {
      try {
        const respuestasStr = typeof req.body.respuestas === 'string' 
          ? req.body.respuestas 
          : JSON.stringify(req.body.respuestas);
        respuestas = JSON.parse(respuestasStr);
        console.log(`[${requestTime}] ✅ Respuestas recibidas:`, respuestas);
      } catch (error) {
        console.log(`[${requestTime}] ⚠️ Error al parsear respuestas:`, error.message);
      }
    }

    // Obtener nombre del alumno (si se proporciona)
    const nombreAlumno = req.body.nombre || 'ALUMNO_' + Date.now();

    const csvPath = path.join(__dirname, '../assets/calificaciones.csv');
    
    // Leer CSV existente y obtener PATRON para comparar
    let registros = [];
    let patronRespuestas = null;
    const csvExists = fs.existsSync(csvPath);
    
    if (csvExists) {
      const csvContent = fs.readFileSync(csvPath, 'utf-8');
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length > 0) {
        const header = lines[0].trim().toUpperCase();
        const tieneFormatoNuevo = header === 'NOMBRE,1,2,3,4,5,6,7,8,9,10,TOTAL';
        
        if (tieneFormatoNuevo) {
          // Preservar todos los registros excepto el header
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line) {
              // Detectar el registro del PATRON para usarlo en la comparación
              if (line.startsWith('PATRON,')) {
                const cols = line.split(',');
                patronRespuestas = {};
                for (let j = 1; j <= 10; j++) {
                  patronRespuestas[j] = (cols[j] || '').toUpperCase();
                }
              }
              registros.push(line);
            }
          }
        }
      }
    }

    // Calcular calificación comparando contra el PATRON si existe
    let total = 0;
    if (patronRespuestas) {
      let coincidencias = 0;
      for (let i = 1; i <= 10; i++) {
        const respAlumno = (respuestas[i] || '').toUpperCase();
        const respPatron = patronRespuestas[i] || '';
        if (respAlumno && respPatron && respAlumno === respPatron) {
          coincidencias++;
        }
      }
      total = coincidencias * 10;
      console.log(`[${requestTime}] 🧮 Coincidencias con PATRON: ${coincidencias}, calificación: ${total}`);
    } else {
      // Fallback: si no hay PATRON, usar número de respuestas válidas
      const respuestasValidas = Object.values(respuestas).filter(r => r !== null).length;
      total = respuestasValidas * 10;
      console.log(`[${requestTime}] ⚠️ No se encontró PATRON, usando respuestas válidas (${respuestasValidas}) para calificación: ${total}`);
    }

    // Construir el registro del examen
    const registro = {
      NOMBRE: nombreAlumno,
      '1': respuestas[1] || '',
      '2': respuestas[2] || '',
      '3': respuestas[3] || '',
      '4': respuestas[4] || '',
      '5': respuestas[5] || '',
      '6': respuestas[6] || '',
      '7': respuestas[7] || '',
      '8': respuestas[8] || '',
      '9': respuestas[9] || '',
      '10': respuestas[10] || '',
      'TOTAL': total.toString()
    };

    const registroLine = [
      registro.NOMBRE,
      registro['1'] || '',
      registro['2'] || '',
      registro['3'] || '',
      registro['4'] || '',
      registro['5'] || '',
      registro['6'] || '',
      registro['7'] || '',
      registro['8'] || '',
      registro['9'] || '',
      registro['10'] || '',
      registro.TOTAL
    ].join(',');

    // Escribir el CSV
    const headerNuevo = 'NOMBRE,1,2,3,4,5,6,7,8,9,10,TOTAL';
    let csvContent = headerNuevo + '\n';
    
    // Agregar todos los registros existentes
    registros.forEach(reg => {
      csvContent += reg + '\n';
    });
    
    // Agregar el nuevo registro
    csvContent += registroLine + '\n';
    
    fs.writeFileSync(csvPath, csvContent, 'utf-8');
    
    console.log(`[${requestTime}] ✅ Examen guardado exitosamente`);
    console.log(`[${requestTime}] 📄 Registro: ${registroLine}`);

    res.json({ 
      success: true, 
      message: 'Examen guardado correctamente',
      nombre: nombreAlumno,
      total: total,
      respuestas: respuestas
    });

  } catch (error) {
    console.error(`[${requestTime}] ❌ Error al guardar examen:`, error);
    console.error(`[${requestTime}] ❌ Stack trace:`, error.stack);
    res.status(500).json({ error: 'Error al guardar el examen' });
  }
});

app.listen(PORT, () => {
  console.log('========================================');
  console.log(`✅ Servidor backend iniciado correctamente`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`📅 Fecha/Hora: ${new Date().toISOString()}`);
  console.log('========================================');
  console.log('📋 Endpoints disponibles:');
  console.log(`   POST http://localhost:${PORT}/api/guardar-patron`);
  console.log(`   POST http://localhost:${PORT}/api/guardar-examen`);
  console.log(`   GET  http://localhost:${PORT}/api/obtener-patron`);
  console.log('========================================');
  console.log('⏳ Esperando peticiones...\n');
});
