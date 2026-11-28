import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createConnection } from 'mysql2/promise';
import { AppModule } from './app.module';

/** Creates the database if it does not exist yet, so no manual phpMyAdmin step is needed. */
async function ensureDatabase(logger: Logger) {
  const name = process.env.DB_NAME || 'skillpass_db';
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error('DB_NAME may only contain letters, numbers and underscores');
  }
  try {
    const connection = await createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.end();
  } catch (error: any) {
    logger.error(
      `Cannot connect to MySQL (${error.code ?? error.message}). ` +
        'Is MySQL started in XAMPP, and do DB_HOST / DB_PORT / DB_USER / DB_PASSWORD in .env match?'
    );
    process.exit(1);
  }
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  await ensureDatabase(logger);

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  const port = Number(process.env.PORT || 3000);
  await app.listen(port);
  logger.log(`SkillPass API running at http://localhost:${port}/api/v1`);
}

bootstrap();
