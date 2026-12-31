---
name: backend-architecture
description: apps/api - NestJS + PostgreSQL, autenticación con Firebase ID Token e idempotencia por UUID v4. Usar al crear o editar endpoints, entidades o sync.
---

- Un módulo por dominio: controller → service → repository.
- Guard global verifica el Firebase ID Token con Admin SDK; el `firebase_id` sale del token, nunca del body o query.
- Toda consulta filtra por `firebase_id`; un upsert no puede tomar un registro de otro usuario.
- DTOs validados en el borde; SQL parametrizado; cambios de esquema por migración.
- Escrituras idempotentes: PK = `UUID v4` del cliente, upsert transaccional. Conflictos y endpoints de sync: PRD §6.
