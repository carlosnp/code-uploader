import { Module } from '@nestjs/common';
import { GitlabService } from './gitlab.service';
import { GitlabController } from './gitlab.controller';
import { HttpModule } from '@nestjs/axios';

@Module({
  providers: [GitlabService],
  controllers: [GitlabController],
  exports: [GitlabService],
  imports: [HttpModule],
})
export class GitlabModule {}
