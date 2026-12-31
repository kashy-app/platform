import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CURRENCY } from '@kashy/shared';
import { NestFactory } from '@nestjs/core';

test('GET /health responde 200 sin autenticación', async () => {
  Object.assign(process.env, {
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    FIREBASE_PROJECT_ID: 'test',
    FIREBASE_CLIENT_EMAIL: 'test@example.com',
    FIREBASE_PRIVATE_KEY: 'test',
  });
  // Import dinámico: AppModule lee el entorno al cargarse.
  const { AppModule } = await import('../src/app.module.js');
  const app = await NestFactory.create(AppModule, { logger: false });

  try {
    await app.listen(0);
    const response = await fetch(`${await app.getUrl()}/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    await app.close();
  }
});

test('@kashy/shared se resuelve en ejecución', () => {
  assert.equal(CURRENCY.USD, 'USD');
});
