"use strict";

(async () => {
  try {
    WAC.settings.onChange(WAC.registry.apply);
    const state = await WAC.settings.getAll();
    for (const [id, enabled] of Object.entries(state)) {
      WAC.registry.apply(id, enabled);
    }
  } catch (error) {
    console.error("[WhatsApp Custom] No se pudo iniciar:", error);
  }
})();
