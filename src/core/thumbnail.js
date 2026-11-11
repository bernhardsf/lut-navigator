// Render near the displayed size, in small buckets to avoid resize churn.
export const PREVIEW_MAX_EDGE=960;
export function thumbnailDimensions(frame,displayWidth){
 const requested=Math.max(32,Math.ceil(Math.max(1,displayWidth)/32)*32);
 const scale=Math.min(1,requested/frame.width,PREVIEW_MAX_EDGE/frame.width,PREVIEW_MAX_EDGE/frame.height);
 return {width:Math.max(1,Math.round(frame.width*scale)),height:Math.max(1,Math.round(frame.height*scale))};
}
// Area downsampling runs once per reference/size, before evaluating any LUT.
export function resizeFrame(frame,width,height){
 if(width===frame.width&&height===frame.height)return frame;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width>frame.width||height>frame.height||width<1||height<1)throw Error('Preview resize must downsample.');
 const pixels=new Uint8ClampedArray(width*height*4),sx=frame.width/width,sy=frame.height/height;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const left=x*sx,right=(x+1)*sx,top=y*sy,bottom=(y+1)*sy;let r=0,g=0,b=0,a=0;
  for(let yy=Math.floor(top);yy<Math.min(frame.height,Math.ceil(bottom));yy++)for(let xx=Math.floor(left);xx<Math.min(frame.width,Math.ceil(right));xx++){
   const weight=(Math.min(right,xx+1)-Math.max(left,xx))*(Math.min(bottom,yy+1)-Math.max(top,yy)),i=4*(yy*frame.width+xx),alpha=frame.pixels[i+3]/255;
   r+=frame.pixels[i]*alpha*weight;g+=frame.pixels[i+1]*alpha*weight;b+=frame.pixels[i+2]*alpha*weight;a+=alpha*weight;
  }
  const i=4*(y*width+x);pixels[i]=a?r/a:0;pixels[i+1]=a?g/a:0;pixels[i+2]=a?b/a:0;pixels[i+3]=255*a/(sx*sy);
 }
 return {width,height,pixels};
}
