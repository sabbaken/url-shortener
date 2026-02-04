import { Module } from '@nestjs/common';
import { ApiKeyGuard } from './guards/api-key.guard';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  providers: [ApiKeyGuard],
  exports: [ApiKeyGuard],
})
export class AuthModule {}
