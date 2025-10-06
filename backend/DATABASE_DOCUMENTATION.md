# 🥋 Base de Datos del Sistema de Torneos de Taekwondo

## 📋 Descripción General

Esta base de datos está diseñada para gestionar completamente un sistema de torneos de taekwondo, incluyendo:
- Gestión de usuarios y roles
- Administración de torneos y categorías
- Sistema de inscripciones y pagos
- Gestión de clubes y competidores
- Sistema de combates y puntuación
- Comunicación con hardware serial
- Notificaciones y streaming en vivo

## 🏗️ Estructura de Tablas

### 👥 GESTIÓN DE USUARIOS

#### `users` - Usuarios del Sistema
Gestiona todos los usuarios del sistema con diferentes roles.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único del usuario |
| `email` | VARCHAR UNIQUE | Email único del usuario |
| `password` | VARCHAR | Contraseña hasheada |
| `first_name` | VARCHAR | Nombre del usuario |
| `last_name` | VARCHAR | Apellido del usuario |
| `phone_number` | VARCHAR | Número de teléfono |
| `role` | ENUM | Rol del usuario (ADMIN, ORGANIZER, INSTRUCTOR, COMPETITOR, PARENT, REFEREE, OPERATOR) |
| `is_active` | BOOLEAN | Si el usuario está activo |
| `email_verified` | BOOLEAN | Si el email está verificado |
| `created_at` | TIMESTAMP | Fecha de creación |
| `updated_at` | TIMESTAMP | Fecha de última actualización |

**Roles disponibles:**
- `ADMIN`: Administrador del sistema
- `ORGANIZER`: Organizador de torneos
- `INSTRUCTOR`: Instructor de club
- `COMPETITOR`: Competidor
- `PARENT`: Padre/tutor
- `REFEREE`: Árbitro
- `OPERATOR`: Operador de combates

---

### 🏆 GESTIÓN DE TORNEOS

#### `tournaments` - Torneos
Tabla principal para gestionar torneos.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único del torneo |
| `name` | VARCHAR | Nombre del torneo |
| `description` | TEXT | Descripción detallada |
| `start_date` | DATE | Fecha de inicio |
| `end_date` | DATE | Fecha de finalización |
| `venue` | VARCHAR | Lugar del evento |
| `address` | VARCHAR | Dirección completa |
| `city` | VARCHAR | Ciudad |
| `country` | VARCHAR | País |
| `organizer_id` | INT FK | Referencia al organizador |
| `status` | ENUM | Estado del torneo |
| `logo` | VARCHAR | URL del logo |
| `max_participants` | INT | Máximo de participantes |
| `registration_fee` | DECIMAL | Costo de inscripción |
| `registration_deadline` | TIMESTAMP | Fecha límite de inscripción |
| `rules` | TEXT | Reglas del torneo |
| `prizes` | TEXT | Información de premios |
| `is_public` | BOOLEAN | Si es público |
| `livestream_url` | VARCHAR | URL de transmisión en vivo |

**Estados del torneo:**
- `DRAFT`: Borrador
- `OPEN_REGISTRATION`: Inscripciones abiertas
- `REGISTRATION_CLOSED`: Inscripciones cerradas
- `IN_PROGRESS`: En progreso
- `COMPLETED`: Completado
- `CANCELLED`: Cancelado

#### `categories` - Categorías de Competencia
Define las categorías dentro de cada torneo.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `tournament_id` | INT FK | Referencia al torneo |
| `name` | VARCHAR | Nombre de la categoría |
| `min_age` | INT | Edad mínima |
| `max_age` | INT | Edad máxima |
| `min_weight` | DECIMAL | Peso mínimo (kg) |
| `max_weight` | DECIMAL | Peso máximo (kg) |
| `gender` | ENUM | Género (MALE, FEMALE, MIXED) |
| `style` | ENUM | Estilo (KYORUGI, POOMSAE, BREAKING) |
| `belt` | VARCHAR | Cinturón/grado requerido |
| `max_participants` | INT | Máximo participantes |
| `registration_fee` | DECIMAL | Costo específico |
| `is_active` | BOOLEAN | Si está activa |

---

### 🥊 SISTEMA DE FASES Y BRACKETS

#### `phases` - Fases del Torneo
Gestiona las diferentes fases de competencia.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `category_id` | INT FK | Referencia a la categoría |
| `name` | VARCHAR | Nombre de la fase |
| `type` | ENUM | Tipo de fase |
| `order` | INT | Orden de la fase |
| `status` | ENUM | Estado de la fase |
| `start_date` | TIMESTAMP | Fecha de inicio |
| `end_date` | TIMESTAMP | Fecha de fin |

**Tipos de fase:**
- `ELIMINATION`: Eliminación directa
- `ROUND_ROBIN`: Todos contra todos
- `SWISS`: Sistema suizo
- `PLAYOFF`: Playoffs

#### `brackets` - Llaves/Brackets
Estructura de los brackets de competencia.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `phase_id` | INT FK | Referencia a la fase |
| `match_id` | INT FK | Referencia al combate |
| `position` | INT | Posición en el bracket |
| `round` | VARCHAR | Ronda (ej: "Final", "Semifinal") |
| `order` | INT | Orden de ejecución |

---

### 🏟️ CLUBES Y COMPETIDORES

#### `clubs` - Clubes/Escuelas
Gestiona los clubes participantes.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `name` | VARCHAR | Nombre del club |
| `logo` | VARCHAR | URL del logo |
| `address` | VARCHAR | Dirección |
| `city` | VARCHAR | Ciudad |
| `state` | VARCHAR | Estado/Provincia |
| `country` | VARCHAR | País |
| `phone_number` | VARCHAR | Teléfono |
| `email` | VARCHAR | Email de contacto |
| `website` | VARCHAR | Sitio web |
| `representative` | VARCHAR | Representante |
| `founded_year` | INT | Año de fundación |
| `is_active` | BOOLEAN | Si está activo |

#### `competitors` - Competidores
Información de los competidores.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `user_id` | INT FK | Referencia al usuario |
| `club_id` | INT FK | Referencia al club |
| `category_id` | INT FK | Referencia a la categoría |
| `first_name` | VARCHAR | Nombre |
| `last_name` | VARCHAR | Apellido |
| `gender` | ENUM | Género |
| `birth_date` | DATE | Fecha de nacimiento |
| `weight` | DECIMAL | Peso actual |
| `height` | DECIMAL | Altura |
| `belt` | VARCHAR | Grado/cinturón |
| `years_practice` | INT | Años de práctica |
| `blood_type` | VARCHAR | Tipo de sangre |
| `emergency_contact` | VARCHAR | Contacto de emergencia |
| `emergency_phone` | VARCHAR | Teléfono de emergencia |
| `medical_notes` | TEXT | Notas médicas |
| `photo_url` | VARCHAR | URL de la foto |
| `is_active` | BOOLEAN | Si está activo |

---

### 📝 SISTEMA DE INSCRIPCIONES

#### `registrations` - Inscripciones
Gestiona las inscripciones a torneos.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `user_id` | INT FK | Usuario que se inscribe |
| `tournament_id` | INT FK | Torneo |
| `category_id` | INT FK | Categoría |
| `status` | ENUM | Estado de inscripción |
| `payment_status` | ENUM | Estado del pago |
| `amount` | DECIMAL | Monto pagado |
| `payment_method` | VARCHAR | Método de pago |
| `payment_date` | TIMESTAMP | Fecha de pago |
| `notes` | TEXT | Notas adicionales |

**Estados de inscripción:**
- `PENDING`: Pendiente
- `APPROVED`: Aprobada
- `REJECTED`: Rechazada
- `CANCELLED`: Cancelada

**Estados de pago:**
- `PENDING`: Pendiente
- `PAID`: Pagado
- `REFUNDED`: Reembolsado
- `FAILED`: Fallido

---

### ⚔️ SISTEMA DE COMBATES

#### `matches` - Combates
Gestiona los combates individuales.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `blue_competitor_id` | INT FK | Competidor azul |
| `red_competitor_id` | INT FK | Competidor rojo |
| `operator_user_id` | INT FK | Operador del combate |
| `round_duration` | INT | Duración del round (segundos) |
| `number_of_rounds` | INT | Número de rounds |
| `scoring_mode` | ENUM | Modo de puntuación |
| `device_mode` | VARCHAR | Modo de dispositivos |
| `min_power` | INT | Potencia mínima |
| `communication_established` | BOOLEAN | Comunicación establecida |
| `start_time` | TIMESTAMP | Hora de inicio |
| `end_time` | TIMESTAMP | Hora de fin |
| `status` | ENUM | Estado del combate |
| `current_round` | INT | Round actual |
| `time_remaining` | INT | Tiempo restante |
| `last_handshake` | TIMESTAMP | Último handshake |
| `winner_color` | VARCHAR | Color ganador |
| `notes` | TEXT | Notas del combate |

**Modos de puntuación:**
- `ELECTRONIC`: Electrónico
- `MANUAL`: Manual
- `HYBRID`: Híbrido

#### `round_results` - Resultados por Round
Almacena los resultados de cada round.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `match_id` | INT FK | Referencia al combate |
| `round_number` | INT | Número del round |
| `blue_points` | INT | Puntos del competidor azul |
| `red_points` | INT | Puntos del competidor rojo |
| `blue_penalties` | INT | Penalizaciones azul |
| `red_penalties` | INT | Penalizaciones rojo |
| `blue_hits` | INT | Golpes azul |
| `red_hits` | INT | Golpes rojo |
| `round_winner` | VARCHAR | Ganador del round |
| `start_time` | TIMESTAMP | Inicio del round |
| `end_time` | TIMESTAMP | Fin del round |
| `duration` | INT | Duración en segundos |

---

### 🔌 COMUNICACIÓN CON HARDWARE

#### `hardware_connections` - Conexiones de Hardware
Registra la comunicación con dispositivos seriales.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `match_id` | INT FK | Combate asociado |
| `protocol_id` | INT FK | Protocolo utilizado |
| `power` | INT | Potencia registrada |
| `timestamp` | TIMESTAMP | Momento del registro |
| `processed` | BOOLEAN | Si fue procesado |
| `is_handshake` | BOOLEAN | Si es handshake |
| `raw_data` | VARCHAR | Datos crudos recibidos |

#### `protocol_identifiers` - Identificadores de Protocolo
Define los protocolos de comunicación con controles.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `data_identifier` | INT UNIQUE | Identificador de datos |
| `judge_number` | INT | Número de juez |
| `action_type` | VARCHAR | Tipo de acción |
| `competitor_color` | VARCHAR | Color del competidor |
| `device_type` | VARCHAR | Tipo de dispositivo |
| `is_electronic` | BOOLEAN | Si es electrónico |
| `fixed_power_data` | INT | Datos de potencia fija |
| `points_awarded` | INT | Puntos otorgados |
| `description` | VARCHAR | Descripción |

---

### 🔔 SISTEMA DE NOTIFICACIONES

#### `notifications` - Notificaciones
Gestiona las notificaciones del sistema.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `user_id` | INT FK | Usuario destinatario |
| `tournament_id` | INT FK | Torneo relacionado |
| `type` | ENUM | Tipo de notificación |
| `title` | VARCHAR | Título |
| `message` | TEXT | Mensaje |
| `is_read` | BOOLEAN | Si fue leída |
| `priority` | ENUM | Prioridad |
| `scheduled_for` | TIMESTAMP | Programada para |
| `sent_at` | TIMESTAMP | Enviada en |

**Tipos de notificación:**
- `REGISTRATION_CONFIRMATION`: Confirmación de inscripción
- `PAYMENT_CONFIRMATION`: Confirmación de pago
- `SCHEDULE_UPDATE`: Actualización de horarios
- `MATCH_REMINDER`: Recordatorio de combate
- `RESULT_NOTIFICATION`: Notificación de resultados
- `TOURNAMENT_UPDATE`: Actualización de torneo
- `SYSTEM_ANNOUNCEMENT`: Anuncio del sistema

---

### 📁 MULTIMEDIA Y STREAMING

#### `media_files` - Archivos Multimedia
Gestiona archivos de medios.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `filename` | VARCHAR | Nombre del archivo |
| `original_name` | VARCHAR | Nombre original |
| `mime_type` | VARCHAR | Tipo MIME |
| `size` | INT | Tamaño en bytes |
| `path` | VARCHAR | Ruta del archivo |
| `url` | VARCHAR | URL pública |
| `type` | ENUM | Tipo de media |
| `entity_type` | VARCHAR | Tipo de entidad |
| `entity_id` | INT | ID de entidad |
| `uploaded_by` | INT | Usuario que subió |
| `is_public` | BOOLEAN | Si es público |

#### `live_streams` - Transmisiones en Vivo
Gestiona las transmisiones en vivo.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `tournament_id` | INT FK | Torneo asociado |
| `title` | VARCHAR | Título del stream |
| `description` | TEXT | Descripción |
| `stream_key` | VARCHAR | Clave del stream |
| `stream_url` | VARCHAR | URL del stream |
| `status` | ENUM | Estado del stream |
| `viewer_count` | INT | Conteo de espectadores |
| `start_time` | TIMESTAMP | Hora de inicio |
| `end_time` | TIMESTAMP | Hora de fin |
| `is_public` | BOOLEAN | Si es público |
| `chat_enabled` | BOOLEAN | Chat habilitado |

---

### ⚙️ CONFIGURACIÓN Y AUDITORÍA

#### `system_config` - Configuración del Sistema
Almacena configuraciones globales.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `key` | VARCHAR UNIQUE | Clave de configuración |
| `value` | VARCHAR | Valor |
| `description` | VARCHAR | Descripción |
| `category` | VARCHAR | Categoría |
| `is_public` | BOOLEAN | Si es pública |

#### `audit_logs` - Registro de Auditoría
Registra todas las acciones del sistema.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Identificador único |
| `user_id` | INT | Usuario que ejecutó |
| `action` | VARCHAR | Acción realizada |
| `entity_type` | VARCHAR | Tipo de entidad |
| `entity_id` | INT | ID de entidad |
| `old_values` | JSON | Valores anteriores |
| `new_values` | JSON | Valores nuevos |
| `ip_address` | VARCHAR | Dirección IP |
| `user_agent` | VARCHAR | User agent |
| `created_at` | TIMESTAMP | Momento de la acción |

---

## 🔗 Relaciones Principales

1. **Usuario → Torneos**: Un usuario puede organizar múltiples torneos
2. **Torneo → Categorías**: Un torneo tiene múltiples categorías
3. **Categoría → Competidores**: Una categoría tiene múltiples competidores
4. **Competidores → Combates**: Los competidores participan en combates
5. **Combates → Resultados**: Cada combate tiene resultados por round
6. **Hardware → Combates**: Los dispositivos envían datos a combates específicos

## 📊 Índices Recomendados

```sql
-- Índices para optimizar consultas frecuentes
CREATE INDEX idx_tournaments_status ON tournaments(status);
CREATE INDEX idx_tournaments_organizer ON tournaments(organizer_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_competitors ON matches(blue_competitor_id, red_competitor_id);
CREATE INDEX idx_hardware_match_timestamp ON hardware_connections(match_id, timestamp);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
```

## 🛡️ Consideraciones de Seguridad

1. **Contraseñas**: Hasheadas con bcrypt
2. **JWT**: Para autenticación de APIs
3. **Roles**: Sistema de permisos basado en roles
4. **Auditoría**: Registro completo de acciones
5. **Validación**: Uso de Zod para validación de datos
6. **Rate Limiting**: Limitación de solicitudes por IP

## 🚀 Funcionalidades Principales Soportadas

✅ **Gestión de Inscripciones**: Registro online y pagos
✅ **Sorteos y Brackets**: Generación automática de llaves
✅ **Comunicación Serial**: Integración con controles remotos
✅ **Notificaciones**: Sistema completo de alertas
✅ **Marcadores Digitales**: Puntuación en tiempo real
✅ **Streaming**: Transmisión en vivo de eventos
✅ **Multimedia**: Gestión de fotos y videos
✅ **Reportes**: Generación de documentos PDF
✅ **WebSockets**: Comunicación en tiempo real
✅ **API REST**: Documentada con Swagger