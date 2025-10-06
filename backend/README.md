# 🥋 Sistema de Torneos de Taekwondo - Backend

Un sistema completo para la gestión de torneos de taekwondo con integración de hardware DAEDO y comunicación en tiempo real.

## 🚀 Características Principales

### ⚔️ Gestión de Combates
- Sistema de puntuación automática con controles DAEDO
- Comunicación en tiempo real con WebSocket/Socket.IO
- Mapeo de 3 jueces con 6 botones por control
- Validación por mayoría (2 de 3 jueces)
- Soporte para diferentes técnicas (cabeza, giro, puño)

### 🏆 Gestión de Torneos
- Creación y administración de torneos
- Múltiples formatos de competición
- Gestión de categorías y competidores
- Sistema de registraciones

### 🔧 Hardware Integrado
- Conexión directa con controles DAEDO
- Monitoreo del puerto serie (USB Serial)
- Mapeo automático de valores hex a acciones
- Detección automática de dispositivos

### 📊 API REST Completa
- Documentación automática con Swagger
- Validación de datos con Zod
- Manejo de errores centralizado
- Autenticación y autorización

## 🛠️ Tecnologías Utilizadas

### Backend Core
- **Node.js** - Runtime de JavaScript
- **TypeScript** - Tipado estático
- **Express.js** - Framework web
- **Prisma** - ORM para base de datos
- **PostgreSQL** - Base de datos principal

### Comunicación en Tiempo Real
- **Socket.IO** - WebSocket para tiempo real
- **SerialPort** - Comunicación con hardware

### Documentación y Validación
- **Swagger/OpenAPI** - Documentación de API
- **Zod** - Validación de esquemas
- **Express Rate Limit** - Limitación de requests

### Seguridad
- **Helmet** - Seguridad HTTP
- **CORS** - Control de acceso
- **Bcryptjs** - Encriptación de contraseñas

## 📋 Prerrequisitos

- Node.js 18+ 
- PostgreSQL 14+
- Puerto serie disponible (para hardware DAEDO)
- pnpm o npm

## 🔧 Instalación

### 1. Clonar el repositorio
```bash
git clone <repository-url>
cd marcials
```

### 2. Instalar dependencias
```bash
pnpm install
# o
npm install
```

### 3. Configurar variables de entorno
```bash
cp .env.example .env
```

Editar `.env` con tus configuraciones:
```env
# Base de datos
DATABASE_URL="postgresql://username:password@localhost:5432/taekwondo_db"

# Puerto del servidor
PORT=3000

# Frontend URL para CORS
FRONTEND_URL="http://localhost:5173"

# Puerto serie (para hardware DAEDO)
SERIAL_PORT="/dev/tty.usbserial-14430"
SERIAL_BAUD_RATE=19200

# JWT Secret
JWT_SECRET="tu-secreto-jwt-super-seguro"

# Environment
NODE_ENV="development"
```

### 4. Configurar base de datos
```bash
# Generar cliente Prisma
pnpm db:generate

# Ejecutar migraciones
pnpm db:migrate

# (Opcional) Abrir Prisma Studio
pnpm db:studio
```

### 5. Construir el proyecto
```bash
pnpm build
```

### 6. Iniciar el servidor
```bash
# Desarrollo (con hot reload)
pnpm dev

# Producción
pnpm start
```

## 🎯 Endpoints Principales

### 📄 Documentación
- **GET** `/api-docs` - Documentación Swagger interactiva

### 🏆 Torneos
- **GET** `/api/tournaments` - Listar torneos
- **POST** `/api/tournaments` - Crear torneo
- **GET** `/api/tournaments/:id` - Obtener torneo específico
- **PUT** `/api/tournaments/:id` - Actualizar torneo
- **DELETE** `/api/tournaments/:id` - Eliminar torneo
- **PATCH** `/api/tournaments/:id/status` - Cambiar estado

### 👤 Competidores
- **GET** `/api/competitors` - Listar competidores
- **POST** `/api/competitors` - Crear competidor
- **GET** `/api/competitors/:id` - Obtener competidor específico
- **PUT** `/api/competitors/:id` - Actualizar competidor
- **DELETE** `/api/competitors/:id` - Eliminar competidor

### ⚔️ Combates
- **GET** `/api/matches` - Listar combates
- **POST** `/api/matches` - Crear combate
- **GET** `/api/matches/:id` - Obtener combate específico
- **PUT** `/api/matches/:id` - Actualizar combate
- **POST** `/api/matches/:id/start` - Iniciar combate
- **POST** `/api/matches/:id/pause` - Pausar combate
- **POST** `/api/matches/:id/complete` - Finalizar combate

### 📁 Categorías
- **GET** `/api/categories` - Listar categorías
- **POST** `/api/categories` - Crear categoría
- **GET** `/api/categories/:id` - Obtener categoría específica
- **PUT** `/api/categories/:id` - Actualizar categoría
- **DELETE** `/api/categories/:id` - Eliminar categoría

### ⚙️ Configuración
- **GET** `/api/configuration` - Listar configuraciones
- **POST** `/api/configuration` - Crear configuración
- **GET** `/api/configuration/:key` - Obtener configuración por clave
- **PUT** `/api/configuration/:key` - Actualizar configuración
- **DELETE** `/api/configuration/:key` - Eliminar configuración
- **GET** `/api/configuration/public/all` - Configuraciones públicas
- **PUT** `/api/configuration/bulk` - Actualización masiva

### 🔐 Autenticación
- **POST** `/api/auth/register` - Registrar usuario
- **POST** `/api/auth/login` - Iniciar sesión
- **POST** `/api/auth/refresh` - Renovar token
- **POST** `/api/auth/logout` - Cerrar sesión

## 🔌 Hardware DAEDO

### Configuración de Controles
El sistema soporta 3 jueces con 6 botones cada uno:

#### Juez 1 (Rango: 193-207)
- **ROJO**: 193=0xC1, 197=0xC5, 201=0xC9
- **AZUL**: 195=0xC3, 199=0xC7, 207=0xCF

#### Juez 2 (Rango: 209-223)
- **ROJO**: 209=0xD1, 213=0xD5, 217=0xD9
- **AZUL**: 211=0xD3, 215=0xD7, 223=0xDF

#### Juez 3 (Rango: 225-235)
- **ROJO**: 225=0xE1, 229=0xE5, 233=0xE9
- **AZUL**: 227=0xE3, 231=0xE7, 235=0xEB

### Mapeo de Técnicas
- **Giro**: 4 puntos
- **Cabeza**: 3 puntos  
- **Puño**: 1 punto

### Configuración del Puerto Serie
```javascript
// Configuración automática
SERIAL_PORT: "/dev/tty.usbserial-14430"  // macOS
SERIAL_PORT: "COM3"                      // Windows
SERIAL_PORT: "/dev/ttyUSB0"             // Linux

BAUD_RATE: 19200
DATA_BITS: 8
PARITY: none
STOP_BITS: 1
```

## 🌐 WebSocket Events

### Eventos de Hardware
```javascript
// Cliente escucha
socket.on('hardware_event', (data) => {
  console.log('Botón presionado:', data)
  // { value: 227, hex: '0xE3', judgeNumber: 3, competitor: 'blue', technique: 'giro', points: 4 }
})

// Cliente escucha eventos de control
socket.on('control_event', (data) => {
  console.log('Evento de control:', data)
})
```

### Eventos de Combate
```javascript
// Estado del combate actualizado
socket.on('match_updated', (matchState) => {
  console.log('Estado del combate:', matchState)
})

// Puntuación actualizada
socket.on('score_updated', (scoreEvent) => {
  console.log('Puntuación:', scoreEvent)
})
```

## 🗃️ Estructura de Base de Datos

### Tablas Principales
- **tournaments** - Información de torneos
- **categories** - Categorías de competición
- **competitors** - Competidores registrados
- **matches** - Combates y resultados
- **scores** - Puntuaciones individuales
- **users** - Usuarios del sistema
- **clubs** - Clubes y escuelas
- **system_configuration** - Configuración del sistema

### Relaciones Clave
```
Tournament 1:N Category 1:N Competitor
Competitor N:M Match (como blue/red)
Match 1:N Score
Match 1:N RoundResult
User 1:N Match (como operator)
```

## 🔄 Scripts Disponibles

```bash
# Desarrollo
pnpm dev              # Servidor con hot reload
pnpm build            # Construir para producción
pnpm start            # Iniciar servidor de producción

# Base de datos
pnpm db:generate      # Generar cliente Prisma
pnpm db:migrate       # Ejecutar migraciones
pnpm db:studio        # Abrir Prisma Studio
pnpm db:seed          # Poblar base de datos (si existe)

# Calidad de código
pnpm lint             # Verificar código con ESLint
pnpm lint:fix         # Corregir problemas automáticamente
pnpm test             # Ejecutar tests (si existen)

# Documentación
pnpm swagger          # Generar documentación Swagger
```

## 🐛 Debugging y Logs

### Logs del Sistema
```bash
# El servidor imprime logs detallados:
🥋 ========================================
   TAEKWONDO TOURNAMENT SYSTEM
========================================
🚀 Server running on port: 3000
📚 API Documentation: http://localhost:3000/api-docs
🌐 Environment: development
📡 WebSocket ready for real-time communication
🔌 Serial port monitoring for hardware controls
========================================
```

### Hardware Debug
```bash
# Eventos de hardware en tiempo real:
🔥 RAW DATA DETECTADO!
📡 Hex: d3
📡 ASCII: "S"  
📡 Decimal: [211]
📡 Length: 1 bytes
🥋 CONTROL DETECTADO: Juez 2 - AZUL Giro (4 pts)
```

### WebSocket Debug
```bash
# Conexiones WebSocket:
🔌 WebSocket client connected: abc123xyz
🔌 WebSocket client disconnected: abc123xyz
```

## 🚨 Solución de Problemas

### Puerto Serie No Disponible
```bash
# macOS: Verificar dispositivos USB
ls /dev/tty.usb*

# Linux: Verificar permisos
sudo usermod -a -G dialout $USER

# Windows: Verificar Device Manager
```

### Base de Datos No Conecta
```bash
# Verificar PostgreSQL
pg_isready -d taekwondo_db

# Recrear base de datos
pnpm db:migrate:reset
```

### WebSocket No Conecta
```bash
# Verificar CORS en .env
FRONTEND_URL="http://localhost:5173"

# Verificar firewall local
```

## 📈 Monitoreo y Performance

### Métricas Disponibles
- Rate limiting por IP
- Logs de requests con Morgan
- Compresión automática con gzip
- Headers de seguridad con Helmet

### Health Check
```bash
GET /api/health
# Retorna estado del sistema, base de datos y hardware
```

## 🤝 Contribución

### Estructura del Código
```
src/
├── controllers/     # Lógica de controladores
├── middleware/      # Middleware personalizado  
├── routes/         # Rutas de la API
├── services/       # Lógica de negocio
├── schemas/        # Esquemas de validación
├── types/          # Tipos TypeScript
├── utils/          # Utilidades
└── index.ts        # Entrada principal
```

### Convenciones
- Usar TypeScript para todo el código
- Validar entrada con Zod
- Documentar APIs con comentarios Swagger
- Manejar errores de forma centralizada
- Usar Prettier para formateo
- Seguir convenciones de nombres RESTful

## 📞 Soporte

### Issues Comunes
1. **Hardware no detectado**: Verificar puerto serie y permisos
2. **CORS errors**: Configurar FRONTEND_URL correctamente  
3. **Database connection**: Verificar DATABASE_URL y PostgreSQL
4. **WebSocket timeout**: Verificar configuración de red

### Documentación Adicional
- 📖 API Docs: `http://localhost:3000/api-docs`
- 🗄️ Database Schema: Prisma Studio en `http://localhost:5555`
- 🔧 Environment Variables: Ver `.env.example`

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver `LICENSE` para más detalles.

## 🏷️ Versiones

### v1.0.0 (Actual)
- ✅ Sistema básico de torneos
- ✅ Integración hardware DAEDO
- ✅ WebSocket tiempo real
- ✅ API REST completa
- ✅ Documentación Swagger

### Roadmap v1.1.0
- 🔄 Sistema de brackets automáticos
- 📊 Dashboard de estadísticas
- 📱 App móvil para jueces
- 🎥 Integración con streaming
- 📈 Análisis avanzados

---

🥋 **Desarrollado para la comunidad de Taekwondo** 🥋
- 📡 **WebSockets** para comunicación en tiempo real
- 🔔 **Sistema de notificaciones** 
- 📺 **Streaming en vivo** de eventos
- 📊 **API REST documentada** con Swagger
- 🗄️ **Base de datos PostgreSQL** con Prisma ORM

## 🚀 Funcionalidades Principales

### ✅ Gestión de Inscripciones
- Registro online de competidores
- Sistema de pagos integrado
- Validación automática de categorías
- Notificaciones por email

### ✅ Sorteos y Brackets
- Generación automática de llaves de competencia
- Soporte para múltiples formatos (eliminación directa, round robin, suizo)
- Gestión de fases y rondas
- Visualización en tiempo real

### ✅ Comunicación Serial
- Integración con controles remotos de taekwondo
- Auto-detección de puertos seriales
- Mapeo configurable de botones
- Reconexión automática

### ✅ Notificaciones
- Sistema completo de alertas
- Notificaciones push en tiempo real
- Emails automáticos
- Calendario de eventos

### ✅ Marcadores Digitales
- Puntuación en tiempo real
- Múltiples dispositivos simultáneos
- Historial de combates
- Estadísticas detalladas

### ✅ Streaming en Vivo
- Transmisión de eventos
- Chat en tiempo real
- Múltiples cámaras
- Grabación automática

## 🏗️ Arquitectura Técnica

### Backend
- **Express.js** con TypeScript
- **Socket.io** para WebSockets
- **Prisma ORM** con PostgreSQL
- **Zod** para validación de datos
- **JWT** para autenticación
- **Swagger** para documentación

### Comunicación Serial
- **SerialPort** para comunicación con hardware
- Auto-detección de dispositivos
- Mapeo inteligente de controles
- Manejo robusto de errores

### Base de Datos
- **PostgreSQL** como base de datos principal
- **Prisma** como ORM
- Migraciones automáticas
- Auditoría completa

## 📦 Instalación

### Requisitos Previos
- Node.js 18+ 
- PostgreSQL 14+
- Puerto serial disponible (para hardware)

### 1. Clonar el repositorio
```bash
git clone <repository-url>
cd marcials
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
Copiar `.env.example` a `.env` y configurar:

```env
# Base de datos
DATABASE_URL="postgresql://username:password@localhost:5432/taekwondo_tournament"

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Puerto Serial
SERIAL_PORT_PATH=/dev/ttyUSB0  # o COM3 en Windows
SERIAL_BAUD_RATE=19200

# Email (opcional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Frontend
FRONTEND_URL=http://localhost:3001
```

### 4. Configurar la base de datos
```bash
# Generar cliente Prisma
npm run db:generate

# Ejecutar migraciones
npm run db:migrate

# (Opcional) Abrir Prisma Studio
npm run db:studio
```

### 5. Ejecutar en desarrollo
```bash
npm run dev
```

El servidor estará disponible en:
- **API**: http://localhost:3000
- **Documentación**: http://localhost:3000/api-docs
- **WebSocket**: ws://localhost:3000

## 🔌 Configuración de Hardware

### Controles Remotos Soportados
El sistema detecta automáticamente controles con los siguientes rangos:

- **Control 1**: 0xC1-0xCF (193-207)
- **Control 2**: 0xD1-0xDF (209-223)
- **Control 3**: 0xE1-0xEF (225-239)

### Mapeo de Botones
| Botón | Función Sugerida | Puntos |
|-------|-----------------|---------|
| A     | Golpe al cuerpo | 1 punto |
| B     | Patada a la cabeza | 2 puntos |
| C     | Patada giratoria | 3 puntos |
| D     | Patada al cuerpo | 1 punto |
| E     | Penalización | 0 puntos |
| F     | Advertencia | 0 puntos |
| G     | Reset | - |
| H     | Acción especial | - |

### Auto-detección de Puertos
El sistema buscará automáticamente:
1. COM10 (convertidor USB principal)
2. COM3 (puerto estándar)
3. Dispositivos USB-Serial (WCH, FTDI, Prolific)
4. Arduino/ACM devices

## 📡 API Endpoints

### Autenticación
- `POST /api/auth/register` - Registrar usuario
- `POST /api/auth/login` - Iniciar sesión
- `GET /api/auth/me` - Perfil del usuario
- `POST /api/auth/logout` - Cerrar sesión

### Torneos
- `GET /api/tournaments` - Listar torneos
- `POST /api/tournaments` - Crear torneo
- `GET /api/tournaments/:id` - Obtener torneo
- `PUT /api/tournaments/:id` - Actualizar torneo

### Competidores
- `GET /api/competitors` - Listar competidores
- `POST /api/competitors` - Registrar competidor
- `GET /api/competitors/:id` - Obtener competidor

### Combates
- `GET /api/matches` - Listar combates
- `POST /api/matches` - Crear combate
- `GET /api/matches/:id` - Obtener combate
- `PUT /api/matches/:id/score` - Actualizar puntuación

### Hardware
- `GET /api/hardware/status` - Estado del puerto serial
- `POST /api/hardware/send` - Enviar comando

## 🔄 WebSocket Events

### Cliente → Servidor
- `authenticate` - Autenticar usuario
- `joinTournament` - Unirse a sala de torneo
- `joinMatch` - Unirse a sala de combate
- `match:start` - Iniciar combate
- `match:pause` - Pausar combate
- `score:update` - Actualizar puntuación

### Servidor → Cliente
- `match:started` - Combate iniciado
- `match:scored` - Punto anotado
- `controller:buttonPress` - Botón presionado
- `serial:connected` - Puerto serie conectado
- `notification:new` - Nueva notificación

## 🗄️ Estructura de Base de Datos

### Tablas Principales
- `users` - Usuarios del sistema
- `tournaments` - Torneos
- `categories` - Categorías de competencia
- `competitors` - Competidores
- `matches` - Combates
- `clubs` - Clubes/escuelas
- `registrations` - Inscripciones
- `notifications` - Notificaciones

Ver [DATABASE_DOCUMENTATION.md](./DATABASE_DOCUMENTATION.md) para detalles completos.

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Tests en modo watch
npm run test:watch

# Coverage
npm run test:coverage
```

## 🚀 Despliegue

### Desarrollo
```bash
npm run dev
```

### Producción
```bash
# Construir aplicación
npm run build

# Ejecutar en producción
npm start
```

### Docker (próximamente)
```bash
docker-compose up -d
```

## 🔧 Scripts Disponibles

- `npm run dev` - Desarrollo con hot reload
- `npm run build` - Construir para producción
- `npm start` - Ejecutar en producción
- `npm run db:generate` - Generar cliente Prisma
- `npm run db:migrate` - Ejecutar migraciones
- `npm run db:studio` - Abrir Prisma Studio
- `npm run swagger` - Generar documentación
- `npm test` - Ejecutar tests
- `npm run lint` - Verificar código
- `npm run lint:fix` - Corregir errores de lint

## 🤝 Contribuir

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia ISC.

## 🆘 Soporte

Para soporte técnico:
- 📧 Email: support@tournament.com
- 📖 Documentación: http://localhost:3000/api-docs
- 🐛 Issues: GitHub Issues

## 🔮 Roadmap

- [ ] Panel de administración web
- [ ] App móvil para competidores
- [ ] Integración con sistemas de pago
- [ ] Análisis avanzado con IA
- [ ] Soporte multi-idioma
- [ ] API para terceros

---

**¡Desarrollado con ❤️ para la comunidad de Taekwondo!** 🥋
