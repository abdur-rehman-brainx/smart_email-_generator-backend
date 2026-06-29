import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HistoryController } from './history.controller';
import { HistoryService } from './history.service';
import {
  EmailHistory,
  EmailHistorySchema,
} from './schemas/email-history.schema';
import {
  EmailThread,
  EmailThreadSchema,
} from './schemas/email-thread.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: EmailHistory.name, schema: EmailHistorySchema },
      { name: EmailThread.name, schema: EmailThreadSchema },
    ]),
  ],
  controllers: [HistoryController],
  providers: [HistoryService],
  exports: [HistoryService],
})
export class HistoryModule {}
