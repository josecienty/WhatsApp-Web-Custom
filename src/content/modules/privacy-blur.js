"use strict";

// Pone la clase wac-blur-row en las filas de la lista y del chat.
// Al desactivar el módulo, quita la clase.
(() => {
  const ID = "privacy-blur";
  const CLS = "wac-blur-row";
  const TARGETS = '#pane-side [role="row"], #main [role="row"]';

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
