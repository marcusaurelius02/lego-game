// Saving in this browser. Storage can be switched off or full, so nothing here
// may stop the game.
const name = (key) => `brick-table.${key}`;

export function read(key) {
  try { return JSON.parse(localStorage.getItem(name(key))); } catch { return null; }
}

export function write(key, value) {
  try {
    localStorage.setItem(name(key), JSON.stringify(value));
    return true;
  } catch { return false; }
}
