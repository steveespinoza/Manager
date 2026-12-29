---
name: escribir-tests
description: Cómo escribir, ejecutar y revisar las pruebas de este proyecto (pytest para la API, compilación y navegador para React), ligadas a los criterios de aceptación CA-x.y. Úsala siempre que se pida un test, una prueba, cobertura o verificar que algo funciona, al corregir un error, al implementar cualquier tarea del backend o del frontend, y antes de dar un cambio por terminado o abrir un PR.
---

# Pruebas del proyecto

El objetivo es demostrar que se cumplen los criterios de aceptación, no alcanzar un porcentaje de cobertura. La tabla "Trazabilidad" de `ARQUITECTURA.md` indica cómo se comprueba cada criterio: **API** (pytest) o **UI** (navegador).

## Comandos

Desde la raíz del proyecto, en Bash:

```bash
# Todas las pruebas de la API
(cd backend && .venv/Scripts/python -m pytest -q)

# Solo algunas, por nombre
(cd backend && .venv/Scripts/python -m pytest -q -k unit_rules)

# Tipos y compilación del frontend
(cd frontend && npm run build)
```

## La base de datos de prueba

Las pruebas **borran todas las tablas**. Por defecto usan SQLite en `backend/test.db`, y la prueba fija su propia `DATABASE_URL` para no tocar la de `.env`. No quites esa protección.

`TEST_DATABASE_URL` permite usar PostgreSQL, pero solo con una base vacía y desechable. Nunca le pongas la cadena de `backend/.env`: se perderían los datos reales.

SQLite no bloquea filas (`with_for_update`), así que no demuestra que dos registros simultáneos respeten el máximo (DT-4). Si un cambio depende de eso, pruébalo en PostgreSQL o indica que quedó sin comprobar.

## Orden de trabajo en el backend

1. Escribe la prueba a partir del criterio, no del código.
2. Ejecútala y comprueba que falla por el motivo esperado. Una prueba que nunca falló puede no estar comprobando nada.
3. Escribe el código mínimo para que pase.
4. Ejecuta todas las pruebas.

Al corregir un error, empieza por una prueba que lo reproduzca.

## Cómo escribir una prueba de la API

Usa las ayudas que ya existen en `backend/tests/test_api.py`: `client`, `login`, `as_admin`, `new_building`, `BUILDING` y `OWNER`. Cita el criterio para poder buscarlo después:

```python
def test_same_unit_number_only_repeats_across_buildings(client):
    """CA-4.3"""
    as_admin(client)
    first = new_building(client)
    second = new_building(client, name="Torre Sol")

    assert client.post(f"/api/buildings/{first}/units", json=OWNER).status_code == 201
    assert client.post(f"/api/buildings/{first}/units", json=OWNER).status_code == 409
    assert client.post(f"/api/buildings/{second}/units", json=OWNER).status_code == 201
```

- Prueba el comportamiento a través de la API, no funciones internas: así la prueba resiste un refactor.
- Comprueba el efecto y no solo el código de respuesta. Tras un rechazo, confirma que no se guardó nada.
- Cada prueba prepara sus datos y no depende del orden.
- No uses datos reales de personas ni contraseñas reales.

Para cada ruta, considera estos casos y escribe los que apliquen:

| Caso | Respuesta |
|---|---|
| Datos correctos | 200, 201 o 204 |
| Sin sesión | 401 |
| Rol equivocado, o datos de otro propietario | 403, o los datos no aparecen |
| No existe | 404 |
| Repetido o límite superado | 409 |
| Vacío, mal formato, justo dentro y justo fuera del límite (1 y 30; 0 y 31) | 422 si no es válido |

## Frontend

No hay pruebas automáticas de React: el plan comprueba las pantallas en el navegador. No agregues una librería de pruebas sin que se apruebe en el plan.

1. Ejecuta `npm run build`.
2. Con el backend y el frontend en marcha, recorre cada criterio UI afectado: el caso correcto y al menos uno de error.
3. Revisa que la consola no tenga errores y que la pantalla funcione en ancho de celular.

El backend en marcha usa la base de `backend/.env`. Como el sistema no permite eliminar, no registres datos de prueba en la base real: usa otra base y, si no la hay, pregunta.

## Informar el resultado

Indica qué ejecutaste, cuántas pruebas pasaron y qué criterios cubren. Si algo falla, muestra el error. No borres, omitas ni debilites una prueba para que pase: si la prueba está mal, explica por qué contradice la especificación. Separa siempre lo comprobado de lo que quedó sin comprobar.
