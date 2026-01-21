import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SheetsModule } from './modules/sheets/sheets.module';
import { DriveModule } from './modules/drive/drive.module';
import { AuthModule } from './modules/auth/auth.module';
import { StatisticsModule } from './modules/statistics/statistics.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    AuthModule,
    SheetsModule,
    DriveModule,
    StatisticsModule,
  ],
})
export class AppModule {}
