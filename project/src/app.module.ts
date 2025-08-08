import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GitlabModule } from './gitlab/gitlab.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env', '.env.default'],
      isGlobal: true,
    }),
    GitlabModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
