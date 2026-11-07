import { readFile } from 'node:fs/promises';
import { decode } from 'fast-png';

const paths = process.argv.slice(2);
if (paths.length !== 4) {
  console.error('Usage: node experiments/lumetri-helper/compare.mjs baseline.png manual.png automatic.png reopened.png');
  process.exit(2);
}
const images = await Promise.all(paths.map(async path => {
  const image = decode(await readFile(path));
  if (image.depth !== 8 || ![3, 4].includes(image.channels)) {
    throw new Error(`Expected an 8-bit RGB/RGBA capture: ${path}`);
  }
  return image;
}));
if (images.some(image => image.width !== images[0].width || image.height !== images[0].height)) {
  throw new Error('Capture dimensions differ; use identical export settings.');
}
function difference(a, b) {
  let maximum = 0;
  let total = 0;
  let changed = 0;
  const pixels = a.width * a.height;
  for (let pixel = 0; pixel < pixels; pixel++) {
    for (let channel = 0; channel < 3; channel++) {
      const delta = Math.abs(a.data[pixel * a.channels + channel] - b.data[pixel * b.channels + channel]);
      maximum = Math.max(maximum, delta);
      total += delta;
      if (delta) changed++;
    }
  }
  return { maximum, mean: total / (pixels * 3), changedChannels: changed };
}
const [baseline, manual, automatic, reopened] = images;
const result = {
  manualVersusBaseline: difference(manual, baseline),
  automaticVersusManual: difference(automatic, manual),
  reopenedVersusManual: difference(reopened, manual),
};
// Require a substantial visible control change, not just a dropdown readback.
const controlChanged = result.manualVersusBaseline.mean > 5;
const matches = metric => metric.maximum <= 2 && metric.mean <= 0.25;
result.pass = controlChanged && matches(result.automaticVersusManual) && matches(result.reopenedVersusManual);
console.log(JSON.stringify(result, null, 2));
process.exitCode = result.pass ? 0 : 1;
