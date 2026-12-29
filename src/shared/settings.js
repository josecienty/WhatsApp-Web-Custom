"use strict";

// Espacio de nombres compartido por fondo, content scripts y popup.
globalThis.WAC = globalThis.WAC || {};

WAC.settings = (() => {
  // Para agregar un módulo: una entrada aquí y su CSS o JS.
  const MODULES = [
    {
      id: "privacy-blur",
      name: "Desenfocar conversaciones",
      help: "Pasa el cursor para leer. Atajo: Alt+Shift+B.",
      default: false
    },
    {
      id: "hide-menus",
      name: "Ocultar menús extra",
      help: "Estados, Canales, Comunidades y Meta AI.",
      default: false
    },
    {
      id: "hide-chats",
      name: "Ocultar conversaciones",
      help: "Añade un botón en el menú para ocultar la lista de chats.",
      default: false
    },
    {
      id: "private-chats",
      name: "Ocultar ciertos chats",
      help: "Añade Ocultar chat al menú del chat. Pide contraseña para ocultar y abrir.",
      default: false
    }
  ];

  // Una clave por módulo: cambiar uno no pisa la configuración de otro.
  const key = (id) => `module.${id}`;

  async function getAll() {
    const defaults = Object.fromEntries(MODULES.map((m) => [key(m.id), m.default]));
    const stored = await browser.storage.local.get(defaults);
    return Object.fromEntries(MODULES.map((m) => [m.id, stored[key(m.id)]]));
  }

  function set(id, enabled) {
    return browser.storage.local.set({ [key(id)]: enabled });
  }

  function onChange(callback) {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      for (const m of MODULES) {
        const change = changes[key(m.id)];
        if (change) callback(m.id, change.newValue ?? m.default);
      }
    });
  }

  // Lista de nombres de chat que se ocultan en la lista de conversaciones.
  const CHATS_KEY = "hidden.chats";

  async function getHiddenChats() {
    const stored = await browser.storage.local.get({ [CHATS_KEY]: [] });
    return stored[CHATS_KEY];
  }

  function setHiddenChats(names) {
    return browser.storage.local.set({ [CHATS_KEY]: names });
  }

  function onHiddenChatsChange(callback) {
    browser.storage.onChanged.addListener((changes, area) => {
      const change = area === "local" && changes[CHATS_KEY];
      if (change) callback(change.newValue ?? []);
    });
  }

  // Guarda solo el hash SHA-256 de la contraseña, no la contraseña.
  const PASSWORD_KEY = "private.passwordHash";

  async function getPasswordHash() {
    const stored = await browser.storage.local.get({ [PASSWORD_KEY]: "" });
    return stored[PASSWORD_KEY];
  }

  function setPasswordHash(hash) {
    return browser.storage.local.set({ [PASSWORD_KEY]: hash });
  }

  function onPasswordHashChange(callback) {
    browser.storage.onChanged.addListener((changes, area) => {
      const change = area === "local" && changes[PASSWORD_KEY];
      if (change) callback(change.newValue ?? "");
    });
  }

  return {
    MODULES,
    getAll,
    set,
    onChange,
    getHiddenChats,
    setHiddenChats,
    onHiddenChatsChange,
    getPasswordHash,
    setPasswordHash,
    onPasswordHashChange
  };
})();
