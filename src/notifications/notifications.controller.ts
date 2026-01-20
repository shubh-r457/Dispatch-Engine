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

@Controller('notifications')
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('dispatch')
  @HttpCode(HttpStatus.ACCEPTED)
  async dispatch(@Body(ValidationPipe) createNotificationDto: CreateNotificationDto) {
    this.logger.log('Received dispatch request');
    
    const notification = await this.notificationsService.createNotification(
      createNotificationDto,
    );

    // TODO: Publish to RabbitMQ in next phase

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
