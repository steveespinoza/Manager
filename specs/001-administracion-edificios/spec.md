# Especificación 001: Administración de edificios

**Estado:** aprobada el 2026-12-29. HU-7 y HU-8 se agregaron y aprobaron el mismo día

Este documento define **qué** debe hacer el sistema. El **cómo** (tecnologías, tablas, API) está en [ARQUITECTURA.md](../../ARQUITECTURA.md).

## 1. Objetivo

Que un administrador registre edificios, sus departamentos y los propietarios, y que cada propietario consulte sus departamentos y las instrucciones de pago de cada edificio.

## 2. Roles

| Rol | Puede |
|---|---|
| **Admin** (uno solo) | Registrar y ver edificios, departamentos y propietarios; asignar una nueva contraseña a un propietario |
| **Propietario** | Ver únicamente sus departamentos |

## 3. Historias de usuario y criterios de aceptación

### HU-1: Iniciar sesión
Como usuario, quiero ingresar con mi correo y contraseña para acceder a mi panel.

- **CA-1.1** Dado un correo y contraseña correctos, cuando ingreso, entonces veo el panel de mi rol.
- **CA-1.2** Dado un correo o contraseña incorrectos, cuando ingreso, entonces veo un mensaje que no indica cuál de los dos falló.
- **CA-1.3** Dado que no he iniciado sesión, cuando abro una página interna, entonces se me pide ingresar.
- **CA-1.4** Dado que inicié sesión, cuando pulso "Salir", entonces mi sesión se cierra.
- **CA-1.5** Dado que pasaron 8 horas desde que ingresé, cuando uso el sistema o tengo una página abierta, entonces se me pide ingresar de nuevo y dejan de verse los datos.

### HU-2: Registrar un edificio
Como admin, quiero registrar un edificio para luego agregar sus departamentos.

- **CA-2.1** Dado el formulario completo y válido, cuando guardo, entonces el edificio aparece en la lista.
- **CA-2.2** Dado un campo vacío o un correo no válido, cuando guardo, entonces no se registra y se me pide corregir los datos.
- **CA-2.3** Dado un número de departamentos menor que 1 o mayor que 30, cuando guardo, entonces no se registra.
- **CA-2.4** Dado el formulario válido, cuando pulso guardar, entonces veo un resumen de los datos y solo se registra si confirmo. Si vuelvo atrás, conservo lo escrito.

### HU-3: Ver edificios
Como admin, quiero ver mis edificios y el detalle de cada uno.

- **CA-3.1** Cuando abro la lista, entonces veo cada edificio con sus departamentos creados y el total previsto.
- **CA-3.2** Cuando abro un edificio, entonces puedo ver sus datos desde su Panel de Control y sus departamentos, con su propietario, en Unidades.

### HU-4: Registrar un departamento
Como admin, quiero registrar un departamento con su propietario para que este pueda ingresar.

- **CA-4.1** Dado un correo nuevo, cuando guardo con todos los datos, entonces se crean el departamento y la cuenta del propietario.
- **CA-4.2** Dado el correo de un propietario ya registrado, cuando guardo, entonces el departamento se asigna a esa cuenta, sin duplicarla ni cambiar sus datos.
- **CA-4.3** Dado un número de unidad que ya existe en ese edificio, cuando guardo, entonces se rechaza. En otro edificio sí se permite.
- **CA-4.4** Dado un edificio con todos sus departamentos creados, cuando intento agregar otro, entonces se rechaza.
- **CA-4.5** Dado el correo del admin, cuando lo uso como propietario, entonces se rechaza.
- **CA-4.6** Dada una contraseña de menos de 8 caracteres para un propietario nuevo, cuando guardo, entonces se rechaza.
- **CA-4.7** Dado el formulario válido, cuando pulso guardar, entonces veo un resumen (sin mostrar la contraseña) y solo se registra si confirmo. Si el propietario ya existe, el resumen muestra su nombre.

### HU-5: Ver mis departamentos
Como propietario, quiero ver mis departamentos y cómo pagar.

- **CA-5.1** Dado que tengo departamentos en varios edificios, cuando ingreso, entonces los veo agrupados por edificio.
- **CA-5.2** En cada edificio veo su dirección, las instrucciones de pago y el correo de contacto.
- **CA-5.3** Cuando intento acceder a datos de otros propietarios o a funciones del admin, entonces se me niega.

### HU-6: Asignar una nueva contraseña
Como admin, quiero asignar una nueva contraseña a un propietario que olvidó la suya para que recupere el acceso.

- **CA-6.1** Dada una contraseña de 8 caracteres o más, cuando confirmo el cambio, entonces el propietario ingresa con la nueva y la anterior deja de funcionar.
- **CA-6.2** Dada una contraseña de menos de 8 caracteres, cuando guardo, entonces se rechaza y la anterior sigue vigente.
- **CA-6.3** Dado que soy propietario, cuando intento cambiar una contraseña, entonces se me niega.

### HU-7: Trabajar dentro de un edificio
Como admin, quiero una barra lateral y un panel por edificio para ver solo lo relacionado con el que elegí.

- **CA-7.1** Dado que ingresé como admin, cuando veo la lista de edificios, entonces la barra lateral muestra solo "Edificios".
- **CA-7.2** Cuando elijo un edificio, entonces entro a su Panel de Control, que muestra el botón "Información" y la opción "Unidades". Cuando pulso "Información", entonces veo en una ventana los datos del edificio y sus instrucciones de pago.
- **CA-7.3** Dado que estoy dentro de un edificio, entonces la barra lateral muestra también su nombre, "Panel de Control" y "Unidades", y todo lo que veo es de ese edificio.

### HU-8: Consultar las unidades de un edificio
Como admin, quiero encontrar una unidad y ver toda su información para atender a su propietario.

- **CA-8.1** Cuando abro Unidades, entonces veo cada unidad con el nombre de su propietario y un botón "Info". Desde ahí también agrego departamentos (HU-4).
- **CA-8.2** Cuando pulso "Info", entonces paso a la página de esa unidad, donde veo el edificio, la unidad y el nombre, correo y celular del propietario, y puedo asignarle una nueva contraseña (HU-6).
- **CA-8.3** Dado el buscador, cuando escribo 2 caracteres o más, entonces solo veo las unidades cuyo número o nombre de propietario los contiene, sin distinguir mayúsculas ni tildes. Con menos de 2 las veo todas.
- **CA-8.4** Dada una búsqueda sin coincidencias, entonces veo un mensaje que lo indica.

## 4. Datos

Todos los campos son obligatorios.

| Entidad | Campos |
|---|---|
| **Edificio** | nombre, dirección, n.° de departamentos (1 a 30), banco, n.° de cuenta, CCI, titular o razón social, correo de contacto |
| **Departamento** | número o nombre de la unidad, edificio, propietario |
| **Propietario** | nombre completo, correo (único, es su usuario), contraseña (mínimo 8 caracteres), celular |

## 5. Requisitos no funcionales

- **RNF-1** Las contraseñas se guardan con hash, nunca en texto legible.
- **RNF-2** Los permisos se validan en el servidor, no solo en la pantalla.
- **RNF-3** La interfaz está en español.

## 6. Fuera de alcance

- Pagos en línea, cuotas, recibos y deudas. Los datos de pago son solo informativos.
- Envío de correos.
- Registro público, recuperación de contraseña por el propio usuario y acceso con Google.
- Editar y eliminar registros (por ahora). La única excepción es la contraseña del propietario (HU-6).

## 7. Decisiones

Aprobadas el 2026-12-29.

| # | Decisión | Se aplica en |
|---|---|---|
| **D-1** | El admin puede asignar una nueva contraseña a un propietario | HU-6 |
| **D-2** | Se muestra un resumen para confirmar antes de registrar | CA-2.4, CA-4.7 |
| **D-3** | La contraseña tiene mínimo 8 caracteres | CA-4.6, CA-6.2 |
| **D-4** | La sesión dura 8 horas | CA-1.5 |
