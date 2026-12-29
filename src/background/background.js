"use strict";

browser.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-privacy-blur") return;
  const state = await WAC.settings.getAll();
  await WAC.settings.set("privacy-blur", !state["privacy-blur"]);
});
