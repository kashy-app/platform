---
name: modular-architecture
description: Organización por features, separación repositorio/UI y uso de packages/shared. Usar al decidir dónde va código nuevo.
---

- Agrupa por feature (`features/<nombre>/`), no por tipo de archivo global.
- Flujo de dependencias: UI → hooks → repositorio. La UI no toca SQL ni HTTP.
- Una feature no importa internos de otra; solo su punto de entrada.
- A `packages/shared` va solo lo que usan mobile y api (enums, `CATEGORY_LABELS`, tipos/interfaces de contrato, sin decoradores ni dependencias de NestJS/React Native). Las clases DTO decoradas viven en `apps/api`.
- No crees abstracciones para un solo uso.
