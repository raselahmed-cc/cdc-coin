import { Query, Resolver } from '@nestjs/graphql';
import { NotificationsService } from './notifications.service';

@Resolver()
export class NotificationsResolver {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Query(() => String, { name: 'notificationsHealth' })
  notificationsHealth(): string {
    return this.notificationsService.getStatus();
  }
}
