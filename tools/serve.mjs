// Opens the two pages on this computer: npm start
import { createRequire } from 'node:module';
import path from 'node:path';

const { serve } = createRequire(import.meta.url)('../tests/serve.js');
const at = `http://localhost:${await serve([path.join(import.meta.dirname, '..')])}`;
console.log(`WebGL2  ${at}/webgl/\nSkia    ${at}/skia/\n\nCtrl+C to stop`);
