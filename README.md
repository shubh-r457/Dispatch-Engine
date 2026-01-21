# Dispatch Engine

An enterprise-grade notification dispatch system built with NestJS, PostgreSQL, and RabbitMQ.

## 🎯 Features

- **Asynchronous Notification Processing**: Handle notifications via message queues
- **Multiple Channels**: Support for EMAIL, SMS, and PUSH notifications
- **Reliable Delivery**: Dead Letter Exchange (DLX) for failed messages
- **Status Tracking**: Real-time notification status monitoring
- **RESTful API**: Clean and well-documented endpoints

## 🏗️ Architecture

```
Client → REST API → PostgreSQL
              ↓
         RabbitMQ Queue
              ↓
         Worker Consumer → External Services
```

## 📋 Prerequisites

- Node.js >= 18.x
- PostgreSQL >= 14.x
- RabbitMQ >= 3.12.x
- npm or yarn

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/shubh-r457/Dispatch-Engine.git
cd Dispatch-Engine
```

### 2. Install dependencies

```bash
npm install
```

### 3. Install & Start PostgreSQL and RabbitMQ

**For detailed Windows installation instructions, see [SETUP.md](./SETUP.md)**

Quick summary:
- Install PostgreSQL from https://www.postgresql.org/download/windows/
- Install Erlang, then RabbitMQ from https://www.rabbitmq.com/download.html
- Create database: `dispatch_engine`
- Enable RabbitMQ management plugin

### 4. Configure environment variables

Update `.env` file with your local credentials if needed (default values are already set)

### 5. Set up the database

```bash
# Generate Prisma Client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate
```

### 5. Start the application

```bash
# Development mode with hot-reload
npm run start:dev

# Production mode
npm run start:prod
```

The API will be available at `http://localhost:3000`

## 📡 API Endpoints

### Dispatch Notification

```bash
POST /notifications/dispatch
```

**Request Body:**
```json
{
  "recipient": "user@example.com",
  "channel": "EMAIL",
  "payload": {
    "subject": "Welcome!",
    "message": "Thank you for joining us"
  }
}
```

**Response (202 Accepted):**
```json
{
  "message": "Notification dispatch request accepted",
  "notificationId": "uuid-here",
  "status": "PENDING"
}
```

### Get All Notifications

```bash
GET /notifications
```

### Get Notification by ID

```bash
GET /notifications/:id
```

## 🗄️ Database Schema

### Notification Entity

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Unique identifier |
| recipient | String | Email, phone, or user ID |
| channel | Enum | EMAIL, SMS, or PUSH |
| payload | JSON | Notification content |
| status | Enum | PENDING, PROCESSING, SENT, FAILED |
| attempts | Integer | Number of retry attempts |
| errorMessage | String | Error details if failed |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

## 🔧 Development Scripts

```bash
# Start development server
npm run start:dev

# Build for production
npm run build

# Generate Prisma Client
npm run prisma:generate

# Create and apply migrations
npm run prisma:migrate

# Open Prisma Studio (Database GUI)
npm run prisma:studio

# Run linting
npm run lint

# Run tests
npm run test
```

## 🔧 Local Services Configuration

### PostgreSQL
- **Port**: 5432
- **User**: postgres
- **Password**: postgres
- **Database**: dispatch_engine

### RabbitMQ
- **AMQP Port**: 5672
- **Management UI**: http://localhost:15672
- **Default User**: guest
- **Default Password**: guest

## 📝 Project Structure

```
src/
├── main.ts                          # Application entry point
├── app.module.ts                    # Root module
├── prisma/                          # Database module (Global)
│   ├── prisma.module.ts
│   └── prisma.service.ts
├── rabbitmq/                        # RabbitMQ module (Global)
│   ├── rabbitmq.module.ts
│   └── rabbitmq.service.ts          # Connection, publish, consume logic
├── notifications/                   # Notifications feature module
│   ├── notifications.module.ts
│   ├── notifications.controller.ts  # REST API endpoints
│   ├── notifications.service.ts     # Business logic & DB operations
│   └── dto/
│       └── create-notification.dto.ts
└── worker/                          # Background worker module
    ├── worker.module.ts
    └── worker.service.ts            # Message consumer & processor
```

## 🎓 Learning Tasks Progress

- [x] Task 1: Project Initialization & Core Setup (1 hr)
  - [x] Initialize NestJS project
  - [x] Set up PostgreSQL with Prisma
  - [x] Define Notification Entity
  - [x] Create REST endpoint
- [x] Task 2: RabbitMQ Learning & R&D (4 hrs)
  - [x] Understanding message queues and async processing
  - [x] RabbitMQ concepts: exchanges, queues, routing
  - [x] Connection management and channel handling
- [x] Task 3: RabbitMQ Integration: Consumer Layer (1.5 hrs)
  - [x] Created Worker module to consume messages
  - [x] Implemented message processing logic
  - [x] Handle success/failure states with DB updates
- [x] Task 4: Resilience & Reliability Setup (1.5 hrs)
  - [x] Dead Letter Exchange (DLX) for failed messages
  - [x] Automatic retry mechanism with configurable attempts
  - [x] Message acknowledgment and error handling

## 🔗 Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [RabbitMQ Tutorials](https://www.rabbitmq.com/getstarted.html)

## 📄 License

This project is for learning purposes.

---

Built with ❤️ using NestJS
