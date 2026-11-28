import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AuthGuard } from './auth.js';
import { Database } from './db.js';
import { MailService } from './mail.js';
import { ProjectsController, ProjectsService, PublicationsController } from './projects.js';
import { ResearchersController, ResearchersService } from './researchers.js';

@Controller('health')
class HealthController {
  @Get() get() { return { status: 'ok' }; }
}

@Module({
  controllers: [HealthController, ResearchersController, ProjectsController, PublicationsController],
  providers: [Database, AuthGuard, MailService, ResearchersService, ProjectsService],
})
class AppModule {}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  if (!process.env.SUPABASE_URL) throw new Error('SUPABASE_URL is required');
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  if (process.env.CORS_ORIGIN) app.enableCors({ origin: process.env.CORS_ORIGIN.split(',').map(value => value.trim()) });
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
  console.log(`ResearchBag API listening on ${port}`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
