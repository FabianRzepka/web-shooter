// 24x24 line icons, one per skill. `currentColor` takes the state colour.
export const skillIcons = {
  "Calm hands": '<path d="M12 21C6 16.5 3 13.2 3 9.3A4.6 4.6 0 0 1 12 7.6 4.6 4.6 0 0 1 21 9.3c0 3.9-3 7.2-9 11.7Z"/><path d="M12 10.5v5M9.500 13h5"/>',
  "Field walk": '<circle cx="13" cy="4" r="2"/><path d="M8 21l3-6-2-3 2-5 4 1 2 3h3M11 15l4 2v4M9 8l-3 2v3"/>',
  "Thick skin": '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/><path d="M4 4l16 16"/>',
  "Plate carrier": '<path d="M7 3l2 3h6l2-3 3 3-1 5v9H5v-9L4 6Z"/><path d="M9 11h6v5H9z"/>',
  "Deep pouch": '<path d="M5 8h14v12H5zM8 8V5h8v3M5 12h14"/><path d="M12 14.500v4M10 16.500h4"/>',
  "Field kit": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M12 10.500v6M9 13.500h6"/>',
  "Deep breath": '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
  "Second lung": '<path d="M12 3v9M12 9c-1-2-3-3-5-2-3 2-4 7-4 11 0 2 2 3 4 2l3-2c1-1 2-2 2-6M12 9c1-2 3-3 5-2 3 2 4 7 4 11 0 2-2 3-4 2l-3-2c-1-1-2-2-2-6"/>',
  "Quick draw": '<path d="M4 9h13l3-3M20 6l-3-3M20 6h-4M20 15H7l-3 3M4 18l3 3M4 18h4"/>',
  Runner: '<path d="M3 16v3h18v-2c0-2-2-3-5-3.500L11 8 8 10H3v6h9"/><path d="M12 11.500l2-1.500M14.500 13.500l1.500-1.500"/>',
  Mule: '<path d="M6 9h12l3 11H3Z"/><circle cx="12" cy="6" r="3"/><path d="M12 12v5M9.500 14.500h5"/>',
  "Second wind": '<path d="M13 2L5 13h6l-1 9 9-12h-6Z"/>',
  Scrounger: '<path d="M4 10l8-4 8 4v8l-8 4-8-4Z"/><path d="M4 10l8 4 8-4M12 14v8"/><path d="M19 1v6M16 4h6"/>',
  "Light fingers": '<path d="M8 12V5a1.500 1.500 0 0 1 3 0v6V3.500a1.500 1.500 0 0 1 3 0V11V5a1.500 1.500 0 0 1 3 0v9c0 4-2 7-6 7-3 0-4-1-5.500-3.500L3.500 14c1-1.500 2.500-1 4.500 1Z"/>',
  Appraiser: '<path d="M7 5h10l4 5-9 10L3 10ZM3 10h18M9 10l3 10 3-10-3-5Z"/>',
  "Night shift": '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/><path d="M16 4v4h4"/>',
  "Extra shelf": '<path d="M4 3v18M20 3v18M4 9h16M4 17h16M7 5h4v4M13 12h4v5M8 13h3v4"/>',
  "Safe pocket": '<path d="M12 3l8 3v6c0 5-3 8-8 9.500C7 20 4 17 4 12V6Z"/><path d="M9 11h6v5H9zM10 11V9.500a2 2 0 0 1 4 0V11"/>',
};
export const skillIcon = (name, size = 30) =>
  `<svg viewBox="0 0 24 24" style="width:${size}px;height:${size}px" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${skillIcons[name]}</svg>`;
