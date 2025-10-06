# 🚀 Quick Start Guide - E-Martials

## Instalación Rápida (5 minutos)

### 1. Prerrequisitos
```bash
# Instalar Node.js v20+ y pnpm
npm install -g pnpm
```

### 2. Clonar e Instalar
```bash
git clone https://github.com/imchacolla/emartials.git
cd emartials

# Instalar dependencias del backend
cd backend
pnpm install

# Instalar dependencias del frontend
cd ../taekwondo-frontend
pnpm install
```

### 3. Configurar Base de Datos
```bash
cd ../backend
cp .env.example .env
# Edita .env si necesitas cambiar la configuración de BD

# Aplicar migraciones
pnpm db:migrate
pnpm db:seed
```

### 4. Ejecutar el Sistema

**Terminal 1 - Backend:**
```bash
cd backend
pnpm dev
# ✅ Backend corriendo en http://localhost:3000
```

**Terminal 2 - Frontend:**
```bash
cd taekwondo-frontend
pnpm dev
# ✅ Frontend corriendo en http://localhost:5173
```

### 5. Acceder al Sistema
- **Frontend:** http://localhost:5173
- **API Backend:** http://localhost:3000/api
- **Prisma Studio:** `pnpm db:studio` (desde carpeta backend)

## 🔧 Comandos Útiles

### Backend
```bash
pnpm dev          # Desarrollo
pnpm build        # Compilar
pnpm start        # Producción
pnpm db:migrate   # Aplicar migraciones
pnpm db:seed      # Poblar BD
pnpm db:studio    # Abrir Prisma Studio
pnpm db:reset     # Resetear BD
```

### Frontend
```bash
pnpm dev          # Desarrollo
pnpm build        # Build producción
pnpm preview      # Preview build
```

## 🐛 Solución de Problemas

**Puerto ocupado:**
```bash
lsof -ti:3000 | xargs kill -9  # Backend
lsof -ti:5173 | xargs kill -9  # Frontend
```

**Error de BD:**
```bash
cd backend
pnpm db:reset    # Resetear
pnpm db:migrate  # Aplicar migraciones
```

**Error de dependencias:**
```bash
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

## 📚 Recursos

- **Documentación API:** `backend/API_DOCUMENTATION_SUMMARY.md`
- **Documentación BD:** `backend/DATABASE_DOCUMENTATION.md`
- **README Completo:** `README.md`

¡Listo para usar! 🥋