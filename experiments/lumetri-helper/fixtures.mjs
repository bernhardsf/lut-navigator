import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { encode } from 'fast-png';

const destination = resolve(process.argv[2] || '.local/lumetri-helper');
await mkdir(destination, { recursive: true });
const width = 384;
const height = 256;
const data = new Uint8Array(width * height * 3);
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const offset = (y * width + x) * 3;
    data[offset] = Math.round(255 * x / (width - 1));
    data[offset + 1] = Math.round(255 * y / (height - 1));
    data[offset + 2] = ((Math.floor(x / 32) + Math.floor(y / 32)) % 2) ? 192 : 32;
  }
}
await writeFile(resolve(destination, 'reference.png'), encode({ width, height, channels: 3, data }));

// .cube entries vary red fastest. These are authored test LUTs, not vendor assets.
const transforms = {
  Identity: (r, g, b) => [r, g, b],
  'A-Invert': (r, g, b) => [1 - r, 1 - g, 1 - b],
  'B-SwapRedBlue': (r, g, b) => [b, g, r],
};
for (const [name, transform] of Object.entries(transforms)) {
  const lines = [`TITLE "Navigator Probe ${name}"`, 'LUT_3D_SIZE 17', 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1'];
  for (let b = 0; b < 17; b++) {
    for (let g = 0; g < 17; g++) {
      for (let r = 0; r < 17; r++) {
        lines.push(transform(r / 16, g / 16, b / 16).map(value => value.toFixed(6)).join(' '));
      }
    }
  }
  await writeFile(resolve(destination, `${name}.cube`), `${lines.join('\n')}\n`);
}
console.log(`Created reference image and three test LUTs in ${destination}`);
