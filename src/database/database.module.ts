import { Logger, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const logger = new Logger('DatabaseModule');

        if (process.env.USE_MEMORY_DB === 'true') {
          const { MongoMemoryServer } = await import('mongodb-memory-server');
          const mongod = await MongoMemoryServer.create();
          const uri = mongod.getUri();
          logger.log(`Using in-memory MongoDB at ${uri}`);
          return { uri };
        }

        return {
          uri: configService.get<string>('database.uri'),
          serverSelectionTimeoutMS: 5000,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
