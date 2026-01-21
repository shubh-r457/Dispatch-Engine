import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqp-connection-manager';
import { ChannelWrapper } from 'amqp-connection-manager';
import { ConfirmChannel, ConsumeMessage } from 'amqplib';

export interface NotificationMessage {
  notificationId: string;
  recipient: string;
  channel: string;
  payload: any;
  attempts?: number;
}

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: amqp.AmqpConnectionManager;
  private channelWrapper: ChannelWrapper;

  private readonly rabbitmqUrl: string;
  private readonly queue: string;
  private readonly exchange: string;
  private readonly dlx: string;
  private readonly dlq: string;

  constructor(private readonly configService: ConfigService) {
    this.rabbitmqUrl = this.configService.get<string>('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672');
    this.queue = this.configService.get<string>('RABBITMQ_QUEUE', 'notifications_queue');
    this.exchange = this.configService.get<string>('RABBITMQ_EXCHANGE', 'notifications_exchange');
    this.dlx = this.configService.get<string>('RABBITMQ_DLX', 'notifications_dlx');
    this.dlq = this.configService.get<string>('RABBITMQ_DLQ', 'notifications_dead_letter_queue');
  }

  async onModuleInit() {
    // Connect to RabbitMQ in background without blocking app startup
    this.connect()
      .then(() => {
        this.logger.log('✅ RabbitMQ connected successfully');
      })
      .catch(() => {
        this.logger.warn('⚠️ RabbitMQ not available. Queue functionality disabled.');
        this.logger.warn('💡 Install RabbitMQ to enable async processing.');
        this.logger.warn('📖 See RABBITMQ_SETUP.md for installation instructions.');
      });
  }

  async onModuleDestroy() {
    await this.disconnect();
  }

  private async connect() {
    // Create connection manager
    this.connection = amqp.connect([this.rabbitmqUrl], {
      heartbeatIntervalInSeconds: 30,
      reconnectTimeInSeconds: 30, // Retry every 30 seconds instead of 5
    });

    let connectionAttempted = false;

    this.connection.on('connect', () => {
      this.logger.log('🐰 Connected to RabbitMQ');
      connectionAttempted = true;
    });

    this.connection.on('disconnect', (params) => {
      if (connectionAttempted) {
        this.logger.warn('⚠️ Disconnected from RabbitMQ', params?.err?.message);
      }
    });

    this.connection.on('connectFailed', (params) => {
      if (!connectionAttempted) {
        // Only log once on first failure
        this.logger.debug('RabbitMQ connection failed (will retry in background)');
        connectionAttempted = true;
      }
    });

    // Create channel wrapper
    this.channelWrapper = this.connection.createChannel({
      json: true,
      setup: async (channel: ConfirmChannel) => {
        await this.setupQueuesAndExchanges(channel);
      },
    });

    // Wait for connection with timeout
    await Promise.race([
      this.channelWrapper.waitForConnect(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 5000)
      ),
    ]);
  }

  private async setupQueuesAndExchanges(channel: ConfirmChannel) {
    this.logger.log('🔧 Setting up queues and exchanges...');

    // 1. Create Dead Letter Exchange (DLX)
    await channel.assertExchange(this.dlx, 'direct', { durable: true });
    this.logger.log(`✅ DLX created: ${this.dlx}`);

    // 2. Create Dead Letter Queue (DLQ)
    await channel.assertQueue(this.dlq, { durable: true });
    await channel.bindQueue(this.dlq, this.dlx, 'failed');
    this.logger.log(`✅ DLQ created and bound: ${this.dlq}`);

    // 3. Create main exchange
    await channel.assertExchange(this.exchange, 'direct', { durable: true });
    this.logger.log(`✅ Exchange created: ${this.exchange}`);

    // 4. Create main queue with DLX configuration
    await channel.assertQueue(this.queue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': this.dlx,
        'x-dead-letter-routing-key': 'failed',
      },
    });
    this.logger.log(`✅ Main queue created: ${this.queue}`);

    // 5. Bind main queue to exchange
    await channel.bindQueue(this.queue, this.exchange, 'notification');
    this.logger.log(`✅ Queue bound to exchange`);
  }

  async publishNotification(message: NotificationMessage): Promise<boolean> {
    if (!this.channelWrapper) {
      this.logger.warn(`⚠️ RabbitMQ not connected. Notification ${message.notificationId} saved to DB only.`);
      return false;
    }

    try {
      await this.channelWrapper.sendToQueue(
        this.queue,
        message,
        {
          persistent: true,
          contentType: 'application/json',
        },
      );

      this.logger.log(`📤 Message published to queue: ${message.notificationId}`);
      return true;
    } catch (error) {
      this.logger.error('❌ Failed to publish message:', error);
      return false;
    }
  }

  async consume(
    onMessage: (message: NotificationMessage, rawMessage: ConsumeMessage) => Promise<void>,
  ) {
    if (!this.channelWrapper) {
      this.logger.warn('⚠️ RabbitMQ not connected. Worker will not consume messages.');
      return;
    }

    // Wait a bit to ensure queues are set up
    await new Promise(resolve => setTimeout(resolve, 2000));

    await this.channelWrapper.addSetup(async (channel: ConfirmChannel) => {
      await channel.consume(
        this.queue,
        async (msg: ConsumeMessage | null) => {
          if (!msg) {
            return;
          }

          try {
            const content: NotificationMessage = JSON.parse(msg.content.toString());
            this.logger.log(`📥 Received message: ${content.notificationId}`);

            await onMessage(content, msg);

            // Acknowledge the message
            channel.ack(msg);
            this.logger.log(`✅ Message acknowledged: ${content.notificationId}`);
          } catch (error) {
            this.logger.error('❌ Error processing message:', error);

            // Check retry attempts
            const retryCount = this.getRetryCount(msg);
            const maxRetries = this.configService.get<number>('MAX_RETRY_ATTEMPTS', 3);

            if (retryCount < maxRetries) {
              // Reject and requeue for retry
              this.logger.warn(`🔄 Retrying message (attempt ${retryCount + 1}/${maxRetries})`);
              channel.nack(msg, false, true);
            } else {
              // Max retries reached, send to DLQ
              this.logger.error(`💀 Max retries reached. Sending to DLQ`);
              channel.nack(msg, false, false);
            }
          }
        },
        { noAck: false },
      );

      this.logger.log(`👂 Listening for messages on queue: ${this.queue}`);
    });
  }

  private getRetryCount(msg: ConsumeMessage): number {
    const xDeathHeader = msg.properties.headers?.['x-death'];
    if (!xDeathHeader || xDeathHeader.length === 0) {
      return 0;
    }
    return xDeathHeader[0].count || 0;
  }

  async disconnect() {
    try {
      await this.channelWrapper?.close();
      await this.connection?.close();
      this.logger.log('👋 RabbitMQ disconnected');
    } catch (error) {
      this.logger.error('Error disconnecting from RabbitMQ:', error);
    }
  }

  // Get channel for advanced operations
  getChannel(): ChannelWrapper {
    return this.channelWrapper;
  }
}
