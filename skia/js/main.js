import { start } from './core.js';
import { screen } from './ui.js';
/* the letters on the candies are drawn once, so the font has to be there first */
await Promise.race([
  Promise.all([document.fonts.load('40px Bagel'), document.fonts.load('16px Figtree')]),
  new Promise((r) => setTimeout(r, 2500)),
]).catch(() => {});
start(screen);
