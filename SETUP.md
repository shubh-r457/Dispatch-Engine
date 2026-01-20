# Local Setup Guide (Windows)

## Installing PostgreSQL on Windows

### Option 1: Using Installer (Recommended)

1. **Download PostgreSQL**
   - Visit: https://www.postgresql.org/download/windows/
   - Download the latest PostgreSQL installer (16.x recommended)

2. **Install PostgreSQL**
   - Run the installer
   - Set password: `postgres` (or your preferred password)
   - Port: `5432` (default)
   - Remember the installation directory

3. **Verify Installation**
   ```powershell
   # Open PowerShell and check
   psql --version
   ```

4. **Create Database**
   ```powershell
   # Connect to PostgreSQL
   psql -U postgres
   
   # In psql prompt, create database
   CREATE DATABASE dispatch_engine;
   
   # Exit
   \q
   ```

### Option 2: Using Chocolatey

```powershell
# Install Chocolatey package manager first if not installed
# Then run:
choco install postgresql

# Start PostgreSQL service
net start postgresql-x64-16
```

## Installing RabbitMQ on Windows

### Prerequisites: Install Erlang

1. **Download Erlang**
   - Visit: https://www.erlang.org/downloads
   - Download OTP 26.x for Windows
   - Install and note the installation path

2. **Set Environment Variable**
   - Add `ERLANG_HOME` to system environment variables
   - Value: `C:\Program Files\erl-26.x` (your Erlang installation path)

### Install RabbitMQ

1. **Download RabbitMQ**
   - Visit: https://www.rabbitmq.com/download.html
   - Download the Windows installer

2. **Install RabbitMQ**
   - Run the installer
   - Default installation directory: `C:\Program Files\RabbitMQ Server\`

3. **Enable Management Plugin**
   ```powershell
   # Navigate to RabbitMQ sbin directory
   cd "C:\Program Files\RabbitMQ Server\rabbitmq_server-3.13.x\sbin"
   
   # Enable management plugin
   .\rabbitmq-plugins.exe enable rabbitmq_management
   ```

4. **Start RabbitMQ**
   ```powershell
   # Start as a service (runs automatically)
   net start RabbitMQ
   
   # Or use RabbitMQ service from Windows Services
   ```

5. **Access Management UI**
   - URL: http://localhost:15672
   - Default credentials: `guest` / `guest`

## Verify Services

### PostgreSQL
```powershell
# Check if PostgreSQL is running
Get-Service -Name postgresql*

# Connect to database
psql -U postgres -d dispatch_engine
```

### RabbitMQ
```powershell
# Check if RabbitMQ is running
Get-Service -Name RabbitMQ

# Check management UI
# Open browser: http://localhost:15672
```

## Update Environment Variables

Update your `.env` file based on your local setup:

```env
# If you used different credentials
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/dispatch_engine?schema=public"

# RabbitMQ (default guest:guest only works on localhost)
RABBITMQ_URL="amqp://guest:guest@localhost:5672"
```

## Troubleshooting

### PostgreSQL won't start
- Check Windows Services (`services.msc`)
- Look for `postgresql-x64-16` service
- Start it manually if stopped

### RabbitMQ won't start
- Ensure Erlang is properly installed
- Check ERLANG_HOME environment variable
- Restart computer after installation
- Check logs at: `C:\Users\YOUR_USER\AppData\Roaming\RabbitMQ\log`

### Can't connect to PostgreSQL
- Verify service is running: `Get-Service postgresql*`
- Check port 5432 is not blocked
- Verify credentials in `.env` file

### Can't access RabbitMQ Management UI
- Ensure management plugin is enabled
- Check if service is running: `Get-Service RabbitMQ`
- Try: http://localhost:15672

## Next Steps

Once both services are running:

1. Generate Prisma Client: `npm run prisma:generate`
2. Run database migrations: `npm run prisma:migrate`
3. Start the application: `npm run start:dev`
