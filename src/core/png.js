import {decode,encode} from 'fast-png';
export function decodeFrame(bytes){
 // Bound decompression allocation from a user-supplied PNG header.
 if(bytes.length<24)throw Error('Incomplete PNG');
 const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),width=header.getUint32(16),height=header.getUint32(20);
 if(!width||!height||width*height>16*1024*1024)throw Error('PNG dimensions exceed preview limit');
 const image=decode(bytes,{checkCrc:true});
 if(![8,16].includes(image.depth)||![3,4].includes(image.channels))throw Error('Capture must be an RGB or RGBA PNG');
 const pixels=new Uint8ClampedArray(image.width*image.height*4);
 const scale=image.depth===16?257:1;
 for(let p=0;p<image.width*image.height;p++){
  for(let c=0;c<3;c++)pixels[p*4+c]=Math.round(image.data[p*image.channels+c]/scale);
  pixels[p*4+3]=image.channels===4?Math.round(image.data[p*4+3]/scale):255;
 }
 return {width:image.width,height:image.height,pixels};
}
export function pngUrl(frame){
 const bytes=encode({width:frame.width,height:frame.height,data:frame.pixels,channels:4,depth:8});
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let result='';
 for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);result+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:'=')+(i+2<bytes.length?alphabet[n&63]:'=');}
 return 'data:image/png;base64,'+result;
}

export function fitFrame(frame,maxWidth=480,maxHeight=480){
 const scale=Math.min(1,maxWidth/frame.width,maxHeight/frame.height);if(scale===1)return frame;
 const width=Math.max(1,Math.round(frame.width*scale)),height=Math.max(1,Math.round(frame.height*scale)),pixels=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const src=4*(Math.min(frame.height-1,Math.floor((y+.5)/scale))*frame.width+Math.min(frame.width-1,Math.floor((x+.5)/scale)));const dst=4*(y*width+x);for(let c=0;c<4;c++)pixels[dst+c]=frame.pixels[src+c];}
 return {width,height,pixels};
}
