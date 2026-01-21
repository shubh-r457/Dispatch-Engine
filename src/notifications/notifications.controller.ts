import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  ValidationPipe,
  Logger,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';

@Controller('notifications')
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly rabbitMQService: RabbitMQService,
  ) {}

  @Post('dispatch')
  @HttpCode(HttpStatus.ACCEPTED)
  async dispatch(@Body(ValidationPipe) createNotificationDto: CreateNotificationDto) {
    this.logger.log('Received dispatch request');
    
    // 1. Save notification to database
    const notification = await this.notificationsService.createNotification(
      createNotificationDto,
    );

    // 2. Publish to RabbitMQ for asynchronous processing
    try {
      await this.rabbitMQService.publishNotification({
        notificationId: notification.id,
        recipient: notification.recipient,
        channel: notification.channel,
        payload: notification.payload,
      });
      
      this.logger.log(`📤 Notification ${notification.id} queued for processing`);
    } catch (error) {
      this.logger.error('Failed to queue notification:', error);
      // Note: Notification is still saved in DB, can be retried later
    }

    return {
      message: 'Notification dispatch request accepted',
      notificationId: notification.id,
      status: notification.status,
    };
  }

  @Get()
  async findAll() {
    return this.notificationsService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.notificationsService.findOne(id);
  }
}
