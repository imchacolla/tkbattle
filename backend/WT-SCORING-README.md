# Sistema de Puntuación WT (World Taekwondo) 🥋

## Descripción

Este sistema implementa las reglas oficiales de puntuación de World Taekwondo (WT) con validación de consenso entre jueces, manejo de penalizaciones y seguimiento en tiempo real de combates.

## Características Principales

### 🎯 Consenso de Jueces
- **Ventana de consenso**: 1000ms (1 segundo) para validar técnicas
- **Mínimo de jueces**: 2+ jueces deben presionar dentro de la ventana
- **Validación automática**: Solo se otorgan puntos con consenso válido

### 🏆 Técnicas y Puntuación
- **Patada al cuerpo (KICK_BODY)**: 2 puntos
- **Patada a la cabeza (KICK_HEAD)**: 3 puntos  
- **Patada giratoria al cuerpo (KICK_BODY_TURN)**: 4 puntos
- **Patada giratoria a la cabeza (KICK_HEAD_TURN)**: 5 puntos
- **Golpe al cuerpo (PUNCH_BODY)**: 1 punto

### ⚠️ Sistema de Penalizaciones (Gam-jeom)
- **Gam-jeom**: Penalización que otorga 1 punto al oponente
- **Seguimiento automático**: Registro de todas las penalizaciones
- **Motivos de penalización**: Configurables según reglas WT

### 🔧 Mapeo de Hardware
- **Configuración DAEDO**: Mapeo hexadecimal para controles de jueces
- **3 Jueces**: Soporte para sistema estándar de 3 jueces
- **Buttons por juez**: 4 botones (2 competidores x 2 técnicas principales)

## API Endpoints

### Inicialización del Sistema
```bash
POST /api/wt-scoring/initialize
# Inicializa el mapeo de hardware por defecto
```

### Monitoreo de Combates
```bash
# Iniciar monitoreo de consenso
POST /api/wt-scoring/matches/{matchId}/start-monitoring

# Detener monitoreo
POST /api/wt-scoring/matches/{matchId}/stop-monitoring
```

### Procesamiento de Técnicas
```bash
# Procesar presión de botón de juez
POST /api/wt-scoring/matches/{matchId}/button-press
{
  "hexValue": "0x11"  // Valor hexadecimal del botón presionado
}
```

### Penalizaciones
```bash
# Agregar penalización (Gam-jeom)
POST /api/wt-scoring/matches/{matchId}/penalty
{
  "competitor": "BLUE",           // "BLUE" o "RED"
  "reason": "stepping_out",       // Motivo de la penalización
  "awardedBy": "referee"          // Quien otorga la penalización
}
```

### Anulación de Consenso
```bash
# Anular consenso (quitar puntos otorgados)
POST /api/wt-scoring/consensus/{consensusId}/annul
{
  "annulledBy": "referee"         // Quien anula el consenso
}
```

### Estadísticas del Combate
```bash
# Obtener estadísticas detalladas
GET /api/wt-scoring/matches/{matchId}/statistics
```

## Mapeo de Hardware por Defecto

### Juez 1
- `0x11` - Azul Cabeza (3 pts)
- `0x12` - Azul Cuerpo (2 pts)  
- `0x13` - Rojo Cabeza (3 pts)
- `0x14` - Rojo Cuerpo (2 pts)

### Juez 2  
- `0x21` - Azul Cabeza (3 pts)
- `0x22` - Azul Cuerpo (2 pts)
- `0x23` - Rojo Cabeza (3 pts)
- `0x24` - Rojo Cuerpo (2 pts)

### Juez 3
- `0x31` - Azul Cabeza (3 pts)
- `0x32` - Azul Cuerpo (2 pts)
- `0x33` - Rojo Cabeza (3 pts)
- `0x34` - Rojo Cuerpo (2 pts)

## Eventos WebSocket en Tiempo Real

El sistema emite eventos WebSocket para actualizaciones en tiempo real:

### Eventos de Jueces
- `judgeButtonPress` - Cuando un juez presiona un botón
- `consensusReached` - Cuando se alcanza consenso válido
- `consensusAnnulled` - Cuando se anula un consenso

### Eventos de Puntuación
- `scoreUpdate` - Actualización de puntuación
- `penaltyAdded` - Nueva penalización agregada

## Ejemplo de Flujo de Combate

1. **Iniciar Monitoreo**:
   ```bash
   POST /api/wt-scoring/matches/1/start-monitoring
   ```

2. **Técnica Ejecutada** (automático desde hardware):
   - Juez 1 presiona `0x11` (Azul Cabeza)
   - Juez 2 presiona `0x11` (Azul Cabeza) dentro de 1000ms
   - Sistema valida consenso: ✅ 2+ jueces
   - Se otorgan 3 puntos al competidor Azul

3. **Penalización**:
   ```bash
   POST /api/wt-scoring/matches/1/penalty
   {
     "competitor": "RED",
     "reason": "stepping_out",
     "awardedBy": "referee"
   }
   ```

4. **Anular Técnica** (si es necesario):
   ```bash
   POST /api/wt-scoring/consensus/123/annul
   {
     "annulledBy": "referee"
   }
   ```

## Base de Datos

### Tablas WT
- `JudgeButtonPress` - Registro de todas las presiones de botones
- `JudgeConsensus` - Consensos validados y puntos otorgados
- `MatchPenalty` - Penalizaciones del combate
- `HardwareMapping` - Configuración de mapeo de hardware

## Configuración de Desarrollo

```bash
# Instalar dependencias
npm install

# Ejecutar migraciones de BD
npx prisma db push

# Inicializar mapeo de hardware
npm run dev
# El sistema auto-inicializa el mapeo en desarrollo
```

## Documentación Swagger

Accede a la documentación completa de la API en:
```
http://localhost:3000/api-docs
```

## Integración con Hardware DAEDO

El sistema está diseñado para integrarse con controles DAEDO:
- Comunicación serial automática
- Mapeo hexadecimal configurable
- Validación de consenso en tiempo real
- Soporte para hasta 3 jueces simultáneos

---

**Desarrollado siguiendo las reglas oficiales de World Taekwondo (WT)** 🏅