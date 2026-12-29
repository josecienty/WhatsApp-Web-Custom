"use strict";

// Chats privados: botón para ocultar un chat, opacidad en chats ocultos
// y contraseña al abrir un chat oculto. Se activa con el módulo "private-chats".
// El CSS solo usa clases nuevas wac-private-*.
(() => {
  const ID = "private-chats";
  const CLS_ROW = "wac-private-row";
  const CLS_HIDDEN = "wac-private-chat";
  const CLS_UNLOCKED = "wac-private-unlocked";
  const CLS_TOGGLE = "wac-private-toggle";
  const DIALOG_ID = "wac-private-dialog";

  let observer = null;
  let frame = 0;
  let active = false;
  let hidden = new Set();
  let hash = "";

  // Solo cambia el DOM si hace falta. Así el observador no se dispara solo.
  function markRows() {
    for (const span of document.querySelectorAll("#pane-side span[title]")) {
      const row = span.closest('[role="listitem"]');
      if (!row) continue;
      const name = span.getAttribute("title");
      const isHidden = hidden.has(name);
      if (!row.classList.contains(CLS_ROW)) row.classList.add(CLS_ROW);
      if (row.classList.contains(CLS_HIDDEN) !== isHidden) {
        row.classList.toggle(CLS_HIDDEN, isHidden);
      }
      if (!isHidden && row.classList.contains(CLS_UNLOCKED)) {
        row.classList.remove(CLS_UNLOCKED);
      }
      let button = row.querySelector(`:scope > .${CLS_TOGGLE}`);
      if (!button) {
        button = addButton(row);
      }
      button.dataset.name = name;
      const label = isHidden ? "Mostrar" : "Ocultar";
      if (button.textContent !== label) button.textContent = label;
    }
  }

  function unmarkRows() {
    for (const button of document.querySelectorAll(`.${CLS_TOGGLE}`)) button.remove();
    for (const cls of [CLS_ROW, CLS_HIDDEN, CLS_UNLOCKED]) {
      for (const el of document.querySelectorAll(`.${cls}`)) el.classList.remove(cls);
    }
  }

  function addButton(row) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = CLS_TOGGLE;
    button.title = "Ocultar o mostrar chat";
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      event.preventDefault();
      toggle(button.dataset.name);
    });
    row.append(button);
    return button;
  }

  async function toggle(name) {
    const list = await WAC.settings.getHiddenChats();
    const next = list.includes(name) ? list.filter((n) => n !== name) : [...list, name];
    await WAC.settings.setHiddenChats(next);
  }

  function sync() {
    frame = 0;
    markRows();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function askPassword(row, name) {
    if (document.getElementById(DIALOG_ID)) return;
    const box = document.createElement("div");
    box.id = DIALOG_ID;
    box.innerHTML =
      '<div class="wac-private-panel">' +
      "<p>Chat protegido: <b></b></p>" +
      '<input type="password" placeholder="Contraseña" aria-label="Contraseña">' +
      '<div class="wac-private-actions">' +
      '<button type="button" data-act="cancel">Cancelar</button>' +
      '<button type="button" data-act="ok">Abrir</button>' +
      "</div></div>";
    box.querySelector("b").textContent = name;
    const input = box.querySelector("input");
    const close = () => box.remove();
    const check = async () => {
      if (!hash || (await sha256(input.value)) !== hash) {
        input.value = "";
        input.placeholder = "Contraseña incorrecta";
        input.focus();
        return;
      }
      row.classList.add(CLS_UNLOCKED);
      close();
      row.click();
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

  // Si el chat está oculto y sin desbloquear, se pide la contraseña.
  function onClick(event) {
    const row = event.target.closest?.(`.${CLS_HIDDEN}`);
    if (!row || row.classList.contains(CLS_UNLOCKED) || event.target.closest(`.${CLS_TOGGLE}`)) return;
    event.preventDefault();
    event.stopPropagation();
    const name = row.querySelector("span[title]")?.getAttribute("title") ?? "";
    askPassword(row, name);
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
      observer.observe(document.getElementById("app") ?? document.body, {
        childList: true,
        subtree: true
      });
      document.addEventListener("click", onClick, true);
    },
    disable() {
      active = false;
      hidden.clear();
      observer?.disconnect();
      observer = null;
      document.removeEventListener("click", onClick, true);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      document.getElementById(DIALOG_ID)?.remove();
      unmarkRows();
    }
  });
})();
