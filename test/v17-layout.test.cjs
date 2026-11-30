'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{bounds}=require('../src/layout.cjs');
test('V20 readable reference dimensions at 100% text scale',()=>{const area={x:0,y:0,width:1920,height:1080};for(const [mode,width,height] of [['collapsed',95,12],['mini',640,104],['panel',1120,500]]){const r=bounds(area,{},mode);assert.equal(r.width,width);assert.equal(r.height,height);assert.ok(Math.abs(r.x+width/2-960)<=.5);}});
