import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import { toBoolean } from '../common/helpers/toBoolean';

config();

const configService = new ConfigService();

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: configService.getOrThrow('POSTGRES_HOST'),
  port: configService.getOrThrow('POSTGRES_PORT'),
  database: configService.getOrThrow('POSTGRES_DATABASE'),
  username: configService.getOrThrow('POSTGRES_USERNAME'),
  password: configService.getOrThrow('POSTGRES_PASSWORD'),
  synchronize: toBoolean(configService.getOrThrow('POSTGRES_SYNCHRONIZE')),
  migrationsRun: toBoolean(configService.getOrThrow('POSTGRES_MIGRATIONS_RUN')),
  entities: [__dirname + '/../**/*.entity.{js,ts}'],
  migrations: [path.join(__dirname, '../db/migrations/*.{js,ts}')],
  migrationsTableName: 'migrations',
};

const dataSource = new DataSource(dataSourceOptions);
export default dataSource;
