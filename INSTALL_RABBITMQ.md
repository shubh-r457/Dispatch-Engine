# 🐰 Install RabbitMQ - Step by Step

## ⚡ Quick Install (Recommended)

### Step 1: Open PowerShell as Administrator

1. Press `Windows Key`
2. Type `PowerShell`
3. **Right-click** on "Windows PowerShell"
4. Select **"Run as Administrator"**
5. Click "Yes" when prompted

### Step 2: Install RabbitMQ

Copy and paste this command into the Administrator PowerShell:

```powershell
choco install rabbitmq -y
```

This will install:
- ✅ Erlang (RabbitMQ dependency)
- ✅ RabbitMQ Server
- ✅ RabbitMQ Management Plugin

**Installation time: ~3-5 minutes**

### Step 3: Verify Installation

```powershell
# Check if RabbitMQ service exists
Get-Service -Name RabbitMQ

# Start RabbitMQ (if not already started)
net start RabbitMQ
```

### Step 4: Access Management UI

Open your browser and go to:
```
http://localhost:15672
```

**Login credentials:**
- Username: `guest`
- Password: `guest`

---

## ✅ Expected Output

After successful installation, you should see:

```
Chocolatey installed 2/2 packages.
 See the log for details.

Installed:
 - erlang v27.x
 - rabbitmq v3.13.x
```

---

## 🔄 After Installation

### Your Application Will Auto-Connect

Once RabbitMQ is running, **your Dispatch Engine will automatically connect** (it retries every 30 seconds).

You'll see in your terminal:

```
✅ RabbitMQ connected successfully
🔧 Setting up queues and exchanges...
✅ DLX created: notifications_dlx
✅ DLQ created and bound: notifications_dead_letter_queue
✅ Exchange created: notifications_exchange
✅ Main queue created: notifications_queue
👂 Listening for messages on queue: notifications_queue
✅ Worker is now consuming messages
```

---

## 🧪 Test It!

Once connected, send a notification:

```powershell
curl -Method POST -Uri http://localhost:3000/notifications/dispatch `
  -ContentType "application/json" `
  -Body '{"recipient":"test@example.com","channel":"EMAIL","payload":{"subject":"Test","message":"Hello from RabbitMQ!"}}'
```

Watch your application logs to see:
```
📤 Message published to queue
📥 Received message
🔄 Processing notification
📧 Sending EMAIL
✅ Notification sent successfully
```

---

## 🐛 Troubleshooting

### Issue: "Access is denied"

**Solution:** You must run PowerShell as Administrator (see Step 1)

### Issue: RabbitMQ won't start

```powershell
# Check service status
Get-Service -Name RabbitMQ

# If stopped, start it
net start RabbitMQ

# If service doesn't exist, reinstall
choco uninstall rabbitmq -y
choco install rabbitmq -y
```

### Issue: Can't access Management UI (http://localhost:15672)

```powershell
# Enable management plugin manually
cd "C:\Program Files\RabbitMQ Server\rabbitmq_server-3.13.x\sbin"
.\rabbitmq-plugins.exe enable rabbitmq_management

# Restart RabbitMQ
net stop RabbitMQ
net start RabbitMQ
```

### Issue: Application still not connecting

1. Check `.env` file exists with:
   ```
   RABBITMQ_URL="amqp://guest:guest@localhost:5672"
   ```

2. Restart your application (Ctrl+C, then `npm run start:dev`)

---

## 📚 Alternative: Manual Installation

If Chocolatey doesn't work, see `RABBITMQ_SETUP.md` for manual installation instructions.

---

## 🎉 That's It!

Once RabbitMQ is installed and running:
1. ✅ Your app will auto-connect
2. ✅ Notifications will process asynchronously
3. ✅ You can monitor everything in the Management UI
4. ✅ All learning tasks are complete!

**Happy Dispatching! 🚀**
