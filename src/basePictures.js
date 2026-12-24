// Renders of rooms and stash sizes for the unlock lists, made by
// scripts/base-pictures.mjs from the scene of the base.
const files = import.meta.glob("./assets/base/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const basePicture = (kind, id) =>
  '<img alt="" draggable="false" src="' +
  files["./assets/base/" + kind + "-" + id + ".webp"] +
  '">';
