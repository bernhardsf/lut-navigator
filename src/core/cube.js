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
  // Avoid allocating RGB, corner and coordinate arrays for every pixel.
  const compiled=pipeline.map(({lut,amount})=>({lut,amount,n:lut.size,s:lut.size-1}));
  for (let i=0;i<pixels.length;i+=4) {
    let r=pixels[i]/255,g=pixels[i+1]/255,b=pixels[i+2]/255;
    for(const {lut,amount,n,s} of compiled){
      if(amount===0)continue;
      const lo=lut.domainMin,hi=lut.domainMax,v=lut.values;
      const x=Math.max(0,Math.min(1,(r-lo[0])/(hi[0]-lo[0])))*s;
      const y=Math.max(0,Math.min(1,(g-lo[1])/(hi[1]-lo[1])))*s;
      const z=Math.max(0,Math.min(1,(b-lo[2])/(hi[2]-lo[2])))*s;
      const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz;
      const base=3*(ix+n*iy+n*n*iz),dx=ix<s?3:0,dy=iy<s?3*n:0,dz=iz<s?3*n*n:0;
      let rr=0,gg=0,bb=0;
      for(let c=0;c<8;c++){
        const offset=base+(c&1?dx:0)+(c&2?dy:0)+(c&4?dz:0);
        const weight=(c&1?fx:1-fx)*(c&2?fy:1-fy)*(c&4?fz:1-fz);
        rr+=weight*v[offset];gg+=weight*v[offset+1];bb+=weight*v[offset+2];
      }
      r=amount===1?rr:r+(rr-r)*amount;g=amount===1?gg:g+(gg-g)*amount;b=amount===1?bb:b+(bb-b)*amount;
    }
    output[i]=Math.round(r*255);output[i+1]=Math.round(g*255);output[i+2]=Math.round(b*255);
  }
  return output;
}
export function makeCube(title, transform, size=5) {
  const rows=[`TITLE "${title}"`, `LUT_3D_SIZE ${size}`];
  for(let b=0;b<size;b++) for(let g=0;g<size;g++) for(let r=0;r<size;r++) rows.push(transform([r,g,b].map(x=>x/(size-1))).join(' '));
  return rows.join('\n');
}
