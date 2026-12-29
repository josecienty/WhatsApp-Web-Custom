"use strict";

// Pone la clase wac-hidden-menu en los botones del menú que se deben ocultar.
// Al desactivar el módulo, quita la clase.
(() => {
  const ID = "hide-menus";
  const CLS = "wac-hidden-menu";
  const TARGETS =
    'button[aria-label="Estados"], button[aria-label="Estado"], button[aria-label="Status"], ' +
    'button[aria-label="Canales"], button[aria-label="Canais"], button[aria-label="Channels"], ' +
    'button[aria-label="Comunidades"], button[aria-label="Communities"], ' +
    'button[aria-label="Meta AI"]';

  let observer = null;
  let frame = 0;

  function applyClass(selector, cls) {
    const found = new Set(document.querySelectorAll(selector));
    for (const el of document.querySelectorAll(`.${cls}`)) {
      if (!found.has(el)) el.classList.remove(cls);
    }
    for (const el of found) {
      if (!el.classList.contains(cls)) el.classList.add(cls);
    }
  }

  function sync() {
    frame = 0;
    applyClass(TARGETS, CLS);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }

  WAC.registry.register(ID, {
    enable() {
      sync();
      observer = new MutationObserver(schedule);
      observer.observe(document.getElementById("app") ?? document.body, {
        childList: true,
        subtree: true
      });
    },
    disable() {
      observer?.disconnect();
      observer = null;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      for (const el of document.querySelectorAll(`.${CLS}`)) el.classList.remove(CLS);
    }
  });
})();
