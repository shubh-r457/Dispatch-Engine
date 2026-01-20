import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Notification, NotificationStatus } from '@prisma/client';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createNotification(dto: CreateNotificationDto): Promise<Notification> {
    this.logger.log(`Creating notification for recipient: ${dto.recipient}`);
    
    const notification = await this.prisma.notification.create({
      data: {
        recipient: dto.recipient,
        channel: dto.channel,
        payload: dto.payload,
        status: NotificationStatus.PENDING,
      },
    });

    this.logger.log(`Notification created with ID: ${notification.id}`);
    return notification;
  }

  async findAll(): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<Notification | null> {
    return this.prisma.notification.findUnique({
      where: { id },
    });
  }

  async updateStatus(
    id: string,
    status: NotificationStatus,
    errorMessage?: string,
  ): Promise<Notification> {
    return this.prisma.notification.update({
      where: { id },
      data: {
        status,
        errorMessage,
        attempts: { increment: 1 },
      },
    });
  }
}
