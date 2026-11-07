// Independently implemented from the Cube format's data layout, not vendor code.
export function parseCube(text) {
  let size, title = '', domainMin = [0,0,0], domainMax = [1,1,1];
  const values = [], seen = new Set();
  const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
  const numbers = (parts, count) => {
    if (parts.length !== count || parts.some(x => !number.test(x) || !Number.isFinite(+x) || Math.abs(+x)>1e37)) throw Error('Invalid numeric values');
    return parts.map(Number);
  };
  for (const [index, raw] of text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).entries()) {
    const line = raw.replace(/#(?=(?:[^"]*"[^"]*")*[^"]*$).*$/, '').trim();
    if (!line) continue;
    const [key, ...args] = line.split(/\s+/);
    try {
      if (/^[A-Z_][A-Z_0-9]*$/.test(key)) {
        if (values.length || seen.has(key)) throw Error('Repeated or misplaced header');
        seen.add(key);
        if (key === 'TITLE') {
          const match = line.match(/^TITLE\s+"([^"]*)"$/);
          if (!match) throw Error('Invalid title');
          title = match[1];
        } else if (key === 'LUT_3D_SIZE') {
          [size] = numbers(args, 1);
          if (!Number.isInteger(size) || size < 2 || size > 65) throw Error('This preview supports 3D cubes with sizes 2–65');
        } else if (key === 'DOMAIN_MIN') domainMin = numbers(args, 3);
        else if (key === 'DOMAIN_MAX') domainMax = numbers(args, 3);
        else throw Error(`Unsupported header: ${key} (1D and combined shaper LUTs are not supported yet)`);
      } else {
        if (!size) throw Error('Missing LUT_3D_SIZE');
        if (values.length >= size ** 3 * 3) throw Error('Too many table rows');
        values.push(...numbers([key, ...args], 3));
      }
    } catch (error) { throw Error(`Line ${index+1}: ${error.message}`); }
  }
  if (!size || values.length !== size ** 3 * 3) throw Error('Incomplete LUT table');
  if (domainMin.some((x,i) => x >= domainMax[i])) throw Error('Invalid input domain');
  return {size, title, domainMin, domainMax, values: new Float32Array(values)};
}

export function sample(lut, rgb) {
  const p = rgb.map((x,c) => Math.max(0, Math.min(1, (x-lut.domainMin[c])/(lut.domainMax[c]-lut.domainMin[c]))) * (lut.size-1));
  const low = p.map(Math.floor), fraction = p.map((x,c) => x-low[c]);
  const out = [0,0,0];
  for (let corner=0; corner<8; corner++) {
    let weight=1; const coords=[];
    for (let c=0; c<3; c++) {
      const upper = (corner >> c) & 1;
      coords[c] = Math.min(lut.size-1, low[c]+upper);
      weight *= upper ? fraction[c] : 1-fraction[c];
    }
    const offset = 3*(coords[0]+lut.size*coords[1]+lut.size**2*coords[2]);
    for (let c=0;c<3;c++) out[c] += weight*lut.values[offset+c];
  }
  return out;
}
export function renderPixels(pixels, stages) {
  const output = new Uint8ClampedArray(pixels);
  const pipeline=stages.filter(Boolean).map(stage=>{
    const lut=stage.lut||stage,amount=stage.amount??1;
    if(!Number.isFinite(amount)||amount<0||amount>1)throw Error('Preview intensity must be between 0 and 1');
    return {lut,amount};
  });
  for (let i=0;i<pixels.length;i+=4) {
    let color=[pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255];
    for (const {lut,amount} of pipeline) {
      if(amount===0)continue;
      const graded=sample(lut,color);
      color=amount===1?graded:color.map((value,c)=>value+(graded[c]-value)*amount);
    }
    for(let c=0;c<3;c++) output[i+c]=Math.round(color[c]*255);
  }
  return output;
}
export function makeCube(title, transform, size=5) {
  const rows=[`TITLE "${title}"`, `LUT_3D_SIZE ${size}`];
  for(let b=0;b<size;b++) for(let g=0;g<size;g++) for(let r=0;r<size;r++) rows.push(transform([r,g,b].map(x=>x/(size-1))).join(' '));
  return rows.join('\n');
}
