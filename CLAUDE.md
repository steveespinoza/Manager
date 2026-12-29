# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Sistema de administración de edificios: un admin registra edificios, departamentos y propietarios; cada propietario ve solo sus departamentos. Responde y documenta en español; los nombres en el código van en inglés.

## Documentos que mandan (SDD)

El código se deriva de documentos aprobados, en este orden de prioridad:

1. `specs/001-administracion-edificios/spec.md`: qué hace el sistema, con criterios de aceptación (CA-x.y).
2. `ARQUITECTURA.md`: cómo se construye, con decisiones técnicas (DT-x), rutas de la API y trazabilidad.
3. `specs/001-administracion-edificios/tasks.md`: tareas (T01 a T12), su orden y su estado.

Si un pedido no está en la especificación o la contradice, propón primero el cambio en `spec.md`.

Skills del proyecto: `buenas-practicas` al tocar código, `diseno-visual` al cambiar la interfaz, `escribir-tests` al probar y `escribir-pr` para ramas, commits y PR.

## Comandos

En Bash, desde la raíz del proyecto:

```bash
# Instalar
(cd backend && python -m venv .venv && .venv/Scripts/python -m pip install -r requirements-dev.txt)
(cd frontend && npm install)

# Backend en http://127.0.0.1:8000 (necesita backend/.env, ver .env.example)
(cd backend && .venv/Scripts/python -m alembic upgrade head)
(cd backend && .venv/Scripts/python -m uvicorn app.main:app --reload)

# Frontend en http://localhost:5173
(cd frontend && npm run dev)

# Pruebas: todas, o una por nombre
(cd backend && .venv/Scripts/python -m pytest -q)
(cd backend && .venv/Scripts/python -m pytest -q -k unit_rules)

# Tipos y compilación del frontend
(cd frontend && npm run build)

# Nueva migración tras cambiar models.py (revisar el archivo generado)
(cd backend && .venv/Scripts/python -m alembic revision --autogenerate -m "descripcion")
```

No hay linter configurado ni pruebas automáticas del frontend.

## Arquitectura

- **Un solo origen en desarrollo:** Vite redirige `/api` a FastAPI, así que la cookie de sesión funciona sin CORS. `API_URL` cambia el destino.
- **Sesión:** JWT en una cookie `HttpOnly`. `current_user` (`security.py`) lee al usuario en cada petición y compara el `ver` del token con `User.session_version`. Aumentar ese campo cierra todas las sesiones del usuario.
- **Permisos:** se declaran por ruta con `require_admin` y `require_owner`. En el frontend, `App.tsx` elige las pantallas según el rol, pero eso no protege nada.
- **Alta de departamento** (`create_unit` en `main.py`): también crea la cuenta del propietario o reutiliza la existente según el correo. Bloquea la fila del edificio para respetar el máximo de unidades.
- **Arranque:** el backend crea al admin desde `ADMIN_EMAIL` y `ADMIN_PASSWORD` solo si no existe; cambiar esas variables después no cambia su contraseña. Las tablas las crea Alembic, así que sin migrar el arranque falla.
- **Tipos duplicados a mano:** `frontend/src/api.ts` debe coincidir con `backend/app/schemas.py`.

## Cuidados

- Las pruebas borran todas las tablas. Usan SQLite por defecto; `TEST_DATABASE_URL` nunca debe apuntar a la base de `backend/.env`.
- SQLite no bloquea filas ni compara el índice `uq_unit_number` en `alembic check`: eso solo se comprueba en PostgreSQL.
- El repositorio es público.
- `CONTEXTO.MD` (requisitos originales) existe solo en local y está en `.gitignore`; no lo agregues a Git.
- Todo cambio entra a `main` por PR desde su propia rama, sin prefijo `claude`. La fusión la hace el usuario.
