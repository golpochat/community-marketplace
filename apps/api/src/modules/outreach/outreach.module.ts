import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../database/database.module';
import { EmailModule } from '../../email/email.module';
import { LibsModule } from '../../libs/libs.module';
import { PlatformModule } from '../platform/platform.module';
import { OutreachController } from './outreach.controller';
import { OutreachService } from './outreach.service';

@Module({
  imports: [DatabaseModule, EmailModule, LibsModule, PlatformModule],
  controllers: [OutreachController],
  providers: [OutreachService],
  exports: [OutreachService],
})
export class OutreachModule {}
