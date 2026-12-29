---
name: buenas-practicas
description: Flujo SDD y convenciones de código de este proyecto (FastAPI, SQLAlchemy, Alembic, React con TypeScript). Úsala siempre que vayas a escribir, cambiar, refactorizar o revisar código de backend/ o frontend/, implementar una tarea T01, T02, etc., agregar una ruta, una pantalla, un campo o una migración, aunque no se mencionen las buenas prácticas. No hace falta para preguntas que no cambian código.
---

# Buenas prácticas del proyecto

## Antes de escribir código

El proyecto usa SDD: el código se deriva de documentos aprobados. Así, cada cambio tiene un motivo y una forma de comprobarse.

1. Lee la tarea en `specs/<nnn>-<nombre>/tasks.md` y los criterios (CA-x.y) que cita en `spec.md`.
2. Lee en `ARQUITECTURA.md` las decisiones técnicas (DT-x) relacionadas.
3. Comprueba que `spec.md`, el plan y `tasks.md` estén aprobados y que las dependencias de la tarea estén hechas. Si no, dilo antes de programar.
4. Mira lo que ya existe en el código: puede que parte de la tarea ya esté escrita.

Si el pedido no aparece en la especificación o la contradice, no lo resuelvas por tu cuenta en el código. Propón el cambio en `spec.md`, espera la aprobación y después programa.

## Mientras programas

- Haz una sola tarea a la vez y solo lo que pide. Las mejoras que encuentres de paso se anotan, no se mezclan.
- Prefiere la solución más simple que cumpla los criterios. No agregues capas, opciones ni dependencias para necesidades futuras.
- Sigue el estilo del archivo que editas: nombres de código en inglés; textos para el usuario, comentarios y documentos en español.
- Comenta el porqué, no lo que ya dice el código.

### Backend

| Archivo de `backend/app/` | Contiene |
|---|---|
| `main.py` | Rutas y reglas de negocio |
| `schemas.py` | Entrada y salida de la API (Pydantic) |
| `models.py` | Tablas (SQLAlchemy) |
| `security.py` | Hash, token, sesión y roles |
| `config.py` | Variables de entorno |

- **Permisos:** toda ruta nueva usa `require_admin` o `require_owner`, salvo que la especificación la haga pública. Ocultar un botón no protege los datos.
- **Datos del propietario:** filtra siempre por el usuario de la sesión, nunca por un id que envíe el navegador.
- **Respuestas:** declara `response_model`. Evita que se filtren campos como `password_hash`.
- **Validación:** el formato se valida en `schemas.py`. Las reglas que dependen de otros datos van en la ruta y, si es posible, también como restricción en la base, porque dos peticiones simultáneas pueden saltarse la primera.
- **Errores:** 401 sin sesión, 403 sin permiso, 404 no existe, 409 choca con datos existentes, 422 datos no válidos. El mensaje va en español y le sirve al usuario.
- **Consultas:** usa SQLAlchemy, sin armar SQL con texto del usuario. Carga las relaciones con `selectinload` cuando recorras una lista.

### Migraciones

Todo cambio en `models.py` lleva una migración nueva en `backend/migrations/versions/`. No edites una migración que ya se aplicó en Neon: esa base no volverá a ejecutarla.

Al agregar una columna obligatoria a una tabla con datos, define un valor para las filas existentes; si no, la migración falla.

### Frontend

- Llama a la API solo con `api()` de `src/api.ts`, y para cargar datos usa `useLoad`. Así los errores se tratan igual en todas partes.
- Mantén los tipos de `src/api.ts` iguales a los de `schemas.py`. Evita `any`.
- Usa `Field` para los campos, con su etiqueta visible.
- Contempla los estados de carga, error, lista vacía y guardado en curso.

### Seguridad

- Los secretos van solo en `backend/.env`. No los muestres en el chat ni los pongas en código, registros, pruebas o PR. Si agregas una variable, ponla sin valor en `.env.example`.
- No escribas contraseñas, tokens ni la cadena de conexión en los registros o en los mensajes de error.

## Al terminar

1. Prueba el cambio según la skill `escribir-tests`.
2. Revisa los cambios completos y quita lo que no pide la tarea.
3. Actualiza `ARQUITECTURA.md` si cambió una ruta, una tabla o una decisión.
4. Marca la tarea `[x]` solo si se cumple su "Listo cuando". Si quedó algo sin comprobar, dilo y déjala sin marcar.
