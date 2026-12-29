---
name: diseno-visual
description: Especificación de diseño «Claymorphism» de este proyecto, con colores, tipografía, espaciado, bordes y volumen de arcilla, y cómo aplicarla en React y CSS. Úsala siempre que vayas a crear o cambiar una pantalla, un componente visual, un formulario, un modal, la barra lateral o styles.css, elegir un color, una fuente, una sombra o un tamaño, o cuando se pida mejorar, rediseñar, embellecer o revisar el aspecto de la interfaz, aunque no se mencione el diseño ni «Claymorphism». No hace falta para cambios del backend ni de lógica que no se ven en pantalla.
---

# Diseño visual: Claymorphism

Estilo **moderno, de alto contraste y lúdico**: formas suaves en 3D que parecen arcilla blanda, con elementos abultados y superficies de color. El volumen viene de las sombras; la información sigue siendo fácil de leer.

Los valores de "Especificación" los definió el usuario: no los cambies ni agregues otros por tu cuenta. Si una pantalla necesita algo que no está aquí, proponlo. "Cómo aplicarla" son criterios para usarla en este proyecto.

## Especificación

### Colores

| Token | Valor | Uso |
|---|---|---|
| `primary` | `#3B82F6` | Color de la marca: superficies, opción activa, foco |
| `secondary` | `#FFFFFF` | Superficies y botones secundarios |
| `success` | `#16A34A` | Operación correcta |
| `warning` | `#D97706` | Advertencia |
| `danger` | `#DC2626` | Error o acción destructiva |
| `surface` | `#FFFFFF` | Fondo de paneles y campos |
| `text` | `#1C398E` | Texto (azul oscuro, no negro) |
| `neutral` | `#FFFFFF` | Igual a `surface`; existe por compatibilidad de formato |

### Tipografía

| Estilo | Fuente | Tamaño | Uso |
|---|---|---|---|
| `h1` | Poppins | 3rem (48px) | Título de la página |
| `body-md` | Montserrat | 1rem (16px) | Texto, campos y botones |
| `label-caps` | JetBrains Mono | 0.75rem (12px) | Etiquetas cortas en mayúsculas |

- **Escala:** expresiva y pensada primero para escritorio (*desktop-first*): títulos grandes, con contraste marcado frente al texto.
- **Pesos de la especificación:** 100, 200, 300, 400, 500, 600, 700, 800, 900.

### Espaciado y bordes

- **Espaciado (px):** 4 (`sm`), 8 (`md`), 12, 16, 24, 32.
- **Bordes redondeados:** 4px (`sm`) en badges y elementos pequeños; 8px (`md`) en botones, campos, paneles y modales.

## Cómo aplicarla

### Variables CSS

El proyecto usa CSS sin librerías, todo en `frontend/src/styles.css`. Define los tokens una sola vez en `:root` y úsalos con `var()`, para que un cambio de diseño se haga en un solo lugar. Agrega solo las variables que vayas a usar:

```css
:root {
  --color-primary: #3B82F6;
  --color-success: #16A34A;
  --color-warning: #D97706;
  --color-danger: #DC2626;
  --color-surface: #FFFFFF;
  --color-text: #1C398E;
  --color-page: color-mix(in srgb, var(--color-primary) 15%, var(--color-surface));
  --font-body: "Montserrat", system-ui, sans-serif;
  --font-display: "Poppins", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --radius-sm: 4px;
  --radius-md: 8px;
  --clay-shade: color-mix(in srgb, var(--color-text) 25%, transparent);
  --clay-raised: 0 8px 16px var(--clay-shade), inset 0 -4px 8px var(--clay-shade), inset 0 4px 8px rgb(255 255 255 / .6);
  --clay-pressed: inset 0 4px 8px var(--clay-shade);
}
```

### Superficies de color

`surface`, `secondary` y `neutral` son blancos, y una pieza blanca sobre una página blanca no parece arcilla. Por eso la página usa `--color-page` y las piezas de color se obtienen aclarando un token de la paleta, sin inventar tonos nuevos:

```css
.clay {
  background: var(--color-surface);
  color: var(--color-text);
  border-radius: var(--radius-md);
  box-shadow: var(--clay-raised);
}
.clay-primary { background: color-mix(in srgb, var(--color-primary) 25%, var(--color-surface)); }
```

El mismo aclarado de 15% o 25% sirve para `success`, `warning` y `danger`.

### Volumen

- **Pieza en relieve** (`--clay-raised`): botones, paneles y modales. Una sombra exterior suave la levanta, y dos interiores, luz arriba y sombra abajo, la abultan.
- **Pieza hundida** (`--clay-pressed`): campos y botones al pulsarlos. Se entiende dónde se escribe y que el botón respondió.
- La luz viene siempre de arriba. Si cambia de lado entre piezas, el efecto se rompe.
- Dentro de un panel, solo los botones llevan relieve: las filas de una lista se separan con espacio o una línea. Si todo sobresale, nada destaca.
- La suavidad se logra con sombras, no aumentando los bordes por encima de 8px.

### Contraste

El mínimo para texto normal es 4.5:1 (WCAG AA). Los colores plenos de la paleta casi nunca llegan; los aclarados sí:

| Fondo | Con texto blanco | Con `text` | Usar en texto normal |
|---|---|---|---|
| `surface` | 1 | 10.37 | `text` |
| `text` | 10.37 | 1 | blanco |
| `primary` | 3.68 | 2.82 | Ninguno |
| `success` | 3.30 | 3.15 | Ninguno |
| `warning` | 3.19 | 3.25 | Ninguno |
| `danger` | 4.83 | 2.15 | blanco |
| Cualquiera aclarado al 15% o 25% | – | 6.96 o más | `text` |

Sobre `primary` pleno solo cabe texto blanco grande: 24px, o 19px en negrita. Las cifras de "Con texto blanco" valen también para texto de ese color sobre `surface`: ahí solo sirve `danger`. Acompaña siempre el color con palabras, porque no todos distinguen los colores.

Las sombras no cuentan como borde visible para todos: a los campos agrégales una línea de 1px en `text`.

### Componentes

- **Botón principal:** fondo `text`, letra blanca, peso 600 y relieve. Uno por vista o modal, para que la acción importante se distinga.
- **Botón secundario:** fondo `surface`, texto `text` y relieve.
- **Opción activa de la barra lateral:** `primary` aclarado al 25%, texto `text` y peso 600.
- **Título de página (admin):** `PageHeader`, con la fecha y la acción principal a la derecha.
- **Tarjeta de navegación:** `LinkCard`, en una lista `.cards`. Se pulsa entera y lleva ícono, título, descripción y badge.
- **Datos en paneles:** un `section` por tema dentro de `.columns`, que pasa a una columna en el celular.
- **Íconos:** `Icon`, dibujos SVG de línea propios. Van junto a un texto, salvo en los botones de abrir y cerrar el menú.
- **Menú en celular (admin):** la barra lateral se oculta tras un botón de hamburguesa y se abre a pantalla completa, con "X" para cerrar. Los botones que solo tienen ícono llevan `aria-label`.
- **Campos:** etiqueta visible con `Field` o `SelectField`, hundidos, con texto de 16px (un tamaño menor hace que iOS amplíe la página al escribir).
- **Badge:** color aclarado y borde de 4px. Los datos cortos, como "4 de 5 departamentos", usan además `.caps`. Los nombres de personas van tal como están escritos y en `body-md`: 12px en mayúsculas cuesta leerlos.
- **Mensajes:** color de su estado aclarado al 15%, con texto `text`.
- **Foco:** contorno visible de 2px en `text`, separado 2px. No lo quites: es la guía de quien usa el teclado.
- **Modales:** reutiliza `Modal`, con relieve y espaciado de 24px.

### Tamaños que la especificación no define

Solo hay valores para `h1`, texto y etiquetas. Usa 2rem en `h2` y 1.25rem en `h3`; en ancho de celular, `h1` baja a 2rem y `h2` a 1.5rem para que los títulos no se corten. El título del login también usa 2rem, porque su panel es angosto.

### Movimiento

Lo lúdico cabe en respuestas breves, como hundir un botón al pulsarlo (150 ms o menos). Respeta `prefers-reduced-motion` y no animes nada de forma continua.

### Fuentes

Se instalan con los paquetes `@fontsource` y se cargan en `frontend/src/main.tsx`, solo con caracteres latinos. Así se sirven desde el proyecto y Google no recibe la IP de cada visitante (DT-7).

| Fuente | Pesos cargados |
|---|---|
| Montserrat | 400, 600 |
| Poppins | 700 |
| JetBrains Mono | 600 |

Usa estos pesos. Si necesitas otro, impórtalo ahí también, porque si falta el navegador lo imita y se ve mal. Cada peso es una descarga más, y no todas estas fuentes existen en los nueve pesos.

## Alcance de un cambio

- Todas las pantallas ya siguen este diseño (T15, T16). Reutiliza las clases y variables de `styles.css` antes de crear otras, y no rediseñes de paso lo que la tarea no pide.
- El diseño no cambia lo que hace el sistema. Si implica otro comportamiento, se propone primero en `spec.md` (skill `buenas-practicas`).

## Antes de terminar

1. Todo color, tamaño, espacio y borde nuevo sale de esta skill.
2. El texto se lee: contraste de 4.5:1 o más.
3. Funciona en ancho de celular (375px) y con teclado, con el foco visible.
4. Se comprobó en el navegador según la skill `escribir-tests`.
