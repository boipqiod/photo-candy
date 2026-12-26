// The two pages carry their own copy of everything, so that either folder works alone. This keeps the copies alike:
// apart from the files listed here, a file that is in both folders has to be the same in both.
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const DIFFER = ['index.html', 'style.css', 'js/core.js', 'js/rope.js', 'js/scene.js'];
const list = (v) =>
  fs
    .readdirSync(path.join(root, v), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.relative(path.join(root, v), path.join(f.parentPath, f.name)).replaceAll('\\', '/'));
const skia = new Set(list('skia'));
const both = list('webgl').filter((f) => skia.has(f) && !DIFFER.includes(f));
const off = both.filter(
  (f) => !fs.readFileSync(path.join(root, 'webgl', f)).equals(fs.readFileSync(path.join(root, 'skia', f))),
);
console.log(
  off.length
    ? 'FAILED, not the same in webgl and skia: ' + off.join(', ')
    : `ok: ${both.length} shared files are the same`,
);
process.exit(off.length ? 1 : 0);
