import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateEnv } from '../src/config/env.validation.js';

const env = {
  DATABASE_URL: 'valor-secreto',
  FIREBASE_PROJECT_ID: 'test',
  FIREBASE_CLIENT_EMAIL: 'test@example.com',
  FIREBASE_PRIVATE_KEY: 'test',
};

test('PORT es 3000 si se omite', () => {
  assert.equal(validateEnv(env).PORT, 3000);
});

test('falla si falta una variable, sin mostrar valores', () => {
  assert.throws(
    () => validateEnv({ ...env, FIREBASE_PRIVATE_KEY: undefined }),
    (error: Error) =>
      error.message.includes('FIREBASE_PRIVATE_KEY') &&
      !error.message.includes('valor-secreto'),
  );
});

test('falla si PORT no es un puerto válido', () => {
  assert.throws(() => validateEnv({ ...env, PORT: '70000' }), /PORT/);
});
