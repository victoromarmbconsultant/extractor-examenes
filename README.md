# Sistema de Calificación Automática de Exámenes

Sistema para calificar exámenes de forma automatizada mediante reconocimiento visual usando la cámara del dispositivo.

## Stack Tecnológico

- **Frontend**: React
- **Backend**: Node.js (Express)

## Características

### Fase 1: Captura de Patrón Base (Implementada)

- Encender/Apagar cámara del dispositivo
- Capturar imagen del patrón base (PATRONBASE)
- Guardar el patrón como primer registro en `calificaciones.csv`

## Instalación

### Backend

```bash
cd backend
npm install
npm start
```

El servidor se ejecutará en `http://localhost:3003`

### Frontend

```bash
cd frontend
npm install
npm start
```

La aplicación se abrirá en `http://localhost:3002`

**Nota:** Si prefieres usar un archivo `.env` en lugar de `cross-env`, crea un archivo `.env` en la carpeta `frontend` con el contenido `PORT=3002`

## Estructura del Proyecto

```
examenes/
├── assets/
│   └── calificaciones.csv (generado automáticamente)
├── backend/
│   ├── server.js
│   └── package.json
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/
    │   │   └── CapturaPatron.js
    │   ├── App.js
    │   └── index.js
    └── package.json
```

## Uso

1. Inicia el servidor backend
2. Inicia la aplicación frontend
3. Haz clic en "Encender" para activar la cámara
4. Coloca la hoja con las respuestas correctas frente a la cámara
5. Haz clic en "Escanear Patrón" para capturar y guardar el patrón base
6. El patrón se guardará automáticamente en `assets/calificaciones.csv`

## Visión general

Usamos **OCR (Reconocimiento Óptico de Caracteres)** en el **frontend React** con la librería **tesseract.js** para leer directamente, desde la imagen, los números de reactivo (1–10) y las letras de respuesta (A, B, C, D).  
Toda la lógica principal está en `frontend/src/utils/imageProcessor.js` y se usa tanto desde la cámara (`CapturaPatron`) como desde el modal de imagen (`ModalImagen`).

## Stack tecnológico para el reconocimiento

- **Lado cliente (frontend)**:
  - React (componentes `CapturaPatron` y `ModalImagen`).
  - `tesseract.js` (versión 5.x) para OCR en el navegador.
  - Canvas HTML5 para:
    - Dibujar la imagen capturada/subida.
    - Preprocesarla (blanco y negro, contraste, umbral).
- **Lado servidor (backend Node/Express)**:
  - Solo recibe:
    - La imagen (para guardar copia).
    - Un objeto JSON con las respuestas ya interpretadas.
  - El análisis OCR ocurre **en el navegador**, no en el backend.

## Flujo cuando usas CÁMARA o IMAGEN

### 1. Captura / carga de imagen

- En `CapturaPatron` (botón **CÁMARA**) se toma un fotograma del vídeo y se dibuja en un `canvas`.
- En `ModalImagen` (botón **IMAGEN**) se sube un PNG y se dibuja también en un `canvas`.

### 2. Preprocesamiento en `imageProcessor.js`

- Se crea un canvas interno y se extrae `ImageData`.
- Se aplica:
  - Conversión a escala de grises.
  - Aumento de contraste.
  - Umbralización (binarización) para dejar texto negro sobre fondo blanco.
- Esto genera una versión “limpia” de la imagen que mejora mucho la lectura de Tesseract.

### 3. OCR con Tesseract

```js
const { data: { text, words, lines } } =
  await Tesseract.recognize(canvasProcesado, 'eng', {
    logger: m => { /* progreso */ },
    tessedit_char_whitelist: '0123456789ABCD',
    psm: 6
  });
```

Parámetros clave:

- `tessedit_char_whitelist`: restringe lo que puede reconocer a números y letras A–D, reduciendo ruido.
- `psm: 6`: le indica a Tesseract que asuma un bloque uniforme de texto, típico de una lista de reactivos.

### 4. Extracción de respuestas (lógica propia)

En `procesarImagenExamen` se combinan varios métodos:

- **Método 1 – Patrones en el texto completo (`text`)**
  - Se buscan expresiones regulares como:
    - `1 A`, `2 B`, `3 C`
    - `1A`, `2B` (número pegado a la letra)
    - Variantes con dos puntos o guiones `1: A`, `3-C`
  - Si encuentra coincidencias, asigna:

```js
respuestas[numeroReactivo] = letraRespuesta;
```

- **Método 2 – Análisis por líneas (`lines`)**
  - Para cada línea detectada:
    - Se busca algo como `(\d+)\s*([ABCD])?`.
    - Si hay número 1–10 y letra A–D en la misma línea, se guarda como respuesta de ese reactivo.

- **Método 3 – Proximidad espacial (`words`)**
  - Se separan las palabras que son solo números (`1`, `2`, …) y las que son solo letras (`A`, `B`, `C`, `D`).
  - Cada número tiene coordenadas de su caja (`bbox.x0`, `y0`), igual las letras.
  - Para cada número:
    - Se busca la letra más cercana (a la derecha o ligeramente abajo) dentro de un rango de píxeles.
    - Si la distancia es razonable, se asocia esa letra a ese reactivo.

- **Método 4 – Revisión línea por línea (fallback)**
  - Se recorre `text` dividido por saltos de línea.
  - Para cada línea `"n letra"` se extrae como respuesta si aún no estaba asignada.

Ejemplo de objeto de respuestas devuelto:

```js
{
  1: 'A',
  2: 'D',
  3: 'C',
  4: 'B',
  5: 'A',
  6: 'B',
  7: 'C',
  8: 'C',
  9: 'A',
  10: 'B'
}
```

## Cómo se usan esas respuestas en la interfaz

### En `ModalImagen` (IMAGEN)

- **Generar Patrón**
  - Llama a `procesarImagenExamen(canvas)` para obtener las respuestas.
  - Rellena los combos de “Reactivo 1…10”.
  - Muestra las respuestas para que puedan corregirse manualmente.

- **Guardar Patrón**
  - Envía `FormData` con:
    - `imagen` (PNG del patrón)
    - `respuestas` (JSON con 1–10)
  - El backend sobrescribe o crea la fila `PATRON,…,100` en `assets/calificaciones.csv`.

- **Comprobar Examen / Comprobar Respuestas**
  - Misma llamada a `procesarImagenExamen(canvas)`.
  - Rellena los combos de respuestas para el examen.

- **Guardar Examen**
  - Envía:
    - `imagen` (PNG del examen)
    - `respuestas` (JSON 1–10)
    - `nombre` (texto que se introduce, ej. `VICTOR MUNOZ`)
  - En el backend:
    1. Lee el CSV y encuentra la fila `PATRON`.
    2. Compara **columna por columna**:
       - Si `respAlumno[i] === respPatron[i]` → contador de aciertos++.
    3. Calcula calificación: `aciertos * 10`.
    4. Añade una línea al CSV, por ejemplo:

```text
PATRON,A,D,C,B,A,B,C,C,A,B,100
VICTOR MUNOZ,B,D,C,B,A,C,D,C,C,B,60
```

## Resumen conceptual

- **Qué se usa:**
  - OCR en el navegador con `tesseract.js`.
  - Preprocesamiento de imagen con canvas (escala de grises + contraste + binarización).
  - Varias estrategias (regex, líneas, proximidad de `bbox`) para asociar número de reactivo ↔ letra de respuesta.
- **Cómo se integra:**
  - El frontend se encarga de interpretar la hoja y generar un objeto de respuestas.
  - El backend solo:
    - Guarda la imagen.
    - Guarda respuestas en el CSV.
    - Compara contra el patrón para calcular la calificación.

## Recomendaciones prácticas para mejorar el reconocimiento de respuestas

- **Formato de la hoja de examen**
  - Usa siempre la misma plantilla para el PATRÓN y para los exámenes: misma distribución de números (1–10) y letras (A–D) en las mismas posiciones.
  - Deja margen alrededor de la tabla de respuestas para que el OCR no confunda bordes de la hoja con texto.
  - Imprime las letras A, B, C, D en mayúsculas, con tipografía clara (Arial, Helvetica, etc.) y tamaño mínimo de 18–20 pt.

- **Cómo deben marcar los alumnos las respuestas**
  - Indicar claramente que solo escriban una letra (A/B/C/D) por reactivo, sin tachones ni correcciones encima.
  - Pedir que escriban las letras en mayúsculas y bien separadas de los números de reactivo.
  - Evitar adornos, flechas, subrayados o garabatos cerca de las letras, porque el OCR los puede confundir como caracteres adicionales.

- **Posición y alineación de la hoja**
  - Colocar la hoja lo más recta y centrada posible frente a la cámara.
  - Evitar que la hoja salga cortada: debe verse completa la columna de números y todas las letras.
  - No torcer demasiado la hoja; si se inclina mucho, las letras se deforman y el OCR reduce su precisión.

- **Iluminación**
  - Usar luz uniforme y abundante, preferentemente luz natural o luz blanca.
  - Evitar sombras fuertes de la mano o del lápiz sobre la zona de respuestas.
  - Evitar brillos intensos (reflejos de lámparas, sol directo sobre la hoja) que “quemen” las letras.

- **Calidad del trazo**
  - Usar bolígrafo o marcador de punta media/gruesa, de color oscuro (negro o azul marino).
  - Evitar lápiz muy claro o tinta de colores claros (amarillo, rojo claro), porque el contraste con el papel es peor.
  - Asegurarse de que las letras estén completas, sin cortes.

- **Pruebas y ajuste del OCR**
  - Hacer varias pruebas con diferentes fotos (más lejos, más cerca, un poco giradas) para ver qué casos fallan.
  - Si siempre falla en ciertos reactivos (por ejemplo, los de abajo), aumentar el tamaño de la fuente o ajustar la plantilla (separación entre filas/columnas).
  - Si aún hay muchos fallos, aumentar la resolución de la cámara o acercar la hoja para que las letras ocupen más píxeles.

- **Validación manual antes de guardar**
  - Siempre que se pulse **“Comprobar Respuestas”**, revisar visualmente las letras que el sistema detectó.
  - Usar los `select` para corregir cualquier reactivo que el OCR haya interpretado mal antes de pulsar **“Guardar Patrón”** o **“Guardar Examen”**.
  - De esta forma, aunque el OCR se equivoque con la luz o la letra, la calificación final será correcta porque se corrige manualmente.
