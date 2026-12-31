---
name: backend-architecture
description: apps/api - NestJS + TypeORM + PostgreSQL, Arquitectura Hexagonal, SOLID, Guards/Pipes, Mappers, Swagger, Firebase ID Token e idempotencia por UUID v4. Usar al crear o editar endpoints, entidades, migraciones o sync.
---

- **Arquitectura Hexagonal (Ports & Adapters) por módulo:**
  - `domain/`: entidades de dominio, tipos e **interfaces/puertos** (ej. `I<Dominio>Repository`). **Nunca definas interfaces ni tipos internos dentro de servicios, controladores o repositorios.**
  - `application/`: casos de uso / servicios (orquestan reglas de negocio usando puertos del dominio).
  - `infrastructure/`: adaptadores (repositorios TypeORM, cliente Firebase Admin, **mappers**).
  - `presentation/` (o `controllers/`): controladores HTTP y **clases DTO decoradas** (`class-validator` / `@nestjs/swagger`) de entrada/salida, que implementan los tipos puros de `@kashy/shared`.
- **Sin funciones sueltas ni validaciones en controladores:** toda lógica debe vivir dentro de métodos de servicios, repositorios o clases mapper (sin funciones helper sueltas fuera de clases). **Nunca escribas lógica ni funciones de validación dentro de los controladores**: toda validación debe delegarse a **Guards**, **Pipes**, DTOs (`class-validator`) u otra primitiva adecuada de NestJS (interceptors/filters).
- **SOLID:**
  - **SRP:** controladores solo enrutan/delegan, servicios contienen reglas de negocio, repositorios solo acceden a datos, mappers solo transforman y guards solo autorizan/validan acceso.
  - **OCP / DIP:** inyecta dependencias mediante puertos/interfaces del dominio con tokens (`@Inject`), sin acoplar servicios a TypeORM ni Firebase Admin directamente.
  - **ISP / LSP:** interfaces pequeñas y específicas por dominio; cero clases "dios" ni duplicación de lógica.
- **Mappers de respuesta y persistencia:** las entidades de `domain/` y las entidades de TypeORM (`infrastructure/`) son **clases distintas**; no mezcles decoradores de TypeORM en el dominio ni expongas entidades de TypeORM en respuestas HTTP. Usa mappers dedicados (`<dominio>.mapper.ts`) para convertir TypeORM ↔ Dominio y Dominio → DTO de respuesta.
- **Swagger documentado:** usa `@nestjs/swagger` en todos los controladores y DTOs (`@ApiTags`, `@ApiBearerAuth`, `@ApiOperation`, `@ApiResponse`, `@ApiProperty` / `@ApiPropertyOptional`) para mantener el contrato OpenAPI siempre al día.
- **Guards (Autenticación y autorización):** un único `FirebaseAuthGuard` global (`APP_GUARD`) verifica el `Firebase ID Token` con Admin SDK e inyecta el `firebase_id` en el request. **No crees ni dupliques guards de auth por módulo.** El `firebase_id` sale siempre del token, nunca del body, query o params. Usa `@Public()` únicamente en rutas abiertas (`GET /health`).
- **Pipes y Validaciones:** `ValidationPipe` global con `whitelist: true`, `forbidNonWhitelisted: true` y `transform: true`. Todos los DTOs se validan en el borde con `class-validator` + `class-transformer` (enums desde `@kashy/shared`). Usa `ParseUUIDPipe({ version: '4' })` en parámetros `id` de ruta y `@IsUUID('4')` en los IDs de los DTOs del body.
- **Persistencia:** toda consulta filtra por `firebase_id`; un upsert no puede tomar un registro de otro usuario. SQL parametrizado; cambios de esquema por migración; `synchronize: false` siempre.
- **Idempotencia y sync:** PK = `UUID v4` del cliente, upsert transaccional. Conflictos y endpoints de sync: PRD §6.
