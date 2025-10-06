# API Documentation Summary - Tournament System

## Swagger Documentation Complete

La documentación completa de las APIs del sistema de torneos ha sido actualizada con especificaciones OpenAPI 3.0 comprensivas.

## Endpoints Documentados

### 🔐 Authentication (/api/auth)
- **POST** `/register` - Registro de usuarios
- **POST** `/login` - Autenticación de usuarios
- **GET** `/me` - Perfil del usuario actual
- **POST** `/verify-email` - Verificación de email
- **POST** `/forgot-password` - Recuperación de contraseña

### 🏆 Tournaments (/api/tournaments)
- **GET** `/` - Lista de torneos con paginación y filtros
- **POST** `/` - Crear nuevo torneo
- **GET** `/{id}` - Obtener torneo específico
- **PUT** `/{id}` - Actualizar torneo
- **DELETE** `/{id}` - Eliminar torneo

### 👥 Competitors (/api/competitors)
- **GET** `/` - Lista de competidores con filtros y búsqueda
- **POST** `/` - Crear nuevo competidor
- **GET** `/{id}` - Obtener competidor específico
- **PUT** `/{id}` - Actualizar competidor
- **DELETE** `/{id}` - Eliminar competidor

### 📋 Categories (/api/categories)
- **GET** `/` - Lista de categorías con filtros (torneo, estilo, género)
- **POST** `/` - Crear nueva categoría
- **GET** `/{id}` - Obtener categoría específica
- **PUT** `/{id}` - Actualizar categoría
- **DELETE** `/{id}` - Eliminar categoría

### 🏢 Clubs (/api/clubs)
- **GET** `/` - Lista de clubes con conteo de competidores
- **GET** `/{id}` - Obtener club específico con competidores

### 📝 Registrations (/api/registrations)
- **GET** `/` - Lista de registros
- **POST** `/` - Crear nuevo registro
- **GET** `/{id}` - Obtener registro específico
- **PUT** `/{id}` - Actualizar registro
- **DELETE** `/{id}` - Eliminar registro
- **POST** `/tournament/{tournamentId}/generate-brackets` - Generar brackets de eliminación

### ⚔️ Tournament Matches (/api/tournament-matches)
- **GET** `/{tournamentId}/matches` - Lista de combates del torneo
- **GET** `/{id}` - Obtener combate específico
- **POST** `/{id}/start` - Iniciar combate
- **POST** `/{id}/end` - Finalizar combate
- **POST** `/{id}/score` - Actualizar puntaje

### 🔧 Hardware (/api/hardware)
- **GET** `/serial-ports` - Listar puertos serie disponibles
- **GET** `/connection/status` - Estado de conexión hardware
- **POST** `/connect` - Conectar dispositivo DAEDO
- **POST** `/disconnect` - Desconectar hardware
- **POST** `/test-communication` - Prueba de comunicación
- **GET** `/scoring/status` - Estado del sistema de puntuación
- **POST** `/scoring/reset` - Reiniciar sistema de puntuación

## Schemas Documentados

### 📊 Entidades Principales
- **User** - Usuario del sistema con roles y permisos
- **Tournament** - Torneo con fechas, ubicación y estado
- **Competitor** - Competidor con información personal y club
- **Category** - Categoría con rangos de edad, peso y género
- **Club** - Club deportivo
- **Registration** - Registro de competidor en torneo
- **TournamentMatch** - Combate de torneo con estado y puntuación

### 🔄 Schemas de Respuesta
- **Error** - Esquema estándar de errores
- **SerialPortInfo** - Información de puertos serie

## Características de la Documentación

### ✅ Completitud
- Todos los endpoints principales documentados
- Parámetros de consulta con validación
- Esquemas de request/response detallados
- Códigos de estado HTTP apropiados
- Ejemplos de respuesta

### 🏷️ Organización
- Endpoints agrupados por tags lógicos
- Descripciones claras en español
- Parámetros obligatorios y opcionales marcados
- Validaciones de tipos de datos

### 🔍 Filtros y Paginación
- Paginación estándar (page, limit)
- Filtros por estado, género, estilo
- Búsqueda por texto
- Ordenamiento configurable

### 🎯 Hardware Integration
- Documentación completa de comunicación con dispositivos DAEDO
- Estados de conexión y configuración
- Endpoints de prueba y diagnóstico
- Gestión de puertos serie

## Acceso a la Documentación

La documentación Swagger está disponible en:
- **Desarrollo**: `http://localhost:3000/api-docs`
- **Interfaz interactiva** con posibilidad de probar endpoints
- **Exportación** en formato JSON/YAML

## Beneficios Implementados

1. **Desarrollo Frontend**: APIs claramente definidas para integración
2. **Testing**: Esquemas para validación automática
3. **Onboarding**: Documentación de referencia para nuevos desarrolladores
4. **API Contracts**: Especificaciones precisas para frontend/backend
5. **Hardware Integration**: Documentación completa del sistema DAEDO

---

**Actualizado**: $(date)
**Sistema**: Tournament Management API v1.0
**Tecnologías**: OpenAPI 3.0, Swagger UI, Express.js, Prisma ORM