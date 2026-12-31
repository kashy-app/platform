---
name: expo-router-rn
description: Convenciones de apps/mobile - Expo Router, TanStack Query, expo-sqlite y tokens de UI. Usar al crear o editar pantallas, hooks o persistencia móvil.
---

- Rutas en `app/` (rutas de pantallas en PRD §4). Los archivos de ruta solo componen; la lógica vive en la feature.
- TanStack Query envuelve las lecturas/escrituras de repositorios SQLite; invalida queries tras cada mutación. La UI nunca depende de la red.
- `expo-sqlite`: SQL parametrizado, solo dentro de repositorios. Cambios de esquema mediante migraciones versionadas (`PRAGMA user_version`).
- IDs con `randomUUID()` de `expo-crypto`; fechas ISO 8601.
- Colores, espaciado y tipografía desde tokens del tema; sin valores sueltos en componentes.
