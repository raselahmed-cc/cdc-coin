import { Module } from '@nestjs/common';
import { SharedModule } from './shared.module';
import { AppGateway } from './websocket.gateway';

@Module({
  imports: [SharedModule],
  providers: [AppGateway],
  exports: [AppGateway],
})
export class WebSocketModule {}
