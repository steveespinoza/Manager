# Tareas 001: Administración de edificios

**Estado:** aprobadas el 2026-12-29

Pasos para cumplir la [especificación](spec.md) según el [plan técnico](../../ARQUITECTURA.md).

## Punto de partida

Se leyó el código existente y se comparó con la especificación. Se decidió **conservarlo y completarlo**, porque la estructura coincide con el plan. Esta tabla describe la situación antes de empezar las tareas.

| Criterios | En el código | Qué falta |
|---|---|---|
| CA-1.1, CA-1.2, CA-1.3, CA-1.4 | Escrito | Comprobar |
| CA-1.5 | Parcial | Al vencer la sesión se muestra un error, pero no se vuelve al login |
| CA-2.1, CA-2.2, CA-2.3 | Escrito | Comprobar |
| CA-2.4 | Parcial | Solo pide confirmar con el nombre, sin resumen de los datos |
| CA-3.1 | Escrito | Comprobar |
| CA-3.2 | Parcial | El detalle no muestra los datos de pago ni el correo de contacto |
| CA-4.1, CA-4.2, CA-4.3, CA-4.4, CA-4.5, CA-4.6 | Escrito | Completar pruebas |
| CA-4.7 | Parcial | Solo pide confirmar con el número de unidad, sin resumen |
| CA-5.1, CA-5.2, CA-5.3 | Escrito | Comprobar |
| CA-6.1, CA-6.2, CA-6.3 | No existe | Todo |

## Reglas de trabajo

- Se hace una tarea a la vez, en orden, respetando las dependencias.
- En el backend, primero se escribe la prueba y después el código.
- Una tarea se marca como hecha solo cuando se cumple su "Listo cuando".
- Si aparece algo que la especificación no contempla, se actualiza primero la especificación.

## A. Base

- [x] **T01. Comprobar el punto de partida**
  - Ejecutar las pruebas del backend y compilar el frontend, sin cambiar nada.
  - Listo cuando: se conoce el resultado y cualquier fallo queda anotado aquí.
  - Resultado (2026-12-29): 4 pruebas pasan y el frontend compila. Sin fallos.
- [x] **T02. Pasar a migraciones con Alembic** (DT-3) · depende de T01
  - Crear la migración inicial con las tres tablas, sus restricciones únicas y `session_version`. Quitar `create_all` del arranque.
  - Listo cuando: una base vacía queda completa solo con las migraciones, y las pruebas pasan.
  - Resultado (2026-12-29): comprobado en SQLite. En PostgreSQL se comprueba en la T12.

## B. Backend

- [x] **T03. Cerrar sesiones al cambiar la contraseña** (DT-2) · depende de T02
  - Incluir `session_version` en el token y compararlo en cada petición.
  - Listo cuando: una prueba confirma que un token con una versión anterior recibe 401.
- [x] **T04. Asignar una nueva contraseña** (CA-6.1, CA-6.2, CA-6.3) · depende de T03
  - Crear `PUT /api/owners/{id}/password`, solo para el admin y solo sobre propietarios. Agregar el `id` del propietario al detalle del edificio.
  - Listo cuando: las pruebas confirman que la nueva contraseña funciona, la anterior no, una corta se rechaza y un propietario recibe 403.
- [x] **T05. Completar las pruebas de la API** · depende de T02
  - Sesión vencida (CA-1.5), lista y detalle de edificios (CA-3.1, CA-3.2), misma unidad en otro edificio (CA-4.3), contraseña corta (CA-4.6), propietario existente sin cambios en sus datos (CA-4.2) y datos de pago del propietario (CA-5.2).
  - Listo cuando: todo criterio marcado "API" en la trazabilidad del plan tiene al menos una prueba que pasa.

## C. Frontend

- [x] **T06. Volver al login cuando vence la sesión** (CA-1.3, CA-1.5) · depende de T01
  - Listo cuando: si la API responde 401 dentro de un panel, aparece el login, y un login fallido sigue mostrando su mensaje.
- [x] **T07. Resumen al registrar un edificio** (CA-2.4) · depende de T01
  - Reemplazar la confirmación del navegador por un resumen con todos los datos, reutilizable en T08.
  - Listo cuando: solo se registra al confirmar, y al volver se conserva lo escrito.
- [x] **T08. Resumen al registrar un departamento** (CA-4.7) · depende de T07
  - Buscar al propietario por su correo antes de mostrar el resumen. Si la búsqueda falla, avisar y no continuar.
  - Listo cuando: el resumen indica si el propietario es nuevo o existente, muestra su nombre y nunca la contraseña.
- [x] **T09. Mostrar todos los datos del edificio** (CA-3.2) · depende de T01
  - Listo cuando: el detalle muestra también banco, cuenta, CCI, titular y correo de contacto.
- [x] **T10. Pantalla para asignar una nueva contraseña** (CA-6.1, CA-6.2) · depende de T04
  - Agregar la acción junto a cada propietario en el detalle del edificio.
  - Listo cuando: el admin la cambia tras confirmar, y ve un mensaje de éxito o de error.

## D. Entrega

- [x] **T11. Preparar Neon** · la hace Steve, sin dependencias
  - Crear la cuenta y el proyecto en Neon, y completar `backend/.env` a partir de `backend/.env.example`.
  - Listo cuando: `backend/.env` tiene todos sus valores. No deben pegarse en el chat.
- [x] **T12. Comprobación final** · depende de T01 a T11
  - Aplicar las migraciones en Neon, y recorrer en el navegador todos los criterios marcados "UI".
  - Listo cuando: los 24 criterios están comprobados y cualquier fallo está corregido.
  - Resultado (2026-12-29), en una base de pruebas de Neon (PostgreSQL 18):
    - Pasan las 17 pruebas de la API, que cubren 22 criterios. CA-2.4 y CA-4.7 se comprobaron en el navegador.
    - Se recorrieron en el navegador los criterios marcados "UI", sin fallos.
    - DT-4: con 8 altas simultáneas y un solo cupo se registra una. Sin el bloqueo de la fila se registraban las 8.
    - La base real quedó migrada, solo con la cuenta del admin.
  - Observación: si vence la sesión de un propietario, su pantalla sigue visible hasta que la recarga, porque no vuelve a consultar la API. No recibe datos nuevos. Corregido después: la pantalla vuelve al login al vencer la sesión.

## E. Panel del edificio

- [x] **T13. Barra lateral y Panel de Control** (CA-7.1, CA-7.2, CA-7.3, CA-3.2) · depende de T12
  - Barra lateral del admin, con las opciones del edificio solo al entrar en uno. El Panel de Control muestra los datos del edificio y la opción Unidades.
  - Listo cuando: se comprueban sus criterios en el navegador, también en ancho de celular.
  - Resultado (2026-12-29): comprobado en el navegador con una base SQLite temporal, sin fallos.
- [x] **T14. Unidades con buscador e información** (CA-8.1, CA-8.2, CA-8.3, CA-8.4) · depende de T13
  - Mover a Unidades la lista y el registro de departamentos. Agregar el buscador (DT-6) y la página "Info", desde la que se asigna la nueva contraseña.
  - Listo cuando: se comprueban sus criterios en el navegador, y el registro y el cambio de contraseña siguen funcionando.
  - Resultado (2026-12-29): comprobado en el navegador con una base SQLite temporal, sin fallos.

## F. Diseño

- [x] **T15. Aplicar el diseño «Claymorphism»** (DT-7) · depende de T14
  - Llevar todas las pantallas a la especificación de la skill `diseno-visual`, sin cambiar lo que hacen.
  - Listo cuando: todas las pantallas usan los tokens, se leen bien y funcionan en ancho de celular y con teclado.
  - Resultado (2026-12-29): comprobado en el navegador con una base SQLite temporal, sin fallos.
- [x] **T16. Pantallas del admin en forma de panel** (CA-3.1, CA-7.1, CA-7.2, CA-7.3) · depende de T15
  - Barra lateral de alto completo con la cuenta, el edificio y "Salir"; título con la fecha y la acción principal; edificios y opciones en tarjetas con ícono. Solo con las funciones que ya existen.
  - Listo cuando: se comprueban sus criterios en el navegador, también en ancho de celular y con teclado.
  - Resultado (2026-12-29): comprobado en el navegador con una base SQLite temporal, sin fallos.
- [x] **T17. Menú del admin en celular** (CA-7.1, CA-7.3) · depende de T16
  - En ancho de celular la barra lateral se oculta. Un botón de hamburguesa la abre a pantalla completa, y se cierra con "X", con Escape o al elegir una opción.
  - Listo cuando: se comprueba en el navegador en ancho de celular y con teclado, y en escritorio la barra sigue siempre visible.
  - Resultado (2026-12-29): comprobado en el navegador con una base SQLite temporal, sin fallos.
- [x] **T18. Datos del edificio en un modal** (CA-3.2, CA-7.2) · depende de T16
  - En el Panel de Control, un botón "Información" a todo el ancho, encima de Unidades, abre un modal con los datos del edificio y las instrucciones de pago.
  - Listo cuando: se comprueba en el navegador en escritorio, en ancho de celular y con teclado.
  - Resultado (2026-12-29): comprobado en el navegador con una base SQLite temporal, sin fallos.

## G. Servicios

- [x] **T19. Crear servicios** (CA-9.1 a CA-9.5, CA-7.2, CA-7.3) · depende de T18
  - Tabla `services` con su migración, rutas para listar y crear, y pantalla Servicios en la barra lateral y el Panel de Control.
  - Listo cuando: pasan las pruebas de la API, se comprueban sus criterios en el navegador y la migración está aplicada en la base real.
  - Resultado (2026-12-29): 22 pruebas pasan en SQLite, criterios comprobados en el navegador con una base temporal y migración 0002 aplicada en Neon.
- [x] **T20. Registrar consumo** (CA-10.1 a CA-10.7, CA-7.2, CA-7.3, DT-8) · depende de T19
  - Tabla `consumptions` con su migración, rutas para listar y registrar, y pantalla Registrar consumo con el formulario y los consumos registrados.
  - Listo cuando: pasan las pruebas de la API, se comprueban sus criterios en el navegador y la migración está aplicada en la base real.
  - Resultado (2026-12-29): 27 pruebas pasan en SQLite, criterios comprobados en el navegador con una base temporal y migración 0003 aplicada en Neon.
- [x] **T21. Reporte de gastos** (CA-11.1 a CA-11.3, CA-10.2, CA-7.2, CA-7.3) · depende de T20
  - Pantalla con un desplegable por mes, que agrupa en el navegador los consumos que ya entrega la API. La lista sale de Registrar consumo.
  - Listo cuando: se comprueban sus criterios en el navegador, también en ancho de celular y con teclado.
  - Resultado (2026-12-29): criterios comprobados en el navegador con una base temporal, en escritorio, en 375 px y con teclado; las 27 pruebas de la API siguen pasando en SQLite.

Las pruebas automáticas borran sus tablas, así que nunca deben apuntar a la base de Neon del sistema.
