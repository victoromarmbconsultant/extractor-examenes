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

## Próximas Fases

- Extracción de nombre del alumno
- Comparación de respuestas vs PATRONBASE
- Cálculo de calificación (0-100)
- Visualización de resultados
- Escaneo de hojas de examen de alumnos
