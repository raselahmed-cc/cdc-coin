import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket, OnGatewayConnection } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  namespace: '/events',
  cors: { origin: process.env.WEB_APP_URL ?? 'http://localhost:3000', credentials: true },
})
export class AppGateway implements OnGatewayConnection {
  constructor(private readonly jwtService: JwtService) {}

  @WebSocketServer()
  server!: Server;

  async handleConnection(client: Socket): Promise<void> {
    const token = client.handshake.auth?.token ?? client.handshake.headers?.authorization?.toString()?.replace('Bearer ', '');
    if (!token) {
      client.disconnect();
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync(token);
      client.data.user = payload;
      if (payload?.sub) {
        await client.join(userRoom(payload.sub));
      }
    } catch {
      client.disconnect();
    }
  }

  @SubscribeMessage('ping')
  handlePing(@MessageBody() data: unknown, @ConnectedSocket() client: Socket): void {
    client.emit('pong', { data, receivedAt: new Date().toISOString() });
  }

  /** Pushes a real-time event to every socket a user currently has open.
   * A no-op if the user has no connected sockets - the notification still
   * lands via the REST/GraphQL-visible Notification row either way. */
  notifyUser(userId: string, event: string, payload: unknown): void {
    this.server.to(userRoom(userId)).emit(event, payload);
  }
}

function userRoom(userId: string): string {
  return `user:${userId}`;
}
