import { Module } from '@nestjs/common';
import { LiveStreamsController } from './live-streams.controller';
import { LiveGateway } from './live.gateway';
@Module({ controllers: [LiveStreamsController], providers: [LiveGateway] })
export class LiveStreamsModule {}
