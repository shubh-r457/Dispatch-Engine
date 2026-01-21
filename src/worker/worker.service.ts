import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationStatus } from '@prisma/client';
import { RabbitMQService, NotificationMessage } from '../rabbitmq/rabbitmq.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ConsumeMessage } from 'amqplib';

@Injectable()
export class WorkerService implements OnModuleInit {
  private readonly logger = new Logger(WorkerService.name);
  private readonly maxRetries: number;
  private readonly retryDelay: number;

  constructor(
    private readonly rabbitMQService: RabbitMQService,
    private readonly notificationsService: NotificationsService,
    private readonly configService: ConfigService,
  ) {
    this.maxRetries = this.configService.get<number>('MAX_RETRY_ATTEMPTS', 3);
    this.retryDelay = this.configService.get<number>('RETRY_DELAY_MS', 5000);
  }

  async onModuleInit() {
    this.logger.log('🚀 Worker service starting...');
    try {
      await this.startConsuming();
    } catch (error) {
      this.logger.warn('⚠️ Worker could not start consuming (RabbitMQ not available)');
    }
  }

  private async startConsuming() {
    await this.rabbitMQService.consume(
      async (message: NotificationMessage, rawMessage: ConsumeMessage) => {
        await this.processNotification(message, rawMessage);
      },
    );
    this.logger.log('✅ Worker is now consuming messages');
  }

  private async processNotification(
    message: NotificationMessage,
    rawMessage: ConsumeMessage,
  ): Promise<void> {
    const { notificationId, recipient, channel, payload } = message;

    this.logger.log(`🔄 Processing notification ${notificationId} (${channel} to ${recipient})`);

    try {
      // Update status to PROCESSING
      await this.notificationsService.updateStatus(
        notificationId,
        NotificationStatus.PROCESSING,
      );

      // Simulate external API call based on channel
      await this.sendNotification(channel, recipient, payload);

      // Update status to SENT on success
      await this.notificationsService.updateStatus(
        notificationId,
        NotificationStatus.SENT,
      );

      this.logger.log(`✅ Notification ${notificationId} sent successfully`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`❌ Failed to process notification ${notificationId}:`, errorMessage);

      // Get retry count from message headers
      const retryCount = this.getRetryCount(rawMessage);

      if (retryCount >= this.maxRetries - 1) {
        // This is the last attempt, mark as FAILED
        await this.notificationsService.updateStatus(
          notificationId,
          NotificationStatus.FAILED,
          errorMessage,
        );
        this.logger.error(`💀 Notification ${notificationId} marked as FAILED after ${this.maxRetries} attempts`);
      } else {
        // Will be retried, keep as PROCESSING or PENDING
        this.logger.warn(`🔄 Notification ${notificationId} will be retried (attempt ${retryCount + 1}/${this.maxRetries})`);
      }

      // Re-throw to trigger RabbitMQ retry mechanism
      throw error;
    }
  }

  /**
   * Simulates sending notification via external service
   * In production, this would call actual EMAIL/SMS/PUSH APIs
   */
  private async sendNotification(
    channel: string,
    recipient: string,
    payload: any,
  ): Promise<void> {
    // Simulate network delay
    await this.delay(1000);

    // Simulate random failures for testing (10% failure rate)
    if (Math.random() < 0.1) {
      throw new Error(`Simulated ${channel} service error`);
    }

    switch (channel) {
      case 'EMAIL':
        await this.sendEmail(recipient, payload);
        break;
      case 'SMS':
        await this.sendSMS(recipient, payload);
        break;
      case 'PUSH':
        await this.sendPush(recipient, payload);
        break;
      default:
        throw new Error(`Unknown channel: ${channel}`);
    }
  }

  private async sendEmail(recipient: string, payload: any): Promise<void> {
    this.logger.log(`📧 Sending EMAIL to ${recipient}`);
    this.logger.debug(`Subject: ${payload.subject}`);
    this.logger.debug(`Message: ${payload.message}`);
    // TODO: Integrate with actual email service (SendGrid, AWS SES, etc.)
  }

  private async sendSMS(recipient: string, payload: any): Promise<void> {
    this.logger.log(`📱 Sending SMS to ${recipient}`);
    this.logger.debug(`Message: ${payload.message}`);
    // TODO: Integrate with actual SMS service (Twilio, AWS SNS, etc.)
  }

  private async sendPush(recipient: string, payload: any): Promise<void> {
    this.logger.log(`🔔 Sending PUSH notification to ${recipient}`);
    this.logger.debug(`Title: ${payload.title}`);
    this.logger.debug(`Body: ${payload.body}`);
    // TODO: Integrate with actual push service (FCM, APNS, etc.)
  }

  private getRetryCount(msg: ConsumeMessage): number {
    const xDeathHeader = msg.properties.headers?.['x-death'];
    if (!xDeathHeader || xDeathHeader.length === 0) {
      return 0;
    }
    return xDeathHeader[0].count || 0;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
