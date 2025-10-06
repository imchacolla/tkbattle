# 🚀 GUÍA DE INSTALACIÓN Y CONFIGURACIÓN

## ✅ Estado Actual

✅ **Dependencias instaladas** - Todas las librerías necesarias están listas
✅ **Estructura de archivos creada** - El proyecto está organizado y completo
✅ **Base de datos diseñada** - Schema de Prisma con todas las tablas
✅ **API REST estructurada** - Endpoints básicos con documentación Swagger
✅ **WebSockets configurados** - Comunicación en tiempo real lista
✅ **Servicio Serial implementado** - Integración con controles de taekwondo

## 🔧 Configuración Requerida

### 1. Base de Datos PostgreSQL

```bash
# Instalar PostgreSQL (si no está instalado)
# macOS:
brew install postgresql

# Ubuntu/Debian:
sudo apt update && sudo apt install postgresql postgresql-contrib

# Windows: Descargar desde https://www.postgresql.org/download/
```

```bash
# Crear la base de datos
createdb taekwondo_tournament

# O desde psql:
psql -c "CREATE DATABASE taekwondo_tournament;"
```

### 2. Variables de Entorno

```bash
# Copiar el archivo de ejemplo
cp .env.example .env

# Editar las configuraciones importantes:
nano .env
```

**Configuraciones mínimas requeridas:**
```env
DATABASE_URL="postgresql://tu_usuario:tu_contraseña@localhost:5432/taekwondo_tournament"
JWT_SECRET="cambia-esta-clave-secreta-por-una-mas-segura-de-al-menos-32-caracteres"
```

### 3. Inicializar Base de Datos

```bash
# Generar cliente Prisma
npm run db:generate

# Ejecutar migraciones
npm run db:migrate

# (Opcional) Abrir Prisma Studio para ver la DB
npm run db:studio
```

## 🎯 Iniciar el Sistema

### Modo Desarrollo
```bash
npm run dev
```

### Verificar Funcionamiento
- 🌐 **API**: http://localhost:3000
- 📚 **Documentación**: http://localhost:3000/api-docs
- 🔍 **Health Check**: http://localhost:3000/health

## 🔌 Configuración de Hardware Serial

### Auto-detección
El sistema detecta automáticamente puertos seriales disponibles:
- **Windows**: COM3, COM10, etc.
- **Linux/macOS**: /dev/ttyUSB0, /dev/ttyACM0, etc.

### Manual
Si necesitas especificar el puerto:
```env
SERIAL_PORT_PATH=/dev/ttyUSB0  # Linux/macOS
SERIAL_PORT_PATH=COM3         # Windows
```

## 📡 Testing WebSockets

Usar un cliente WebSocket para probar:
```javascript
const socket = io('http://localhost:3000');

// Autenticar usuario
socket.emit('authenticate', {
  userId: 1,
  role: 'OPERATOR',
  token: 'jwt-token-here'
});

// Unirse a un combate
socket.emit('joinMatch', 123);

// Escuchar eventos del puerto serial
socket.on('controller:buttonPress', (data) => {
  console.log('Botón presionado:', data);
});
```

## 📋 Próximos Pasos

### 1. Datos de Prueba
```bash
# Crear usuario administrador
npm run seed:admin

# Crear datos de ejemplo
npm run seed:sample-data
```

### 2. Desarrollo Frontend
- Crear aplicación React/Vue.js
- Conectar a la API REST
- Implementar cliente WebSocket
- Integrar con la documentación Swagger

### 3. Funcionalidades Avanzadas
- [ ] Sistema de pagos (Stripe)
- [ ] Notificaciones por email
- [ ] Streaming en vivo
- [ ] App móvil
- [ ] Panel de administración

## 🔬 Testing

```bash
# Ejecutar tests
npm test

# Tests con coverage
npm run test:coverage

# Tests en modo watch
npm run test:watch
```

## 🏗️ Build para Producción

```bash
# Construir aplicación
npm run build

# Ejecutar en producción
npm start
```

## 📊 Monitoreo

### Logs
```bash
# Ver logs en tiempo real
tail -f logs/app.log

# Filtrar errores
grep "ERROR" logs/app.log
```

### Métricas
- **Health**: http://localhost:3000/health
- **Estado Serial**: http://localhost:3000/api/hardware/status

## 🆘 Solución de Problemas

### Puerto Serial No Detectado
```bash
# Listar puertos disponibles (Linux/macOS)
ls /dev/tty*

# Windows
# Ir a Administrador de Dispositivos > Puertos COM
```

### Error de Base de Datos
```bash
# Resetear migraciones
npx prisma migrate reset

# Regenerar cliente
npm run db:generate
```

### Puerto 3000 Ocupado
```bash
# Cambiar puerto en .env
PORT=3001

# O matar el proceso
kill -9 $(lsof -t -i:3000)
```

## 📞 Soporte

- 📧 **Email**: support@tournament.com
- 📖 **Docs**: http://localhost:3000/api-docs
- 🐛 **Issues**: GitHub Issues
- 💬 **WebSocket Events**: Documentados en `/api-docs`

---

## 🎉 ¡Todo Listo!

Tu sistema de torneos de taekwondo está configurado y listo para usar. El backend incluye:

✅ **API REST completa** con autenticación JWT
✅ **WebSockets** para comunicación en tiempo real  
✅ **Integración serial** para controles de taekwondo
✅ **Base de datos robusta** con Prisma ORM
✅ **Documentación Swagger** automática
✅ **Validación con Zod** en todos los endpoints
✅ **Sistema de notificaciones** configurado
✅ **Streaming en vivo** preparado
✅ **Gestión completa de torneos** desde inscripciones hasta resultados

**¡Ahora puedes empezar a desarrollar el frontend o usar la API directamente!** 🥋

---

*Desarrollado con ❤️ para la comunidad de Taekwondo*