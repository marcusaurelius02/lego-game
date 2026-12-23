const icon = (body) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const ICONS = {
  build: icon('<path d="M3 10h18v9H3zM6 10V6h4v4M14 10V6h4v4"/>'),
  paint: icon('<path d="M4 4h13v6H4zM17 7h3v6h-9v3M9.500 16h3v5h-3z"/>'),
  remove: icon('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
  turn: icon('<path d="M20 12a8 8 0 1 1-2.600-5.900M20 3v5h-5"/>'),
  mirror: icon('<path d="M12 3v18" stroke-dasharray="2.500 3.500"/><path d="M8.500 7v10H3zM15.500 7v10H21z"/>'),
  world: icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  gallery: icon('<path d="M3 6h7l2 3h9v11H3z"/>'),
  undo: icon('<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3" transform="translate(0 -2)"/>'),
  redo: icon('<path d="m16 5 5 5-5 5M21 10H10a6 6 0 0 0 0 12h3" transform="translate(0 -2)"/>'),
  photo: icon('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>'),
  sound: icon('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
  mute: icon('<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>'),
  clear: icon('<path d="M5 3h9l5 5v13H5zM14 3v5h5"/>'),
  help: icon('<path d="M8.500 9a3.500 3.500 0 1 1 5.200 3c-1.200.8-1.700 1.300-1.700 2.500M12 18.500v.01"/>'),
  left: icon('<path d="M4 12a8 4 0 0 0 8 4M4 12a8 4 0 0 1 16 0M9 13l3 3-3 3"/>'),
  right: icon('<path d="M20 12a8 4 0 0 1-8 4M20 12a8 4 0 0 0-16 0M15 13l-3 3 3 3"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  minus: icon('<path d="M5 12h14"/>'),
  home: icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.500"/>'),
};
