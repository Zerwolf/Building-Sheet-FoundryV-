import { BuildingSheet } from "./building-sheet.js";

const MODULE_ID = "foundry-building-sheet";

function getActorTypes() {
  const labels = CONFIG?.Actor?.typeLabels ?? {};
  const types = new Set(Object.keys(labels));
  types.add("building");
  return Array.from(types);
}

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initializing Building Sheet`);

  if (typeof Actors !== "undefined") {
    Actors.registerSheet(MODULE_ID, BuildingSheet, {
      types: getActorTypes(),
      makeDefault: false,
      label: "Building Sheet"
    });
  }
});
