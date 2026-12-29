"use strict";

// Chats privados: opción en el menú de cada chat para ocultarlo (con contraseña
// como confirmación), estilo de chat oculto y contraseña al abrirlo.
// Se activa con el módulo "private-chats".
// El CSS solo usa clases nuevas wac-private-*.
(() => {
  const ID = "private-chats";
  const CLS_ROW = "wac-private-row";
  const CLS_HIDDEN = "wac-private-chat";
  const CLS_UNLOCKED = "wac-private-unlocked";
  const CLS_MENU_ITEM = "wac-private-menu-item";
  const CLS_MENU_ICON = "wac-private-menu-icon";
  const CLS_MENU_LABEL = "wac-private-menu-label";
  const CLS_DARK = "wac-private-dark";
  const DIALOG_ID = "wac-private-dialog";

  const ROW_SELECTOR = '[role="row"], [role="listitem"]';

  // Icono de candado con cerebro. El color lo pone el CSS (wac-private-menu-icon).
  const ICON_SVG =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<title>ic-wac-private</title>' +
    '<rect x="4.5" y="10.5" width="15" height="10.5" rx="3"></rect>' +
    '<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path>' +
    '<path d="M10.2 13.6c-.9 0-1.7.6-1.7 1.5s.8 1.5 1.7 1.5h.4v1.4"></path>' +
    '<path d="M13.8 13.6c.9 0 1.7.6 1.7 1.5s-.8 1.5-1.7 1.5h-.4v1.4"></path>' +
    '<path d="M12 13.6v4.4"></path>' +
    '<path d="M10.7 15.9h2.6"></path>' +
    "</svg>";

  let observer = null;
  let frame = 0;
  let active = false;
  let hidden = new Set();
  let hash = "";
  // Chat sobre el que está el puntero en la lista, y chat del menú abierto.
  let hoverName = null;
  let menuName = null;
  // Elemento donde se hizo clic en un chat oculto (para abrirlo tras la clave).
  let pendingTarget = null;

  function isDarkTheme() {
    return (
      document.body?.classList.contains("dark") ||
      document.documentElement.classList.contains("dark") ||
      document.querySelector("#app")?.classList.contains("dark") ||
      matchMedia("(prefers-color-scheme: dark)").matches
    );
  }

  function getRowName(row) {
    return (row?.querySelector("span[title]")?.getAttribute("title") ?? "").trim();
  }

  // Marca las filas solo si hace falta. Así el observador no se dispara solo.
  function markRows() {
    const seen = new Set();
    for (const span of document.querySelectorAll("#pane-side span[title]")) {
      const row = span.closest(ROW_SELECTOR);
      if (!row || seen.has(row)) continue;
      seen.add(row);
      const name = (span.getAttribute("title") ?? "").trim();
      if (!name) continue;
      const isHidden = hidden.has(name);

      if (!row.classList.contains(CLS_ROW)) row.classList.add(CLS_ROW);
      if (row.classList.contains(CLS_HIDDEN) !== isHidden) {
        row.classList.toggle(CLS_HIDDEN, isHidden);
      }
      if (!isHidden && row.classList.contains(CLS_UNLOCKED)) {
        row.classList.remove(CLS_UNLOCKED);
      }

    }
  }

  function unmarkRows() {
    for (const cls of [CLS_ROW, CLS_HIDDEN, CLS_UNLOCKED]) {
      for (const el of document.querySelectorAll(`.${cls}`)) el.classList.remove(cls);
    }
  }

  async function setChatHidden(name, value) {
    name = (name || "").trim();
    if (!name) return;
    const list = await WAC.settings.getHiddenChats();
    const has = list.includes(name);
    if (has === value) return;
    const next = value ? [...list, name] : list.filter((n) => n !== name);
    // Actualizar en el momento, sin esperar el aviso del almacenamiento.
    hidden = new Set(next);
    schedule();
    await WAC.settings.setHiddenChats(next);
  }

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function closeMenu() {
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      code: "Escape",
      keyCode: 27,
      which: 27,
      bubbles: true,
      cancelable: true
    });
    (document.activeElement ?? document.body).dispatchEvent(event);
    document.dispatchEvent(event);
  }

  function onMenuAction(name) {
    if (!name) return;
    if (hidden.has(name)) {
      // Mostrar: vuelve a la lista sin pedir contraseña.
      closeMenu();
      setChatHidden(name, false);
    } else {
      // Ocultar: solo pide la contraseña. Si es correcta, se oculta.
      askPassword("hide", name, null);
    }
  }

  function createMenuItem(menu) {
    // Copiar un botón real del menú para heredar sus estilos y estructura.
    const template = menu.querySelector('button[role="menuitem"], [role="menuitem"]');
    let item;
    if (template) {
      item = template.cloneNode(true);
      for (const el of item.querySelectorAll("[id]")) el.removeAttribute("id");
      item.removeAttribute("aria-describedby");
      item.removeAttribute("data-testid");
      item.classList.add(CLS_MENU_ITEM);

      const iconSpan = item.querySelector('span[aria-hidden="true"]');
      if (iconSpan) {
        iconSpan.classList.add(CLS_MENU_ICON);
        iconSpan.innerHTML = ICON_SVG;
      }
      const textSpans = [...item.querySelectorAll("span")].filter(
        (s) => !s.hasAttribute("aria-hidden") && s.children.length === 0
      );
      const labelSpan = textSpans.shift();
      for (const extra of textSpans) extra.remove();
      if (labelSpan) {
        labelSpan.classList.add(CLS_MENU_LABEL);
        labelSpan.textContent = "";
      } else {
        const label = document.createElement("span");
        label.className = CLS_MENU_LABEL;
        item.append(label);
      }
    } else {
      item = document.createElement("button");
      item.type = "button";
      item.className = CLS_MENU_ITEM;
      item.setAttribute("role", "menuitem");
      item.tabIndex = 0;
      item.innerHTML =
        `<span class="${CLS_MENU_ICON}" aria-hidden="true">${ICON_SVG}</span>` +
        `<span class="${CLS_MENU_LABEL}"></span>`;
    }

    const stop = (event) => {
      event.stopPropagation();
      event.stopImmediatePropagation?.();
    };
    const run = (event) => {
      event.preventDefault();
      stop(event);
      const name = item.dataset.name;
      if (!name) return;
      onMenuAction(name);
    };
    item.addEventListener("pointerdown", stop, true);
    item.addEventListener("mousedown", stop, true);
    item.addEventListener("click", run, true);
    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") run(event);
    }, true);
    return item;
  }

  function isVisible(el) {
    return el.getClientRects().length > 0;
  }

  // Busca el menú abierto de un chat y agrega la opción Ocultar/Mostrar chat.
  function markMenu() {
    const menus = [...document.querySelectorAll('[role="menu"]')].filter(isVisible);
    for (const item of document.querySelectorAll(`.${CLS_MENU_ITEM}`)) {
      if (!menus.some((menu) => menu.contains(item))) item.remove();
    }
    if (menus.length === 0) {
      menuName = null;
      return;
    }
    // El menú se abrió con el puntero sobre un chat: guardar ese chat.
    if (!menuName && hoverName) menuName = hoverName;
    if (!menuName) return;
    const menu = menus[menus.length - 1];
    let item = menu.querySelector(`.${CLS_MENU_ITEM}`);
    if (!item) item = createMenuItem(menu);
    item.dataset.name = menuName;
    const label = hidden.has(menuName) ? "Mostrar chat" : "Ocultar chat";
    item.setAttribute("aria-label", label);
    const labelEl = item.querySelector(`.${CLS_MENU_LABEL}`);
    if (labelEl) {
      if (labelEl.textContent !== label) labelEl.textContent = label;
    } else if (item.textContent !== label) {
      item.textContent = label;
    }
    // Poner la opción al inicio de la lista de WhatsApp, en el área visible.
    const anchor = menu.querySelector('[role="menuitem"]:not(.' + CLS_MENU_ITEM + ')');
    if (anchor && (item.parentElement !== anchor.parentElement || item.nextElementSibling !== anchor)) {
      anchor.parentElement.insertBefore(item, anchor);
    } else if (!anchor && item.parentElement !== menu) {
      menu.append(item);
    }
  }

  // Simula el clic completo (pointer + mouse + click) para abrir el chat.
  // WhatsApp a veces abre el chat con pointerdown y no con click.
  function pressElement(el) {
    if (!el || !el.isConnected) return;
    const base = { bubbles: true, cancelable: true, view: window, button: 0 };
    const fire = (Ctor, type, init) => {
      if (!el.isConnected) return;
      try {
        el.dispatchEvent(new Ctor(type, { ...base, ...init }));
      } catch (err) {
        el.dispatchEvent(new MouseEvent(type.replace("pointer", "mouse"), { ...base, ...init }));
      }
    };
    fire(PointerEvent, "pointerdown", { pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: 1 });
    fire(MouseEvent, "mousedown", { buttons: 1 });
    fire(PointerEvent, "pointerup", { pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: 0 });
    fire(MouseEvent, "mouseup", { buttons: 0 });
    if (el.isConnected) el.click();
  }

  function askPassword(mode, name, row) {
    if (document.getElementById(DIALOG_ID)) return;
    const askingHide = mode === "hide";
    const box = document.createElement("div");
    box.id = DIALOG_ID;
    if (isDarkTheme()) box.classList.add(CLS_DARK);

    if (askingHide && !hash) {
      box.innerHTML =
        '<div class="wac-private-panel">' +
        "<p>Primero guarda una contraseña en el popup.</p>" +
        '<div class="wac-private-actions">' +
        '<button type="button" data-act="cancel">Cerrar</button>' +
        "</div></div>";
      box.addEventListener("click", (event) => {
        if (event.target.dataset?.act === "cancel" || event.target === box) box.remove();
      });
      document.body.append(box);
      return;
    }

    box.innerHTML =
      '<div class="wac-private-panel">' +
      `<p>${askingHide ? "Ocultar chat" : "Chat protegido"}: <b></b></p>` +
      '<input type="password" placeholder="Contraseña" aria-label="Contraseña">' +
      '<div class="wac-private-actions">' +
      '<button type="button" data-act="cancel">Cancelar</button>' +
      `<button type="button" data-act="ok">${askingHide ? "Ocultar" : "Abrir"}</button>` +
      "</div></div>";
    box.querySelector("b").textContent = name;
    const input = box.querySelector("input");
    const close = () => {
      pendingTarget = null;
      box.remove();
    };

    const check = async () => {
      if (!hash || (await sha256(input.value)) !== hash) {
        input.value = "";
        input.placeholder = "Contraseña incorrecta";
        input.focus();
        return;
      }
      const openTarget = pendingTarget;
      close();
      if (askingHide) {
        closeMenu();
        setChatHidden(name, true);
      } else if (row) {
        row.classList.add(CLS_UNLOCKED);
        const el = openTarget && openTarget.isConnected ? openTarget : row;
        pressElement(el);
        // Se vuelve a bloquear al momento: si entra otra vez, pide contraseña.
        setTimeout(() => row.classList.remove(CLS_UNLOCKED), 1000);
      }
    };

    box.addEventListener("click", (event) => {
      const act = event.target.dataset?.act;
      if (act === "cancel" || event.target === box) close();
      if (act === "ok") check();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") check();
      if (event.key === "Escape") close();
    });
    document.body.append(box);
    input.focus();
  }

  function isInsideDialog(target) {
    return !!target.closest?.(`#${DIALOG_ID}`);
  }

  // Guarda el chat sobre el que está el puntero. Fuera de la lista, lo borra.
  function onPointerOver(event) {
    const target = event.target;
    if (!target.closest?.("#pane-side")) {
      if (!target.closest?.(`#${DIALOG_ID}, [role="menu"]`)) hoverName = null;
      return;
    }
    const row = target.closest?.(ROW_SELECTOR);
    if (row) hoverName = getRowName(row) || null;
  }

  // Devuelve la fila y el nombre si el clic es para abrir un chat oculto.
  function getHiddenTarget(target) {
    if (!target?.closest?.("#pane-side")) return null;
    if (target.closest('[role="menu"]')) return null;
    // El botón del menú del chat (˅) no debe bloquearse.
    if (
      target.closest(
        '[aria-haspopup="menu"], [aria-label*="menú" i], [aria-label*="menu" i], [data-testid*="menu"]'
      )
    ) {
      return null;
    }

    let row = target.closest(`.${CLS_HIDDEN}`);
    let name = row ? getRowName(row) : "";

    // Si el div que abre el chat no tiene la clase, buscar hacia arriba un
    // contenedor que tenga el nombre de un chat oculto.
    if (!row) {
      let node = target;
      while (node && node.id !== "pane-side") {
        const span = node.querySelector?.("span[title]");
        const candidate = (span?.getAttribute("title") ?? "").trim();
        if (candidate && hidden.has(candidate)) {
          const inner = span.closest(ROW_SELECTOR) || node;
          if (inner.classList.contains(CLS_UNLOCKED)) return null;
          row = inner;
          name = candidate;
          break;
        }
        node = node.parentElement;
      }
    }

    if (!row || !name || !hidden.has(name)) return null;
    if (row.classList.contains(CLS_UNLOCKED)) return null;
    return { row, name };
  }

  // Bloquea el toque en un chat oculto y pide la contraseña antes de abrirlo.
  function interceptHidden(event) {
    if (!/^(click|pointerdown|pointerup|mousedown|mouseup|touchstart|touchend)$/.test(event.type)) return;
    if (event.type !== "click" && event.type !== "touchstart" && event.type !== "touchend" && event.button !== undefined && event.button !== 0) return;
    const target = event.target;
    if (!target?.closest) return;
    if (isInsideDialog(target)) return;
    if (target.closest(`.${CLS_MENU_ITEM}`)) return;

    const found = getHiddenTarget(target);
    if (!found) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    pendingTarget = target;
    askPassword("open", found.name, found.row);
  }

  function sync() {
    frame = 0;
    markRows();
    markMenu();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }

  function refresh() {
    if (!active) return;
    WAC.settings.getHiddenChats().then((list) => {
      hidden = new Set(list);
      schedule();
    });
  }

  function refreshHash() {
    WAC.settings.getPasswordHash().then((value) => {
      hash = value;
    });
  }

  WAC.settings.onHiddenChatsChange(refresh);
  WAC.settings.onPasswordHashChange(refreshHash);

  WAC.registry.register(ID, {
    enable() {
      active = true;
      refresh();
      refreshHash();
      observer = new MutationObserver(schedule);
      observer.observe(document.getElementById("app") ?? document.body, { childList: true, subtree: true });
      for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click"]) {
        document.addEventListener(type, interceptHidden, true);
      }
      document.addEventListener("pointerover", onPointerOver, true);
    },
    disable() {
      active = false;
      hidden.clear();
      hoverName = null;
      menuName = null;
      observer?.disconnect();
      observer = null;
      for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click"]) {
        document.removeEventListener(type, interceptHidden, true);
      }
      document.removeEventListener("pointerover", onPointerOver, true);
      pendingTarget = null;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      document.getElementById(DIALOG_ID)?.remove();
      for (const item of document.querySelectorAll(`.${CLS_MENU_ITEM}`)) item.remove();
      unmarkRows();
    }
  });
})();
