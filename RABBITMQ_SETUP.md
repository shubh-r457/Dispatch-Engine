# RabbitMQ Setup & Testing Guide

## 🐰 Prerequisites

Before running the application, ensure RabbitMQ is installed and running.

## Windows Installation

### Step 1: Install Erlang

RabbitMQ requires Erlang to run.

1. Download Erlang from: https://www.erlang.org/downloads
2. Install OTP 26.x for Windows
3. Set environment variable:
   - Variable: `ERLANG_HOME`
   - Value: `C:\Program Files\erl-26.x` (your installation path)

### Step 2: Install RabbitMQ

1. Download from: https://www.rabbitmq.com/download.html
2. Run the installer (default path: `C:\Program Files\RabbitMQ Server\`)

### Step 3: Enable Management Plugin

Open PowerShell as Administrator:

```powershell
cd "C:\Program Files\RabbitMQ Server\rabbitmq_server-3.13.x\sbin"
.\rabbitmq-plugins.exe enable rabbitmq_management
```

### Step 4: Start RabbitMQ Service

```powershell
# Start the service
net start RabbitMQ

# Or use Windows Services (services.msc)
# Look for "RabbitMQ" and start it
```

### Step 5: Verify Installation

1. Check service status:
```powershell
Get-Service -Name RabbitMQ
```

2. Access Management UI:
   - URL: http://localhost:15672
   - Username: `guest`
   - Password: `guest`

## 🔧 Application Configuration

### 1. Create .env File

Create a `.env` file in the project root (see `ENV_SETUP.md` for details):

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/dispatch_engine?schema=public"
RABBITMQ_URL="amqp://guest:guest@localhost:5672"
RABBITMQ_QUEUE="notifications_queue"
RABBITMQ_EXCHANGE="notifications_exchange"
RABBITMQ_DLX="notifications_dlx"
RABBITMQ_DLQ="notifications_dead_letter_queue"
PORT=3000
MAX_RETRY_ATTEMPTS=3
RETRY_DELAY_MS=5000
```

### 2. Start the Application

```bash
npm run start:dev
```

You should see:
```
✅ Database connected successfully
✅ RabbitMQ connected successfully
🔧 Setting up queues and exchanges...
✅ DLX created: notifications_dlx
✅ DLQ created and bound: notifications_dead_letter_queue
✅ Exchange created: notifications_exchange
✅ Main queue created: notifications_queue
✅ Queue bound to exchange
👂 Listening for messages on queue: notifications_queue
🚀 Application is running on: http://localhost:3000
```

## 📊 Monitoring with RabbitMQ Management UI

### Access the UI

Navigate to http://localhost:15672 and login with `guest`/`guest`.

### What to Monitor

1. **Queues Tab**:
   - `notifications_queue` - Main processing queue
   - `notifications_dead_letter_queue` - Failed messages

2. **Exchanges Tab**:
   - `notifications_exchange` - Main exchange
   - `notifications_dlx` - Dead Letter Exchange

3. **Message Rates**:
   - Publishing rate
   - Delivery rate
   - Acknowledgment rate

## 🧪 Testing the Complete Flow

### 1. Dispatch a Notification

```powershell
curl -Method POST -Uri http://localhost:3000/notifications/dispatch `
  -ContentType "application/json" `
  -Body '{"recipient":"test@example.com","channel":"EMAIL","payload":{"subject":"Test","message":"Hello"}}'
```

### 2. Check Application Logs

You should see:
```
[NotificationsController] Received dispatch request
[NotificationsService] Creating notification for recipient: test@example.com
[NotificationsService] Notification created with ID: xxx-xxx-xxx
[RabbitMQService] 📤 Message published to queue: xxx-xxx-xxx
[RabbitMQService] 📥 Received message: xxx-xxx-xxx
[WorkerService] 🔄 Processing notification xxx-xxx-xxx (EMAIL to test@example.com)
[WorkerService] 📧 Sending EMAIL to test@example.com
[WorkerService] ✅ Notification xxx-xxx-xxx sent successfully
[RabbitMQService] ✅ Message acknowledged: xxx-xxx-xxx
```

### 3. Check Database

```bash
npm run prisma:studio
```

Open Prisma Studio and check the `notifications` table:
- Status should be `SENT`
- `attempts` should be 1
- `updatedAt` shows processing time

### 4. Check RabbitMQ UI

1. Go to **Queues** tab
2. Click on `notifications_queue`
3. Check:
   - Total messages processed
   - Message rates
   - No unacknowledged messages

## 🔄 Testing Retry Mechanism

### Simulate Failures

The worker has a 10% random failure rate built-in for testing. To see retries:

1. Send multiple notifications (10-20)
2. Watch the logs for retry messages:
   ```
   ❌ Failed to process notification xxx: Simulated EMAIL service error
   🔄 Notification xxx will be retried (attempt 1/3)
   ```

3. Check RabbitMQ:
   - Messages may temporarily show as unacked
   - Requeued messages will be redelivered

### Check Dead Letter Queue

After 3 failed attempts:

1. Notification status becomes `FAILED`
2. Message moves to `notifications_dead_letter_queue`
3. Check DLQ in RabbitMQ UI:
   - Go to Queues → `notifications_dead_letter_queue`
   - Click "Get messages" to inspect failed messages

## 🐛 Troubleshooting

### RabbitMQ Connection Failed

**Error**: `❌ Failed to connect to RabbitMQ`

**Solutions**:
1. Check if RabbitMQ service is running:
   ```powershell
   Get-Service -Name RabbitMQ
   ```
2. Verify URL in `.env`: `RABBITMQ_URL="amqp://guest:guest@localhost:5672"`
3. Check firewall settings (port 5672)

### Worker Not Consuming Messages

**Symptoms**: Messages queue up but aren't processed

**Solutions**:
1. Check application logs for worker initialization
2. Verify worker module is imported in `app.module.ts`
3. Restart the application

### Messages Stuck in Queue

**Symptoms**: Messages remain unacknowledged

**Solutions**:
1. Check for errors in worker processing
2. Look for unhandled exceptions
3. Restart the application to reprocess

### Dead Letter Queue Growing

**Symptoms**: Many messages in DLQ

**Solutions**:
1. Check error logs for common failure patterns
2. Review external service integrations
3. Adjust retry configuration if needed

## 📈 Performance Tips

1. **Prefetch Count**: Adjust consumer prefetch for better throughput
2. **Connection Pooling**: Use connection manager (already implemented)
3. **Message Persistence**: Messages are persistent by default
4. **Queue Durability**: Queues survive broker restarts

## 🔗 Useful Commands

```powershell
# Check RabbitMQ status
Get-Service -Name RabbitMQ

# Start RabbitMQ
net start RabbitMQ

# Stop RabbitMQ
net stop RabbitMQ

# View RabbitMQ logs
# Location: C:\Users\<USER>\AppData\Roaming\RabbitMQ\log

# Restart application
# Ctrl+C in terminal, then:
npm run start:dev
```

## 📚 Additional Resources

- [RabbitMQ Documentation](https://www.rabbitmq.com/documentation.html)
- [RabbitMQ Management UI Guide](https://www.rabbitmq.com/management.html)
- [NestJS Microservices](https://docs.nestjs.com/microservices/basics)
- [AMQP Concepts](https://www.rabbitmq.com/tutorials/amqp-concepts.html)
