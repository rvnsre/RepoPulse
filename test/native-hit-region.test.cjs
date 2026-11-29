'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {nativeInputShape}=require('../src/window-policy.cjs');
const {PointerTracker}=require('../src/pointer.cjs');
const has=(shape,x,y)=>shape.some(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height);
test('Collapsed Windows region admits only visible pill pixels',()=>{
 const region=nativeInputShape(160,20,'collapsed',8);
 assert.equal(has(region,80,4),true);
 for(const [x,y] of [[80,-1],[80,20],[80,21],[-1,4],[160,4]])assert.equal(has(region,x,y),false);
 const tracker=new PointerTracker(),bounds={x:688,y:0,width:160,height:20};
 assert.equal(tracker.update({x:768,y:4},bounds,region).inside,true);
 assert.equal(tracker.update({x:768,y:22},bounds,region).inside,false);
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
