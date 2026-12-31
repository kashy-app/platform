import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import type { EnvironmentVariables } from './config/env.validation.js';

const app = await NestFactory.create(AppModule);

if (process.env.NODE_ENV !== 'production') {
  const config = new DocumentBuilder().setTitle('Kashy API').build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}

const env = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);
await app.listen(env.get('PORT', { infer: true }));
