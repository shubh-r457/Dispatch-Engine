import { Module } from '@nestjs/common';
import { WorkerService } from './worker.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  providers: [WorkerService],
})
export class WorkerModule {}
