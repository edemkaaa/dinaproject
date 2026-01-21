import { Module } from '@nestjs/common';
import { StatisticsController } from './statistics.controller';
import { SheetsModule } from '../sheets/sheets.module';

@Module({
  imports: [SheetsModule],
  controllers: [StatisticsController],
})
export class StatisticsModule {}
