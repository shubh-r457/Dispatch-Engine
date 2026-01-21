# 🚀 Quick Start Guide

## ⚡ Get Started in 5 Minutes

### Step 1: Install RabbitMQ (Required)

**Windows - Using Chocolatey (Easiest):**
```powershell
# Install Chocolatey if not already installed
# Visit: https://chocolatey.org/install

# Install RabbitMQ (includes Erlang)
choco install rabbitmq -y

# Start RabbitMQ
net start RabbitMQ
```

**Windows - Manual Installation:**
See `RABBITMQ_SETUP.md` for detailed instructions.

**Verify Installation:**
```powershell
# Check service
Get-Service -Name RabbitMQ

# Open management UI
Start-Process "http://localhost:15672"
# Login: guest / guest
```

---

### Step 2: Configure Environment

Create `.env` file in project root:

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

---

### Step 3: Start Application

```bash
npm run start:dev
```

**Expected Output:**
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
✅ Worker is now consuming messages
🚀 Application is running on: http://localhost:3000
```

---

### Step 4: Send Your First Notification

**PowerShell:**
```powershell
curl -Method POST -Uri http://localhost:3000/notifications/dispatch `
  -ContentType "application/json" `
  -Body '{"recipient":"test@example.com","channel":"EMAIL","payload":{"subject":"Hello!","message":"Your first notification!"}}'
```

**Expected Response:**
```json
{
  "message": "Notification dispatch request accepted",
  "notificationId": "xxx-xxx-xxx",
  "status": "PENDING"
}
```

---

### Step 5: Watch It Process! 👀

**In Terminal (Application Logs):**
```
[NotificationsController] Received dispatch request
[NotificationsService] Creating notification for recipient: test@example.com
[RabbitMQService] 📤 Message published to queue: xxx-xxx-xxx
[RabbitMQService] 📥 Received message: xxx-xxx-xxx
[WorkerService] 🔄 Processing notification xxx-xxx-xxx
[WorkerService] 📧 Sending EMAIL to test@example.com
[WorkerService] ✅ Notification sent successfully
```

**In RabbitMQ UI (http://localhost:15672):**
- Go to "Queues" tab
- See message flow in real-time
- Monitor success/failure rates

**In Database (Prisma Studio):**
```bash
npm run prisma:studio
```
- Open http://localhost:5555
- Check `notifications` table
- Status should be `SENT`

---

## 🎯 What Just Happened?

```
You → API → Database (PENDING) → RabbitMQ Queue
                                        ↓
                                    Worker Consumes
                                        ↓
                                  Process Message
                                        ↓
                            Update Status (PROCESSING)
                                        ↓
                              Send via Channel (EMAIL)
                                        ↓
                            Update Status (SENT/FAILED)
                                        ↓
                                  Acknowledge ✅
```

---

## 🧪 Test Different Scenarios

### 1. Send EMAIL Notification
```powershell
curl -Method POST -Uri http://localhost:3000/notifications/dispatch `
  -ContentType "application/json" `
  -Body '{"recipient":"user@example.com","channel":"EMAIL","payload":{"subject":"Test Email","message":"Hello from Dispatch Engine!"}}'
```

### 2. Send SMS Notification
```powershell
curl -Method POST -Uri http://localhost:3000/notifications/dispatch `
  -ContentType "application/json" `
  -Body '{"recipient":"+1234567890","channel":"SMS","payload":{"message":"Your code is: 123456"}}'
```

### 3. Send PUSH Notification
```powershell
curl -Method POST -Uri http://localhost:3000/notifications/dispatch `
  -ContentType "application/json" `
  -Body '{"recipient":"device-token-xyz","channel":"PUSH","payload":{"title":"New Message","body":"You have 1 unread message"}}'
```

### 4. Get All Notifications
```powershell
curl http://localhost:3000/notifications | ConvertFrom-Json | ConvertTo-Json -Depth 10
```

### 5. Get Specific Notification
```powershell
curl http://localhost:3000/notifications/{notification-id}
```

---

## 🔍 Monitoring & Debugging

### RabbitMQ Management UI
**URL:** http://localhost:15672  
**Login:** guest / guest

**Key Tabs:**
- **Queues**: See message counts and rates
- **Exchanges**: View routing configuration
- **Connections**: Active connections
- **Channels**: Channel statistics

### Prisma Studio (Database GUI)
**Command:** `npm run prisma:studio`  
**URL:** http://localhost:5555

**What to Check:**
- Notification status (PENDING → PROCESSING → SENT)
- Attempt counts
- Error messages (if failed)
- Timestamps

### Application Logs
Watch terminal for real-time logs:
- 📤 Message published
- 📥 Message received
- 🔄 Processing started
- ✅ Success or ❌ Failure
- 🔄 Retry attempts

---

## 🐛 Troubleshooting

### ❌ "Failed to connect to RabbitMQ"

**Check:**
1. Is RabbitMQ running?
   ```powershell
   Get-Service -Name RabbitMQ
   ```
2. Is it accessible?
   ```powershell
   Test-NetConnection localhost -Port 5672
   ```
3. Is `.env` configured correctly?

**Fix:**
```powershell
# Start RabbitMQ
net start RabbitMQ

# Restart application
# Press Ctrl+C, then:
npm run start:dev
```

### ❌ "Database connection failed"

**Check:**
1. Is PostgreSQL running?
   ```powershell
   Get-Service -Name postgresql*
   ```
2. Does database exist?
   ```powershell
   psql -U postgres -c "\l" | Select-String "dispatch_engine"
   ```

**Fix:**
```powershell
# Start PostgreSQL
net start postgresql-x64-16

# Create database if missing
psql -U postgres -c "CREATE DATABASE dispatch_engine;"

# Run migrations
npm run prisma:migrate
```

### ⚠️ Messages Not Processing

**Check:**
1. Is worker running? (Look for "Worker is now consuming messages" in logs)
2. Any errors in terminal?
3. Check RabbitMQ UI for unacked messages

**Fix:**
- Restart application
- Check for exceptions in logs
- Verify worker module is imported in app.module.ts

---

## 📚 Next Steps

### Option 1: Explore the Code
- Read `IMPLEMENTATION_SUMMARY.md` for architecture details
- Check `src/rabbitmq/rabbitmq.service.ts` for queue logic
- Review `src/worker/worker.service.ts` for processing flow

### Option 2: Test Failure Scenarios
- Send 10-20 notifications (10% will fail randomly)
- Watch retry mechanism in action
- Check Dead Letter Queue in RabbitMQ UI

### Option 3: Integrate Real Services
- Add SendGrid for real emails
- Add Twilio for real SMS
- Add FCM for real push notifications

### Option 4: Deploy to Production
- Set up Docker containers
- Configure production database
- Set up monitoring with Prometheus
- Add authentication and rate limiting

---

## 🎉 You're All Set!

Your **Dispatch Engine** is now fully functional with:
- ✅ REST API accepting notifications
- ✅ Asynchronous processing with RabbitMQ
- ✅ Automatic retries for failed messages
- ✅ Dead Letter Queue for permanent failures
- ✅ Database persistence and status tracking
- ✅ Production-ready architecture

**Happy Dispatching! 🚀**

---

## 📖 More Documentation

- `README.md` - Project overview
- `IMPLEMENTATION_SUMMARY.md` - What was built
- `RABBITMQ_SETUP.md` - Detailed RabbitMQ guide
- `ENV_SETUP.md` - Environment configuration
- `SETUP.md` - Original setup instructions

## 🔗 Links

- **Repository**: https://github.com/shubh-r457/Dispatch-Engine
- **RabbitMQ Docs**: https://www.rabbitmq.com/documentation.html
- **NestJS Docs**: https://docs.nestjs.com/
- **Prisma Docs**: https://www.prisma.io/docs
