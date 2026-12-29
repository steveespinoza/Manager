---
name: escribir-pr
description: Prepara commits y pull requests claros y fáciles de revisar para este proyecto, con título, descripción, criterios cubiertos y pruebas realizadas. Úsala siempre que se pida crear, abrir, redactar, mejorar o actualizar un PR o pull request, escribir un mensaje de commit, nombrar una rama, o subir o entregar una tarea terminada, aunque no se diga "PR".
---

# Escribir un buen PR

Quien revisa debe entender qué cambia, por qué y cómo se comprobó sin tener que preguntar.

## Reglas fijas

Las puso el usuario y no tienen excepciones, ni siquiera para cambios pequeños o urgentes:

1. **Nunca abrir un PR hacia `main`.** Tampoco hacer commit ni push directo a `main`. Los PR van hacia `develop`. Pasar `develop` a `main` lo hace el usuario.
2. **Nunca usar ramas con el prefijo `claude`** (`claude/...`, `claude-...`). Si la herramienta creó una así, renómbrala antes de subirla: `git branch -m <tipo/tarea-descripcion>`.

Si no existe `develop`, no uses `main` en su lugar: pregunta si la creas.

## 1. Comprobar que se puede

```bash
git status
git remote -v
gh auth status
```

Si la carpeta no es un repositorio o no tiene remoto, no los crees por tu cuenta: explica qué falta y pregunta. Mientras tanto puedes entregar el texto del PR. Crear un repositorio en GitHub publica el código, así que confirma el nombre y que sea privado.

Haz commit, push o abre el PR solo si el usuario lo pidió. Pedir el texto de un PR no es pedir que se publique.

## 2. Revisar el cambio

Lee los cambios completos contra `develop` (`git diff develop...HEAD`), no solo el último commit. Comprueba que:

- Corresponda a una sola tarea de `tasks.md`. Si mezcla varias, propón dividirlo: los PR pequeños se revisan mejor.
- No incluya `.env`, contraseñas, cadenas de conexión, bases `.db` ni datos reales. Si un secreto ya entró en un commit, detente y avisa: hay que cambiarlo, porque borrarlo después no lo quita del historial.
- No queden mensajes de depuración ni cambios ajenos a la tarea.
- Los documentos y la migración acompañen al código, si aplican.

Después ejecuta las pruebas según la skill `escribir-tests`. En el PR solo se declara lo que se ejecutó de verdad sobre esta versión del código.

## 3. Rama y commits

No trabajes sobre `main` ni sobre `develop`: crea una rama desde `develop`.

- **Rama:** `tipo/tarea-descripcion`, por ejemplo `feat/t04-nueva-contrasena`.
- **Commit:** `tipo: qué hace`, en español, en presente y con menos de 72 caracteres. Si el motivo no es evidente, explícalo en el cuerpo.
- **Tipos:** `feat` función nueva, `fix` corrección, `refactor` sin cambio de comportamiento, `test`, `docs`, `chore`.

Agrega los archivos por su nombre en lugar de `git add .`, para no subir algo por accidente.

## 4. Título y descripción

El título sigue el formato del commit y termina con la tarea: `feat: permite asignar una nueva contraseña (T04)`.

Usa esta plantilla y elimina las secciones opcionales que no apliquen:

```markdown
## Qué cambia
[Una a tres frases sobre lo que ahora es distinto para el usuario o el sistema.]

## Por qué
[El problema o la necesidad. Tarea y criterios: T04 · CA-6.1, CA-6.2.]

## Cómo revisarlo
[Opcional. Por dónde empezar y qué decisión merece más atención.]

## Pruebas
- [x] [Lo que se ejecutó y su resultado]
- [ ] [Lo que falta comprobar y por qué]

## Capturas
[Opcional. Antes y después, si cambia una pantalla. Con datos ficticios.]

## Riesgos y despliegue
[Opcional. Migraciones, variables de entorno nuevas, sesiones que se cierran, cómo revertir.]
```

- Explica el comportamiento y el motivo. La lista de archivos ya se ve en los cambios.
- Sé concreto: "rechaza contraseñas de menos de 8 caracteres" dice más que "mejora la validación".
- No escondas lo que falta: una limitación declarada ahorra una ronda de revisión.

**Ejemplo**

```markdown
## Qué cambia
El admin puede asignar una nueva contraseña a un propietario desde la API. La anterior deja de funcionar y sus sesiones abiertas se cierran.

## Por qué
Un propietario que olvidaba su contraseña perdía el acceso. T04 · CA-6.1, CA-6.2, CA-6.3.

## Cómo revisarlo
Empieza por `reset_password` en `main.py`. Lo más delicado es que la ruta no permita cambiar la contraseña del admin.

## Pruebas
- [x] pytest: 9 pasaron, con 3 nuevas para CA-6.1 a CA-6.3
- [ ] Pantalla: se hará en la T10
```

Los números del ejemplo son ficticios: pon siempre los de tu propia ejecución.

## 5. Abrirlo

Escribe la descripción en un archivo temporal fuera del repositorio y úsalo, para que se conserven tildes y saltos de línea:

```bash
git branch --show-current   # ni main, ni develop, ni claude...
git push -u origin <rama>
gh pr create --base develop --title "<título>" --body-file <archivo>
```

Indica siempre `--base develop`: sin esa opción, `gh` usa la rama predeterminada del repositorio, que suele ser `main`. Comprueba el destino con `gh pr view --json baseRefName,headRefName`.

Si aún falta algo, ábrelo con `--draft`. Al terminar, entrega el enlace e indica lo que quedó pendiente. No lo fusiones: esa decisión es del usuario.

Si después se agregan cambios, actualiza también la descripción para que siga siendo cierta.
