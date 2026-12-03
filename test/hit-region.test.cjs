'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {regions,contains,hitStrategy}=require('../src/hit-region.cjs');
const D=require('../src/design.json');
test('visual center receives clicks and transparent corners pass through in all modes',()=>{
  for(const [mode,{width:w,height:h}] of Object.entries({hidden:D.hidden,mini:D.mini,advanced:D.advanced})){
    const g=regions(mode,w,h);
    a.equal(contains(g,w/2,h/2),true,mode);
    for(const x of [0,w-1]){
      a.equal(contains(g,x,h-1),false,mode+' bottom');
      a.equal(contains(g,x,0),mode!=='mini',mode+' top');
    }
    a.equal(contains(g,w,h-1),false);
  }
});
test('scanline bounds stay in client DIP area after shrink, with no gaps in its center',()=>{
  for(const [w,h] of [[151,22],[600,96],[320,200],[191,38],[83,15]]){
    const g=regions('mini',w,h);
    for(const r of g) a.ok(r.x>=0&&r.y>=0&&r.x+r.width<=w&&r.y+r.height<=h);
    for(let y=0;y<h;y++) a.equal(contains(g,w/2,y+.5),true);
  }
});
test('platform policy never falls back to global cursor on native Wayland',()=>{
  a.equal(hitStrategy('win32',{shape:true}),'shape');
  a.equal(hitStrategy('linux',{shape:true}),'pointer');
  a.equal(hitStrategy('linux',{wayland:true,shape:true}),'rectangle');
  a.equal(hitStrategy('linux'),'pointer');
  a.equal(hitStrategy('darwin'),'pointer');
});