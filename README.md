# Nexus Chat

Plataforma de chat en tiempo real inspirada en Discord y Slack. Demuestra dominio de aplicaciones WebSocket con arquitectura escalable.

## Stack tecnológico

| Capa | Tecnología |
|------|------------|
| Backend | Node.js, Express, Socket.io |
| Base de datos | PostgreSQL (historial persistente) |
| Cache / Pub-Sub | Redis (presencia, adapter Socket.io) |
| Frontend | React 18, Vite, Tailwind CSS, Framer Motion |
| Tiempo real | WebSockets (Socket.io) |

## Funcionalidades

- **Salas de chat** — Servidores con canales de texto
- **Mensajes en tiempo real** — WebSockets con acknowledgements
- **Usuarios online** — Presencia global y por canal (Redis)
- **Subida de archivos** — Imágenes, PDF, audio, video
- **Emojis** — Picker integrado + reacciones en mensajes
- **Notificaciones** — Menciones @usuario en tiempo real
- **Roles y permisos** — Admin, Moderador, Miembro
- **Búsqueda de mensajes** — Full-text con ILIKE + índices GIN
- **Historial persistente** — PostgreSQL con paginación

## Arquitectura escalable

```
┌─────────────┐     ┌─────────────┐
│  React App  │────▶│  Express    │
│  (Vite)     │     │  REST API   │
└──────┬──────┘     └──────┬──────┘
       │ WebSocket          │
       ▼                    ▼
┌─────────────┐     ┌─────────────┐
│  Socket.io  │◀───▶│    Redis    │
│  Server     │     │  Pub/Sub    │
└──────┬──────┘     └─────────────┘
       │
       ▼
┌─────────────┐
│ PostgreSQL  │
└─────────────┘
```

- **Redis Adapter** para Socket.io permite múltiples instancias del servidor
- **Presencia** almacenada en Redis (no en memoria del proceso)
- **JWT** para autenticación stateless

## Inicio rápido

### Requisitos

- Node.js 18+
- Docker (para PostgreSQL y Redis)

### 1. Infraestructura

```bash
docker compose up -d
```

### 2. Instalar dependencias

```bash
npm run install:all
```

### 3. Configurar base de datos

```bash
cp server/.env.example server/.env
npm run db:migrate
npm run db:seed
```

### 4. Ejecutar en desarrollo

```bash
npm run dev
```

- **Frontend:** http://localhost:5173
- **API:** http://localhost:3001

### Cuentas de demostración

| Email | Contraseña |
|-------|------------|
| admin@nexus.chat | admin123 |
| alice@nexus.chat | demo123 |
| bob@nexus.chat | demo123 |

## Estructura del proyecto

```
├── client/          # React + Vite + Tailwind
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── api/
├── server/          # Node.js + Express + Socket.io
│   └── src/
│       ├── routes/
│       ├── socket/
│       ├── db/
│       └── redis/
└── docker-compose.yml
```

## API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/login` | Iniciar sesión |
| POST | `/api/auth/register` | Registro |
| GET | `/api/servers` | Listar servidores |
| GET | `/api/servers/:id/channels` | Canales |
| GET | `/api/messages/channel/:id` | Historial |
| GET | `/api/messages/search?q=` | Búsqueda |
| POST | `/api/upload` | Subir archivo |

## Eventos Socket.io

| Evento | Dirección | Descripción |
|--------|-----------|-------------|
| `channel:join` | Cliente → Servidor | Unirse a canal |
| `message:send` | Cliente → Servidor | Enviar mensaje |
| `message:new` | Servidor → Cliente | Nuevo mensaje |
| `typing:start` | Bidireccional | Indicador escribiendo |
| `presence:channel` | Servidor → Cliente | Usuarios online en canal |
| `reaction:toggle` | Cliente → Servidor | Reacción emoji |
| `notification:new` | Servidor → Cliente | Nueva notificación |

## Producción

```bash
npm run build
NODE_ENV=production node server/dist/index.js
```

Configura variables de entorno seguras (`JWT_SECRET`, `DATABASE_URL`, `REDIS_URL`).

## Licencia

MIT
