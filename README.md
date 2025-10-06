# E-Martials - Sistema de Gestión de Torneos de Taekwondo

Sistema completo para la gestión de torneos de taekwondo con funcionalidades avanzadas de control, puntuación en tiempo real y gestión de competidores.

## 🚀 Características

- **Gestión de Torneos**: Creación y administración completa de torneos
- **Sistema de Competidores**: Registro y gestión de participantes
- **Puntuación en Tiempo Real**: Sistema de scoring compatible con estándares WT
- **Control de Hardware**: Integración con dispositivos seriales para control remoto
- **Sistema de Jueces**: Gestión y configuración de paneles de jueces
- **Brackets Automáticos**: Generación automática de llaves de eliminación
- **Dashboard en Tiempo Real**: Interfaz moderna y responsive

## 📋 Prerequisitos

Antes de ejecutar el sistema, asegúrate de tener instalado:

- **Node.js** (v20.0.0 o superior)
- **pnpm** (gestor de paquetes recomendado)
- **PostgreSQL** o **SQLite** (para la base de datos)

### Instalación de prerequisitos

```bash
# Instalar Node.js (usando nvm recomendado)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# Instalar pnpm
npm install -g pnpm
```

## 🛠️ Instalación

1. **Clonar el repositorio**
```bash
git clone https://github.com/imchacolla/emartials.git
cd emartials
```

2. **Instalar dependencias del backend**
```bash
cd backend
pnpm install
```

3. **Instalar dependencias del frontend**
```bash
cd ../taekwondo-frontend
pnpm install
```

## ⚙️ Configuración

### Backend

1. **Configurar la base de datos**
```bash
cd backend
```

2. **Crear archivo de configuración**
```bash
cp .env.example .env
```

3. **Editar el archivo .env** con tus configuraciones:
```env
# Base de datos
DATABASE_URL="postgresql://username:password@localhost:5432/emartials_db"
# O para SQLite (desarrollo)
# DATABASE_URL="file:./dev.db"

# Servidor
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=tu_jwt_secret_muy_seguro

# Hardware (opcional)
SERIAL_PORT=/dev/ttyUSB0
```

4. **Ejecutar migraciones de base de datos**
```bash
pnpm db:migrate
pnpm db:seed
```

## 🚀 Ejecución del Sistema

### Opción 1: Desarrollo (Recomendado)

**Terminal 1 - Backend:**
```bash
cd backend
pnpm dev
```
El backend estará disponible en: `http://localhost:3000`

**Terminal 2 - Frontend:**
```bash
cd taekwondo-frontend
pnpm dev
```
El frontend estará disponible en: `http://localhost:5173`

### Opción 2: Producción

**Backend:**
```bash
cd backend
pnpm build
pnpm start
```

**Frontend:**
```bash
cd taekwondo-frontend
pnpm build
pnpm preview
```

## 📁 Estructura del Proyecto

```
emartials/
├── backend/                    # API Backend (Node.js + TypeScript)
│   ├── src/
│   │   ├── routes/            # Rutas de la API
│   │   ├── services/          # Lógica de negocio
│   │   ├── controllers/       # Controladores
│   │   ├── middleware/        # Middleware personalizado
│   │   └── utils/            # Utilidades
│   ├── prisma/               # Esquemas y migraciones de BD
│   └── dist/                 # Código compilado
├── taekwondo-frontend/        # Frontend (Vue.js 3)
│   ├── src/
│   │   ├── components/       # Componentes Vue
│   │   ├── views/           # Páginas principales
│   │   ├── router/          # Configuración de rutas
│   │   └── assets/          # Recursos estáticos
│   └── dist/                # Build de producción
└── README.md
```

## 🔧 Scripts Disponibles

### Backend
```bash
pnpm dev          # Desarrollo con hot reload
pnpm build        # Compilar TypeScript
pnpm start        # Ejecutar en producción
pnpm db:migrate   # Ejecutar migraciones
pnpm db:seed      # Poblar base de datos
pnpm db:studio    # Abrir Prisma Studio
```

### Frontend
```bash
pnpm dev          # Servidor de desarrollo
pnpm build        # Build para producción
pnpm preview      # Preview del build
pnpm lint         # Linter
```

## 🔌 API Endpoints

La API REST está disponible en `http://localhost:3000/api/` con los siguientes endpoints principales:

- `GET /api/tournaments` - Listar torneos
- `POST /api/tournaments` - Crear torneo
- `GET /api/competitors` - Listar competidores
- `POST /api/competitors` - Registrar competidor
- `GET /api/matches` - Listar combates
- `POST /api/matches` - Crear combate
- `PUT /api/matches/:id/score` - Actualizar puntuación

📖 **Documentación completa de la API**: Ver `backend/API_DOCUMENTATION_SUMMARY.md`

## 🔧 Configuración de Hardware

El sistema soporta integración con hardware serial para control remoto:

1. Conectar dispositivo serial
2. Configurar puerto en `.env`:
```env
SERIAL_PORT=/dev/ttyUSB0  # Linux/Mac
# SERIAL_PORT=COM3        # Windows
```
3. Reiniciar el backend

## 🐛 Solución de Problemas

### Problemas Comunes

**Error de puerto ocupado:**
```bash
# Cambiar puerto en .env o matar proceso
lsof -ti:3000 | xargs kill -9
```

**Error de base de datos:**
```bash
cd backend
pnpm db:reset    # Resetear BD
pnpm db:migrate  # Aplicar migraciones
```

**Error de dependencias:**
```bash
# Limpiar cache y reinstalar
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

## 📝 Desarrollo

### Agregar nuevas funcionalidades

1. **Backend**: Agregar rutas en `backend/src/routes/`
2. **Frontend**: Crear componentes en `taekwondo-frontend/src/components/`
3. **Base de datos**: Modificar schema en `backend/prisma/schema.prisma`

### Testing

```bash
# Backend
cd backend
pnpm test

# Frontend  
cd taekwondo-frontend
pnpm test
```

## 🤝 Contribuir

1. Fork el proyecto
2. Crear rama de feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -m 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE` para más detalles.

## 👨‍💻 Autor

**imchacolla** - [GitHub](https://github.com/imchacolla)

---

## 📞 Soporte

Si tienes problemas o preguntas:

1. Revisa la [documentación](./backend/API_DOCUMENTATION_SUMMARY.md)
2. Busca en [Issues](https://github.com/imchacolla/emartials/issues)
3. Crea un nuevo issue si no encuentras solución

¡Disfruta desarrollando con E-Martials! 🥋
