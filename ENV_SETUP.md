# Environment Variables Setup

Create a `.env` file in the root directory with the following variables:

```env
# Database Configuration
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/dispatch_engine?schema=public"

# RabbitMQ Configuration
RABBITMQ_URL="amqp://guest:guest@localhost:5672"
RABBITMQ_QUEUE="notifications_queue"
RABBITMQ_EXCHANGE="notifications_exchange"
RABBITMQ_DLX="notifications_dlx"
RABBITMQ_DLQ="notifications_dead_letter_queue"

# Application Configuration
PORT=3000
NODE_ENV=development

# Retry Configuration
MAX_RETRY_ATTEMPTS=3
RETRY_DELAY_MS=5000
```

## Configuration Explanation

- **DATABASE_URL**: PostgreSQL connection string
- **RABBITMQ_URL**: RabbitMQ AMQP connection string
- **RABBITMQ_QUEUE**: Main queue for processing notifications
- **RABBITMQ_EXCHANGE**: Exchange for routing messages
- **RABBITMQ_DLX**: Dead Letter Exchange for failed messages
- **RABBITMQ_DLQ**: Dead Letter Queue for storing failed messages
- **MAX_RETRY_ATTEMPTS**: Maximum number of retry attempts (default: 3)
- **RETRY_DELAY_MS**: Delay between retries in milliseconds (default: 5000)

## Setup Instructions

1. Copy the content above into a new `.env` file
2. Adjust values if your PostgreSQL or RabbitMQ use different credentials
3. Ensure RabbitMQ is running on port 5672
4. Restart the application after creating the file
