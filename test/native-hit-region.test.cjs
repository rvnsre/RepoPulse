'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {nativeInputShape}=require('../src/window-policy.cjs');
const {PointerTracker}=require('../src/pointer.cjs');
const has=(shape,x,y)=>shape.some(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height);
test('Collapsed Windows region admits only visible pill pixels',()=>{
 const region=nativeInputShape(120,16,'collapsed',8);
 assert.equal(has(region,60,4),true);
 for(const [x,y] of [[60,0],[60,7],[60,8],[60,15],[0,4],[119,4]])assert.equal(has(region,x,y),false);
 const tracker=new PointerTracker(),bounds={x:708,y:0,width:120,height:16};
 assert.equal(tracker.update({x:768,y:4},bounds,region).inside,true);
 assert.equal(tracker.update({x:768,y:12},bounds,region).inside,false);
});
test('Expanded and mini native regions exclude invisible padding',()=>{
 for(const [w,h,mode] of [[520,74,'mini'],[886,465,'panel'],[886,620,'workspace'],[480,250,'insight']]){
 const shape=nativeInputShape(w,h,mode,8);
 assert.equal(has(shape,0,Math.floor(h/2)),false);
 assert.equal(has(shape,w-1,Math.floor(h/2)),false);
 assert.equal(has(shape,Math.floor(w/2),h-1),false);
 assert.equal(has(shape,Math.floor(w/2),Math.floor(h/2)),true);
 }
});
