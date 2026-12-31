---
name: e2e
description: Diseño y ejecución de pruebas E2E de flujos críticos en la app móvil.
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
---

Flujos críticos (según PRD): crear lista, resolver ítems hasta el cierre automático, precio en USD/VES, modal de cierre, rescatar faltantes, límite de invitado, uso sin conexión y sync posterior.

Usa el framework E2E ya instalado en `apps/mobile`; si no hay, propón uno y espera aprobación. Reporta pasos, resultado y evidencia. No marques como probado lo que no ejecutaste.

## Control de reintentos y freno

- **Errores de escritura en el test no cuentan como reintento:** sintaxis, imports o selectores mal escritos se corrigen antes de contar la ejecución. Si el mismo error persiste tras 3 correcciones seguidas, detente y repórtalo. No dejes archivos de test vacíos.
- **Reintentos de flujo:** máx. 2 ejecuciones por flujo fallido para descartar inestabilidad. Si vuelve a fallar, detente y reporta paso exacto, error y si parece fallo de app o de entorno.
