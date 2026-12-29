"use strict";

WAC.registry = (() => {
  const custom = new Map(); // módulos que necesitan JavaScript
  const active = new Set();

  // register("id", { enable() {}, disable() {} })
  function register(id, hooks) {
    custom.set(id, hooks);
  }

  function apply(id, enabled) {
    // El CSS de cada módulo depende de este atributo en <html>.
    document.documentElement.toggleAttribute(`data-wac-${id}`, enabled);
    if (enabled === active.has(id)) return;
    enabled ? active.add(id) : active.delete(id);
    try {
      custom.get(id)?.[enabled ? "enable" : "disable"]?.();
    } catch (error) {
      console.error(`[100ty WA Custom] Falló el módulo ${id}:`, error);
    }
  }

  return { register, apply };
})();
