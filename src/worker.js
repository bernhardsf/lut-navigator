import {renderPixels} from './core/cube.js';
self.onmessage = ({data}) => {
  try {
    const pixels=renderPixels(data.pixels, data.stages);
    self.postMessage({id:data.id,pixels},[pixels.buffer]);
  } catch(error) { self.postMessage({id:data.id,error:error.message}); }
};
