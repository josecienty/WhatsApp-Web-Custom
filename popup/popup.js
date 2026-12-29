"use strict";

const ORIGINS = { origins: ["https://web.whatsapp.com/*"] };
const $ = (selector) => document.querySelector(selector);

function showError(message) {
  $("#error").textContent = message;
  $("#error").hidden = false;
}

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function renderModules() {
  const state = await WAC.settings.getAll();
  for (const module of WAC.settings.MODULES) {
    const item = document.createElement("li");
    const label = document.createElement("label");
    const text = document.createElement("span");
    const help = document.createElement("small");
    const input = document.createElement("input");

    text.textContent = module.name;
    help.textContent = module.help;
    text.append(help);
    input.type = "checkbox";
    input.className = "switch";
    input.id = module.id;
    input.checked = state[module.id];
    input.addEventListener("change", async () => {
      try {
        await WAC.settings.set(module.id, input.checked);
        if (module.id === "private-chats") {
          $("#password-box").hidden = !input.checked;
        }
      } catch {
        input.checked = !input.checked;
        showError("No se guardó el cambio. Vuelve a intentarlo.");
      }
    });
    if (module.id === "private-chats") {
      $("#password-box").hidden = !input.checked;
    }

    label.append(text, input);
    item.append(label);
    $("#modules").append(item);
  }
  WAC.settings.onChange((id, enabled) => {
    document.getElementById(id).checked = enabled;
    if (id === "private-chats") $("#password-box").hidden = !enabled;
  });
}

async function renderPasswordState() {
  $("#password").value = "";
  $("#password").placeholder = (await WAC.settings.getPasswordHash())
    ? "Cambiar contraseña"
    : "Nueva contraseña";
}

$("#save-password").addEventListener("click", async () => {
  const password = $("#password").value;
  if (password.length < 4) {
    showError("La contraseña debe tener al menos 4 caracteres.");
    return;
  }
  try {
    await WAC.settings.setPasswordHash(await sha256(password));
    $("#password").value = "";
    $("#password").placeholder = "Cambiar contraseña";
    showError("Contraseña guardada.");
  } catch {
    showError("No se guardó la contraseña. Vuelve a intentarlo.");
  }
});

async function checkPermission() {
  $("#permission").hidden = await browser.permissions.contains(ORIGINS);
}

$("#grant").addEventListener("click", async () => {
  // request() debe llamarse directamente desde el clic.
  if (await browser.permissions.request(ORIGINS)) {
    $("#permission").hidden = true;
    showError("Permiso concedido. Recarga la pestaña de WhatsApp Web.");
  }
});

Promise.all([renderModules(), renderPasswordState(), checkPermission()]).catch(() =>
  showError("No se pudo cargar la configuración. Recarga la extensión.")
);
