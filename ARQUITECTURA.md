# Arquitectura: Sistema de Administración de Edificios

**Estado:** plan técnico, aprobado el 2026-12-29

Define **cómo** se construye lo aprobado en la [especificación 001](specs/001-administracion-edificios/spec.md). Si ambos documentos se contradicen, manda la especificación.

## Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | React, TypeScript, Vite, React Router |
| Diseño | «Claymorphism» (skill `diseno-visual`), CSS propio y fuentes de Fontsource |
| Backend | FastAPI (Python), Pydantic |
| Acceso a datos | SQLAlchemy 2 con psycopg 3 |
| Migraciones | Alembic |
| Base de datos | PostgreSQL en Neon |
| Login | bcrypt y token JWT en una cookie |

## Diagrama

```mermaid
flowchart TD
    A[Admin] --> F
    P[Propietario] --> F

    subgraph F[Frontend: React + Vite]
        L[Login]
        PA[Panel admin: edificios y unidades]
        PP[Panel propietario: mis departamentos]
    end

    F <-->|HTTPS / JSON + cookie de sesión| B

    subgraph B[Backend: FastAPI]
        R[Rutas, roles y validación] --> M[SQLAlchemy]
    end

    B <-->|Conexión SSL| DB[(Neon: PostgreSQL)]
```

El navegador nunca se conecta directamente a la base de datos. En desarrollo, Vite redirige `/api` al backend (`http://127.0.0.1:8000`), por lo que no se necesita CORS.

## Modelo de datos

```mermaid
erDiagram
    users ||--o{ units : "es propietario de"
    buildings ||--o{ units : contiene
    buildings ||--o{ services : tiene
    services ||--o{ consumptions : genera

    users {
        int id PK
        string full_name
        string email UK
        string password_hash
        string phone
        string role "admin o propietario"
        int session_version "aumenta al cambiar la contraseña"
    }
    buildings {
        int id PK
        string name
        string address
        int num_units "1 a 30"
        string bank
        string account_number
        string cci
        string account_holder
        string contact_email
    }
    units {
        int id PK
        int building_id FK
        int owner_id FK
        string number "único por edificio"
    }
    services {
        int id PK
        int building_id FK
        string name "único por edificio"
    }
    consumptions {
        int id PK
        int service_id FK
        decimal amount "en soles"
        int year "2026 a 2029"
        int month "único por servicio y año"
        date issue_date
        date due_date
    }
```

## Reglas de negocio

- Hay un solo administrador, creado al arrancar el backend.
- Todos los campos son obligatorios.
- Cada edificio admite entre 1 y 30 departamentos, y no se pueden crear más de los indicados.
- El número de unidad no se repite dentro de un edificio (sin distinguir mayúsculas).
- El nombre de un servicio no se repite dentro de un edificio (sin distinguir mayúsculas).
- Un servicio tiene como máximo un consumo por mes. Su monto se divide entre el total de departamentos del edificio y se redondea a céntimos.
- Todo departamento tiene un propietario.
- Un propietario puede tener varios departamentos, en el mismo o en distintos edificios.
- Si el correo del propietario ya existe, se reutiliza esa cuenta y no se piden sus otros datos.
- Los datos de pago son solo informativos. El correo del edificio es el de contacto.
- Antes de registrar un edificio, un departamento, un servicio o un consumo se muestra un resumen para confirmar.
- El admin puede asignar una nueva contraseña a un propietario. Fuera de eso, por ahora no se puede editar ni eliminar.

## Fuera de alcance

Pagos, envío de correos, registro público, recuperación de contraseña por el propio usuario y acceso con Google.

## Seguridad

- Las contraseñas se guardan con hash (bcrypt) y tienen mínimo 8 caracteres.
- Un login fallido tarda lo mismo exista o no el correo, para no revelar qué cuentas hay.
- La sesión dura 8 horas, en una cookie `HttpOnly` con `SameSite=Lax`. El login y `/api/auth/me` informan cuánto le queda, y el frontend vuelve al login al vencer.
- La API revisa el rol en cada ruta protegida. El propietario solo recibe sus departamentos.
- Los secretos van en `backend/.env`, que está excluido en `.gitignore`.

## API

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/login` | Público |
| POST | `/api/auth/logout` | Público |
| GET | `/api/auth/me` | Con sesión |
| GET, POST | `/api/buildings` | Admin |
| GET | `/api/buildings/{id}` | Admin |
| GET | `/api/owners/lookup?email=` | Admin |
| POST | `/api/buildings/{id}/units` | Admin |
| GET, POST | `/api/buildings/{id}/services` | Admin |
| GET, POST | `/api/buildings/{id}/consumptions` | Admin |
| PUT | `/api/owners/{id}/password` | Admin |
| GET | `/api/my/buildings` | Propietario |

## Estructura

```text
Manager/
├── backend/
│   ├── app/          # main, models, schemas, security, database, config
│   ├── tests/
│   └── .env.example
└── frontend/
    └── src/          # App, api y páginas
```

## Configuración

Copiar `backend/.env.example` como `backend/.env` y completar:

| Variable | Contenido |
|---|---|
| `DATABASE_URL` | Cadena de conexión de Neon |
| `SECRET_KEY` | Clave aleatoria de 32 caracteres o más |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Cuenta del administrador |
| `COOKIE_SECURE` | `true` al publicar con HTTPS |

## Pantallas

| Pantalla | Ruta | Acceso |
|---|---|---|
| Login | Cualquiera, si no hay sesión | Público |
| Edificios: lista y registro | `/` | Admin |
| Panel de Control del edificio: opciones y datos en un modal | `/edificios/:id` | Admin |
| Unidades del edificio: lista, buscador y registro | `/edificios/:id/unidades` | Admin |
| Información de la unidad y nueva contraseña | `/edificios/:id/unidades/:unitId` | Admin |
| Servicios del edificio: lista y registro | `/edificios/:id/servicios` | Admin |
| Registrar consumo | `/edificios/:id/consumos` | Admin |
| Reporte de gastos: consumos por mes | `/edificios/:id/reporte` | Admin |
| Mis departamentos | `/` | Propietario |

Los formularios del admin (edificio, departamento, servicio y nueva contraseña) se abren en ventanas modales, salvo el de consumo, que es la página misma. El resumen de confirmación aparece encima del formulario, que conserva lo escrito.

## Decisiones técnicas

| # | Decisión | Motivo |
|---|---|---|
| **DT-1** | El resumen de confirmación se resuelve en el frontend; la API valida todo al recibir el registro | No hace falta guardar borradores en el servidor |
| **DT-2** | El token incluye `session_version`. Al asignar una nueva contraseña, el número aumenta y las sesiones abiertas de ese propietario se cierran | Quien conocía la contraseña anterior no debe seguir dentro |
| **DT-3** | Las tablas se crean y cambian con migraciones de Alembic, no al arrancar | `create_all` no modifica tablas existentes |
| **DT-4** | El máximo de departamentos se comprueba bloqueando la fila del edificio | Evita que dos registros simultáneos lo superen |
| **DT-5** | La unidad y el servicio únicos por edificio, y el correo único, se garantizan también en la base de datos | Protege los datos aunque falle una validación |
| **DT-6** | El buscador de unidades filtra en el navegador | Un edificio tiene como máximo 30 unidades y el detalle ya las trae todas |
| **DT-7** | Las fuentes se sirven desde el propio frontend, no desde Google | No se envía la IP de los usuarios a un tercero ni se depende de él |
| **DT-8** | Los montos se guardan como decimal exacto y la API calcula la parte de cada departamento al consultar | Evita errores de redondeo; el total de departamentos de un edificio no cambia |

## Trazabilidad

Cada criterio de aceptación tiene un lugar donde se resuelve y una forma de comprobarlo: **API** es una prueba automática con pytest y **UI** es una comprobación en el navegador.

| Criterios | Pantalla | API | Prueba |
|---|---|---|---|
| CA-1.1, CA-1.2 | Login | `POST /api/auth/login` | API, UI |
| CA-1.3 | Todas | `GET /api/auth/me` | API, UI |
| CA-1.4 | Todas | `POST /api/auth/logout` | API, UI |
| CA-1.5 | Todas | Vencimiento del token | API, UI |
| CA-2.1, CA-2.2, CA-2.3 | Edificios | `POST /api/buildings` | API, UI |
| CA-2.4 | Edificios | Solo frontend | UI |
| CA-3.1 | Edificios | `GET /api/buildings` | API, UI |
| CA-3.2 | Panel de Control, Unidades | `GET /api/buildings/{id}` | API, UI |
| CA-4.1, CA-4.2, CA-4.3, CA-4.4, CA-4.5, CA-4.6 | Unidades | `POST /api/buildings/{id}/units` | API |
| CA-4.7 | Unidades | `GET /api/owners/lookup` | UI |
| CA-5.1, CA-5.2 | Mis departamentos | `GET /api/my/buildings` | API, UI |
| CA-5.3 | Todas | Validación del rol y del propietario | API |
| CA-6.1, CA-6.2, CA-6.3 | Información de la unidad | `PUT /api/owners/{id}/password` | API, UI |
| CA-7.1, CA-7.2, CA-7.3 | Barra lateral, Panel de Control | `GET /api/buildings/{id}` | UI |
| CA-8.1, CA-8.2, CA-8.3, CA-8.4 | Unidades, Información de la unidad | `GET /api/buildings/{id}` | UI |
| CA-9.1, CA-9.2, CA-9.3, CA-9.4 | Servicios | `GET` y `POST /api/buildings/{id}/services` | API, UI |
| CA-9.5, CA-10.7 | Todas | Validación del rol | API |
| CA-10.1 a CA-10.6 | Registrar consumo | `POST /api/buildings/{id}/consumptions` | API, UI |
| CA-11.1, CA-11.2, CA-11.3 | Reporte de gastos | `GET /api/buildings/{id}/consumptions` | API, UI |

## Código existente

El código de `backend/` y `frontend/` es anterior a la especificación. Lo que le falta y los pasos para completarlo están en [tasks.md](specs/001-administracion-edificios/tasks.md).
