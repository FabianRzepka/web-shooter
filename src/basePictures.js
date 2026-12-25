// Renders of modules, decorations and stash sizes for the unlock lists and the shop, made by
// scripts/base-pictures.mjs from the scene of the base. A new room is shown with
// a module in it.
import { modules } from "./base.js";
const files = import.meta.glob("./assets/base/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const basePicture = (kind, id) =>
  '<img alt="" draggable="false" src="' +
  files[
    "./assets/base/" +
      (kind === "room" ? "module-" + Object.keys(modules)[id - 2] : kind + "-" + id) +
      ".webp"
  ] +
  '">';
