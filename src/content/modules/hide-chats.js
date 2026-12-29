"use strict";

// Ocultar la lista de chats y botón "volver" en móvil.
// Se activa o desactiva desde el popup (módulo "hide-chats").
(() => {
  const ID = "hide-chats";
  const BUTTON_ID = "wac-hide-chats";
  const BACK_ID = "wac-chats-back";
  const ATTR_HIDDEN = "data-wac-chats-hidden";
  const ATTR_CHAT_OPEN = "data-wac-chat-open";
  const ATTR_CHAT_CLOSED = "data-wac-chat-closed";
  // Clases nuevas que el CSS usa para modificar la página.
  const CLS_PANEL = "wac-chats-panel";
  const CLS_EXTRA = "wac-chats-extra";
  const CLS_MAIN = "wac-chat-main";
  // Elementos de WhatsApp donde se ponen las clases nuevas.
  const PANEL_SELECTOR =
    '[class="x9f619 x1n2onr6 x5yr21d x17dzmu4 x1i1dayz x2ipvbc xjdofhw x78zum5 xdt5ytf x12xzxwr x1plvlek xryxfnj x570efc x18dvir5 xxljpkc x18pi947 xck4lzl x1gluznb xahwd2o x10fiusa x1a0bplq xc995h1"]';
  const EXTRA_SELECTOR =
    '[class="x10l6tqk x13vifvy x1o0tod x78zum5 xh8yej3 x5yr21d x6ikm8r x10wlt62 x47corl"]';
  const LABEL_SHOW = "Ocultar conversaciones";
  const LABEL_HIDE = "Mostrar conversaciones";
  const LABEL_BACK = "Volver a la lista de chats";

  // Botón "Chats" de la barra izquierda. El nuevo botón va antes de su padre.
  const CHATS_BUTTON = 'button[aria-label="Chats"]';
  const OTHER_MENU_BUTTONS =
    'button[aria-label="Canales"], button[aria-label="Estados"], ' +
    'button[aria-label="Comunidades"], button[aria-label="Meta AI"]';
  const HEADER = '[data-testid="conversation-header"]';
  // Indicadores de chats no leídos dentro de la lista (selectores probables).
  const UNREAD =
    '#pane-side [data-testid="icon-unread-count"], ' +
    '#pane-side [aria-label*="no leído"], #pane-side [aria-label*="unread"]';

  const ICON =
    '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' +
    '<path fill="currentColor" d="M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z"/></svg>';
  const ARROW =
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
    '<path fill="currentColor" d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg>';

  const html = document.documentElement;
  let observer = null;
  let frame = 0;

  function updateButton(button) {
    const hidden = html.hasAttribute(ATTR_HIDDEN);
    const label = hidden ? LABEL_HIDE : LABEL_SHOW;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.setAttribute("aria-pressed", String(hidden));
  }

  function createButton() {
    const button = document.createElement("button");
    button.id = BUTTON_ID;
    button.type = "button";
    button.innerHTML = ICON;
    button.addEventListener("click", () => {
      html.toggleAttribute(ATTR_HIDDEN);
      updateButton(button);
    });
    updateButton(button);
    return button;
  }

  function createBack() {
    const back = document.createElement("button");
    back.id = BACK_ID;
    back.type = "button";
    back.setAttribute("aria-label", LABEL_BACK);
    back.title = LABEL_BACK;
    back.innerHTML = ARROW + '<span class="wac-badge" hidden></span>';
    back.addEventListener("click", () => {
      // Cierra el chat: la lista vuelve a mostrarse.
      html.setAttribute(ATTR_CHAT_CLOSED, "");
      schedule();
    });
    return back;
  }

  // Solo escribe si el valor cambia. Así no se generan mutaciones innecesarias.
  function updateBadge(back) {
    const count = document.querySelectorAll(UNREAD).length;
    const badge = back.querySelector(".wac-badge");
    const text = count > 99 ? "99+" : String(count);
    if (badge.hidden !== (count === 0)) badge.hidden = count === 0;
    if (count > 0 && badge.textContent !== text) badge.textContent = text;
  }

  function ensureButton() {
    if (document.getElementById(BUTTON_ID)) return;
    const anchor =
      document.querySelector(CHATS_BUTTON) ?? document.querySelector(OTHER_MENU_BUTTONS);
    const parent = anchor?.parentElement;
    if (!parent?.parentElement) return;
    parent.parentElement.insertBefore(createButton(), parent);
  }

  function ensureBack(chatOpen) {
    const back = document.getElementById(BACK_ID);
    const header = document.querySelector(HEADER);
    if (!chatOpen || !header) {
      back?.remove();
      return;
    }
    const target = back ?? createBack();
    if (target.parentElement !== header) header.prepend(target);
    updateBadge(target);
  }

  // Solo cambia las clases que faltan o sobran. Busca dentro de "root" para ir más rápido.
  function applyClass(selector, cls, root = document, extra = []) {
    const found = new Set([...root.querySelectorAll(selector), ...extra]);
    for (const el of root.querySelectorAll(`.${cls}`)) {
      if (!found.has(el)) el.classList.remove(cls);
    }
    for (const el of found) {
      if (!el.classList.contains(cls)) el.classList.add(cls);
    }
  }

  // Columna de la lista: el ancestro de #pane-side que es hijo directo del diseño
  // (el que también contiene #main). No depende de las clases de WhatsApp.
  function findListColumn() {
    const pane = document.getElementById("pane-side");
    const main = document.getElementById("main");
    if (!pane || !main) return null;
    let node = pane;
    while (node.parentElement && !node.parentElement.contains(main)) {
      node = node.parentElement;
    }
    return node.parentElement?.contains(main) ? node : null;
  }

  function markPage() {
    const app = document.getElementById("app") ?? document.body;
    // La columna de la lista va en la misma pasada. Si se marcara aparte, las dos
    // partes se quitarían y pondrían la clase en cada cambio (parpadeo).
    const column = findListColumn();
    applyClass(PANEL_SELECTOR, CLS_PANEL, app, column ? [column] : []);
    applyClass(EXTRA_SELECTOR, CLS_EXTRA, app);
    const main = document.getElementById("main");
    if (main && !main.classList.contains(CLS_MAIN)) main.classList.add(CLS_MAIN);
  }

  function unmarkPage() {
    for (const cls of [CLS_PANEL, CLS_EXTRA, CLS_MAIN]) {
      for (const el of document.querySelectorAll(`.${cls}`)) el.classList.remove(cls);
    }
  }

  // Una sola revisión por cuadro, aunque WhatsApp cambie la página muchas veces.
  function sync() {
    frame = 0;
    const chatOpen = !!document.querySelector("#main") && !html.hasAttribute(ATTR_CHAT_CLOSED);
    html.toggleAttribute(ATTR_CHAT_OPEN, chatOpen);
    ensureButton();
    ensureBack(chatOpen);
    markPage();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }

  // Al elegir un chat de la lista, el chat vuelve a abrirse.
  function onClick(event) {
    if (event.target.closest?.("#pane-side")) {
      html.removeAttribute(ATTR_CHAT_CLOSED);
      schedule();
    }
  }

  WAC.registry.register(ID, {
    enable() {
      sync();
      observer = new MutationObserver(schedule);
      observer.observe(document.getElementById("app") ?? document.body, {
        childList: true,
        subtree: true
      });
      document.addEventListener("click", onClick, true);
    },
    disable() {
      observer?.disconnect();
      observer = null;
      document.removeEventListener("click", onClick, true);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      document.getElementById(BUTTON_ID)?.remove();
      document.getElementById(BACK_ID)?.remove();
      unmarkPage();
      html.removeAttribute(ATTR_HIDDEN);
      html.removeAttribute(ATTR_CHAT_OPEN);
      html.removeAttribute(ATTR_CHAT_CLOSED);
    }
  });
})();
