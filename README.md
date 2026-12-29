# WA 100ty Custom

Extensión para Firefox que cambia la interfaz de WhatsApp Web. Cada función es un **módulo**. Todos vienen apagados. Tú decides cuáles activar desde el popup.

> **Estado:** Versión 0.1.0. Los módulos se revisaron con el código, pero no se probaron todos en el navegador. Si algo no aparece, mira la sección [Solución de problemas](#solución-de-problemas).

---

## Índice

1. [Qué hace](#qué-hace)
2. [Requisitos](#requisitos)
3. [Instalación](#instalación)
4. [Primer uso](#primer-uso)
5. [Módulos](#módulos)
6. [Atajo de teclado](#atajo-de-teclado)
7. [Privacidad y datos](#privacidad-y-datos)
8. [Estructura del proyecto](#estructura-del-proyecto)
9. [Cómo funciona por dentro](#cómo-funciona-por-dentro)
10. [Estilos (CSS)](#estilos-css)
11. [Agregar un módulo nuevo](#agregar-un-módulo-nuevo)
12. [Solución de problemas](#solución-de-problemas)
13. [Limitaciones](#limitaciones)

---

## Qué hace

| Módulo | Qué cambia |
|---|---|
| Desenfocar conversaciones | Borra la vista de los chats hasta que pasas el cursor encima. |
| Ocultar menús extra | Oculta los botones de Estados, Canales, Comunidades y Meta AI en la barra izquierda. |
| Ocultar conversaciones | Agrega un botón para ocultar toda la lista de chats. En móvil, agrega una flecha para volver a la lista. |
| Ocultar ciertos chats | Agrega **Ocultar chat** al menú de cada chat. Un chat oculto tiene la foto con blur y el texto oculto, y pide una contraseña para abrirlo. |

---

## Requisitos

- **Firefox 140 o más nuevo.** La extensión lo pide en su configuración.
- Una cuenta activa en [WhatsApp Web](https://web.whatsapp.com).
- Permiso para actuar en `https://web.whatsapp.com/*`. El popup te lo pide la primera vez.

---

## Instalación

### Opción A: instalación temporal (para probar)

1. Abre Firefox y escribe `about:debugging` en la barra de direcciones.
2. Pulsa **Este Firefox** (o **This Firefox**) en el menú izquierdo.
3. Pulsa **Cargar complemento temporal…** (o **Load Temporary Add-on…**).
4. Abre la carpeta del proyecto y elige el archivo `manifest.json`.

La extensión se quita al cerrar Firefox. Tendrás que volver a cargarla cada vez que abras el navegador.

### Opción B: instalación permanente

Firefox solo instala de forma permanente las extensiones firmadas por Mozilla. Para firmarla:

1. Crea un archivo `.zip` con el contenido de la carpeta (no con la carpeta misma).
2. Envíalo a [addons.mozilla.org](https://addons.mozilla.org) como extensión **no listada** (solo para uso propio).
3. Descarga el archivo firmado (`.xpi`) y ábrelo con Firefox.

### Recargar después de un cambio

Si cambias algún archivo del proyecto:

1. Ve a `about:debugging` > **Este Firefox**.
2. Pulsa **Recargar** en la tarjeta de la extensión.
3. Recarga la pestaña de WhatsApp Web.

---

## Primer uso

1. Abre WhatsApp Web y inicia sesión.
2. Pulsa el icono de la extensión en la barra de Firefox. Se abre el popup.
3. Si ves el aviso **Falta el permiso para actuar en WhatsApp Web**, pulsa **Permitir acceso**.
4. Activa los módulos que quieras con sus interruptores.
5. Recarga la pestaña de WhatsApp Web para ver los cambios.

Los cambios de un interruptor se aplican al momento en la pestaña abierta. Igual, recargar la página es lo más seguro.

---

## Módulos

### 1. Desenfocar conversaciones

**Id interno:** `privacy-blur`
**Atajo:** `Alt+Shift+B` (activa o desactiva el módulo, incluso sin abrir el popup).

Pone una clase en las filas de la lista de chats y del chat abierto. El CSS desenfoca esas filas. Al pasar el cursor encima, se ven con claridad.

Útil si usas WhatsApp en un lugar donde otras personas pueden ver la pantalla.

### 2. Ocultar menús extra

**Id interno:** `hide-menus`

Oculta estos botones de la barra izquierda:

- Estados
- Canales
- Comunidades
- Meta AI

Los botones siguen en la página. Solo se ocultan con CSS.

### 3. Ocultar conversaciones

**Id interno:** `hide-chats`

Agrega dos elementos:

**a) Botón en la barra izquierda.**
Va justo antes del botón **Chats** (o del menú que lo contiene). Al pulsarlo:
- La lista de conversaciones se oculta por completo, no solo el texto.
- El botón cambia a **Mostrar conversaciones**.
- Pulsa otra vez para volver a mostrar la lista.

**b) Modo móvil (pantalla estrecha).**
- La lista de chats ocupa la pantalla completa.
- Al abrir un chat, la lista desaparece.
- En el encabezado del chat aparece una **flecha ←** con un contador de chats sin leer.
- Al pulsar la flecha, vuelve la lista.

Las clases de WhatsApp que usa este módulo están fijas en `src/content/modules/hide-chats.js`. WhatsApp cambia esas clases de vez en cuando. Si el módulo deja de funcionar, esas clases hay que actualizarlas.

### 4. Ocultar ciertos chats

**Id interno:** `private-chats`

Agrega la opción **Ocultar chat** dentro del menú de cada chat (el menú que abre la flecha ˅ de cada chat). Al pulsarla:

- Pide la contraseña como confirmación. Si es correcta, el chat se marca como oculto.
- En un chat oculto, la foto se ve con blur, el texto queda invisible y, si el nombre es un número, solo se ve una parte.
- En el menú, la opción cambia a **Mostrar chat**. Pulsarla quita la marca.
- Al abrir un chat oculto, aparece un cuadro **Chat protegido** que pide la contraseña.
- Si la contraseña es correcta, el chat se abre. Si no, el cuadro muestra **Contraseña incorrecta**.
- Si no hay contraseña guardada, no deja ocultar. Primero guarda una en el popup.

**Contraseña:**
1. Activa el módulo en el popup.
2. Aparece el campo **Contraseña para abrir chats ocultos**.
3. Escribe una contraseña de al menos 4 caracteres y pulsa **Guardar contraseña**.
4. Para cambiarla, escribe otra y guárdala. La anterior deja de servir.

> La lista de chats ocultos y la contraseña se guardan solo en este navegador. No se envían a ningún servidor.

**Aviso:** Este módulo no cifra los mensajes. Solo oculta visualmente el chat y pide una contraseña en la extensión. Quien tenga acceso a la herramienta de desarrollo de Firefox podría ver la configuración.

---

## Atajo de teclado

| Atajo | Acción |
|---|---|
| `Alt+Shift+B` | Activa o desactiva **Desenfocar conversaciones** |

Puedes cambiar el atajo en Firefox: menú **☰** > **Complementos y temas** > engranaje > **Administrar atajos de extensiones**.

---

## Privacidad y datos

- La extensión pide solo el permiso **storage** (guardar configuración) y acceso a `web.whatsapp.com`.
- Todo se guarda en `browser.storage.local` de Firefox. No hay servidor propio ni envío de datos.
- La contraseña nunca se guarda en texto plano. Se guarda su **hash SHA-256**.
- En el manifiesto se declara que no se recopilan datos (`data_collection_permissions: none`).

---

## Estructura del proyecto

```
.
├── manifest.json                      Configuración de la extensión
├── README.md                          Este archivo
├── popup/
│   ├── popup.html                     Ventana que abre el icono
│   ├── popup.js                       Interruptores, contraseña y permiso
│   └── popup.css                      Estilos del popup
└── src/
    ├── shared/
    │   └── settings.js                Lista de módulos y almacenamiento (WAC.settings)
    ├── background/
    │   └── background.js              Atajo de teclado
    └── content/
        ├── core/
        │   └── registry.js            Activa y desactiva módulos (WAC.registry)
        ├── main.js                    Arranque: lee la configuración y aplica módulos
        └── modules/
            ├── privacy-blur.js / .css
            ├── hide-menus.js / .css
            ├── hide-chats.js / .css
            └── private-chats.js / .css
```

### Qué hace cada archivo principal

- **`manifest.json`**: registra los archivos CSS y JS. El orden de los JS importa: `settings.js` y `registry.js` van primero.
- **`src/shared/settings.js`**: define la lista `MODULES`, guarda el estado de cada módulo (`module.<id>`), la lista de chats ocultos (`hidden.chats`) y el hash de la contraseña (`private.passwordHash`).
- **`src/content/core/registry.js`**: al cambiar un módulo, pone o quita el atributo `data-wac-<id>` en `<html>` y llama a `enable()` o `disable()`.
- **`src/content/main.js`**: al cargar la página, lee la configuración y aplica cada módulo.

---

## Cómo funciona por dentro

1. **Espacio de nombres `WAC`.** Todos los scripts comparten el objeto global `WAC`, con `WAC.settings` y `WAC.registry`.
2. **Atributos en `<html>`.** Al activar un módulo, se pone `data-wac-<id>` en `<html>`. El CSS usa ese atributo como interruptor.
3. **Observador de cambios.** Cada módulo usa un `MutationObserver` para ver cuándo WhatsApp cambia la página. Las revisiones se agrupan con `requestAnimationFrame`, así se hace una sola revisión por cuadro.
4. **Revisión sin cambios innecesarios.** Cada función solo escribe en el DOM si el valor cambió. Así no se dispara el observador en bucle.
5. **Limpieza al desactivar.** Al apagar un módulo, se desconecta el observador, se quitan los botones y las clases agregadas.

---

## Estilos (CSS)

Regla del proyecto: **la extensión no cambia las clases existentes de WhatsApp.** Solo agrega clases nuevas con el prefijo `wac-` (o ids que empiezan con `wac-`).

- Con todos los módulos apagados, **ningún CSS modifica la página**, porque ninguna regla coincide.
- Al activar un módulo, el JS agrega sus clases `wac-*` a los elementos de WhatsApp. El CSS aplica el estilo solo a esas clases.
- Al desactivarlo, el JS quita esas clases.

Clases usadas:

| Clase | Módulo | Uso |
|---|---|---|
| `wac-blur-row` | Desenfocar | Filas desenfocadas |
| `wac-hidden-menu` | Ocultar menús | Botones de menús extra ocultos |
| `wac-chats-panel` | Ocultar conversaciones | Lista de chats |
| `wac-chats-extra` | Ocultar conversaciones | Bloque extra de la lista |
| `wac-chat-main` | Ocultar conversaciones | Panel del chat |
| `wac-chats-back` | Ocultar conversaciones | Flecha de volver (id) |
| `wac-badge` | Ocultar conversaciones | Contador de chats sin leer |
| `wac-private-row` | Chats privados | Fila de chat |
| `wac-private-chat` | Chats privados | Chat oculto |
| `wac-private-unlocked` | Chats privados | Chat desbloqueado en esta sesión |
| `wac-private-number` | Chats privados | Nombre de número, con parte tapada |
| `wac-private-menu-item` | Chats privados | Opción dentro del menú del chat |
| `wac-private-dark` | Chats privados | Cuadro de contraseña en tema oscuro |
| `wac-private-dialog` | Chats privados | Cuadro de contraseña (id) |

---

## Agregar un módulo nuevo

1. **Registrar el módulo** en `src/shared/settings.js`, dentro de `MODULES`:

   ```js
   {
     id: "mi-modulo",
     name: "Nombre visible",
     help: "Texto corto que aparece debajo.",
     default: false
   }
   ```

2. **Crear el CSS** en `src/content/modules/mi-modulo.css`. Usa solo clases `wac-*`:

   ```css
   .wac-mi-clase { color: red; }
   ```

3. **Crear el JS** en `src/content/modules/mi-modulo.js`:

   ```js
   (() => {
     WAC.registry.register("mi-modulo", {
       enable() { /* agregar clases, botones, observadores */ },
       disable() { /* quitar todo lo agregado */ }
     });
   })();
   ```

4. **Agregar los archivos** en `manifest.json`: el CSS en `content_scripts[0].css` y el JS en `content_scripts[0].js`. El JS debe ir antes de `main.js`.

5. Si el módulo no necesita JS, basta con el CSS y el atributo `data-wac-mi-modulo` en `<html>` (lo pone el registro). Ejemplo: `html[data-wac-mi-modulo] .algo { ... }`.

6. **Recargar** la extensión en `about:debugging`.

---

## Solución de problemas

| Problema | Qué revisar |
|---|---|
| El popup no muestra los módulos | Recarga la extensión en `about:debugging`. |
| Aviso "Falta el permiso" | Pulsa **Permitir acceso** en el popup y recarga WhatsApp Web. |
| No aparece **Ocultar chat** en el menú del chat | Activa "Ocultar ciertos chats" y recarga la pestaña. Pon el puntero sobre el chat y abre su menú con la flecha (˅). Si sigue sin salir, WhatsApp cambió la estructura del menú. |
| No aparece el botón de ocultar conversaciones | Revisa que el módulo esté activo. Recarga la página. |
| Los cambios no se ven | Recarga la pestaña de WhatsApp Web. |
| Error en la consola: "Falló el módulo …" | Copia el mensaje completo. Indica qué módulo falla. |

Para ver los errores: **F12** > pestaña **Consola**. Filtra por `WhatsApp Custom`.

---

## Limitaciones

- **WhatsApp cambia su código sin aviso.** Los nombres de clase y los selectores pueden dejar de funcionar. Varios módulos dependen de ellos.
- **Solo Firefox.** El manifiesto usa `browser.*` y las claves de Firefox.
- **La contraseña de chats protege solo la vista en la extensión.** No cifra el chat ni protege la cuenta.
- **Los chats ocultos se guardan por nombre.** Si dos contactos tienen el mismo nombre, se ocultan juntos.
- **No hay pruebas automáticas.** Antes de usar un módulo, pruébalo en tu navegador.
