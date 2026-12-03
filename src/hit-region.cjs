'use strict';
const spec=require('./design.json');

// Native and CSS coordinates are DIP. Round the scanline inwards: a partly
// transparent antialiased edge must not keep the browser underneath blocked.
function regions(mode,width,height){
  width=Math.max(0,Math.floor(width));height=Math.max(0,Math.floor(height));
  const d=spec[mode];if(!d||!width||!height)return [];
  const r=Math.min(d.radius,width/2,mode==='mini'?height/2:height);
  const rows=[];
  for(let y=0;y<height;y++){
    const cy=y+.5;
    const dY=cy>height-r?cy-(height-r):mode==='mini'&&cy<r?r-cy:0;
    const inset=dY>0?Math.ceil(r-Math.sqrt(Math.max(0,r*r-dY*dY))):0;
    const w=width-2*inset;if(w<=0)continue;
    const last=rows.at(-1);
    if(last&&last.x===inset&&last.y+last.height===y)last.height++;
    else rows.push({x:inset,y,width:w,height:1});
  }
  return rows;
}
function contains(rows,x,y){
  return rows.some(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height);
}
// Wayland does not expose global pointer positions. If native shapes are not
// supported there, keep the window interactive and allow full keyboard hide.
function hitStrategy(platform,{wayland=false,shape=false}={}){
  if((platform==='win32'||(platform==='linux'&&!wayland))&&shape)return 'shape';
  return wayland?'rectangle':platform==='darwin'||platform==='win32'||platform==='linux'?'pointer':'rectangle';
}
module.exports={regions,contains,hitStrategy};