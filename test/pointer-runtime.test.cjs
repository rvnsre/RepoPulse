'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {createRequire}=require('node:module');

const entry=path.join(__dirname,'../app/main.cjs');
const appSource=fs.readFileSync(entry,'utf8');
const appRequire=createRequire(entry);

function fixture(platform,{env={},x=-500,y=28}={}){
  let cursor={x,y},visible=true,scan,focusCalls=0,timers=0,cursorReads=0;
  const input=[],shapes=[];
  const win={
    getContentSize:()=>[600,96],
    getContentBounds:()=>({x,y,width:600,height:96}),
    isDestroyed:()=>false,isVisible:()=>visible,
    setIgnoreMouseEvents:value=>input.push(value),
    setShape:value=>shapes.push(value),
    focus:()=>{focusCalls++;}
  };
  const electron={
    app:{on(){},getPath:()=>'/unused',setName(){},setPath(){},requestSingleInstanceLock:()=>true,whenReady:()=>({then:()=>({catch(){}})})},
    screen:{getCursorScreenPoint:()=>{cursorReads++;return cursor;}}
  };
  const context={
    require:name=>name==='electron'?electron:appRequire(name),
    process:{platform,argv:[],env},
    console,
    __dirname:path.dirname(entry),
    setInterval:cb=>{scan=cb;return ++timers;},
    clearInterval(){}
  };
  const setup=vm.runInNewContext(appSource+`
    testWindow=>{
      win=testWindow;mode='mini';
      strategy=hitStrategy(process.platform,{wayland,shape:typeof win.setShape==='function'});
      refreshHitRegion();
      return {strategy,refreshHitRegion};
    }
  `,context,{filename:entry})(win);
  return {input,shapes,setup,nTimers:()=>timers,focusCalls:()=>focusCalls,cursorReads:()=>cursorReads,
    move:(dx,dy)=>{cursor={x:x+dx,y:y+dy};scan?.();},
    setVisible:value=>{visible=value;scan?.();}
  };
}

test('macOS runtime uses ignore/unignore only on boundary crossings, with a shifted desktop origin',()=>{
  const f=fixture('darwin');
  assert.equal(f.setup.strategy,'pointer');
  assert.deepEqual(f.input,[true],'the initial clear corner must ignore mouse');
  f.move(2,12);f.move(4,14);assert.deepEqual(f.input,[true],'unused corners do not re-toggle');
  f.move(160,48);f.move(170,49);assert.deepEqual(f.input,[true,false],'visible controls take input');
  f.move(602,48);assert.deepEqual(f.input,[true,false,true],'leaving client bounds restores passthrough');
  f.setVisible(false);f.move(160,48);assert.deepEqual(f.input,[true,false,true],'do not touch hidden window');
  f.setVisible(true);assert.deepEqual(f.input,[true,false,true,false],'visible window can be interactive again');
  f.setup.refreshHitRegion();assert.equal(f.nTimers(),1,'recomputing bounds does not allocate a second timer');
  assert.equal(f.focusCalls(),0,'pointer transitions do not steal keyboard focus');
});

test('Wayland runtime does not access unsupported global cursor coordinates or alter mouse routing',()=>{
  const f=fixture('linux',{env:{XDG_SESSION_TYPE:'wayland'}});
  f.move(100,48);
  assert.equal(f.setup.strategy,'rectangle');
  assert.equal(f.nTimers(),0);
  assert.equal(f.cursorReads(),0);
  assert.deepEqual(f.input,[]);
  assert.deepEqual(f.shapes,[]);
});

test('Windows runtime keeps the shape native instead of starting a global cursor timer',()=>{
  const f=fixture('win32');
  assert.equal(f.setup.strategy,'shape');
  assert.equal(f.nTimers(),0);
  assert.deepEqual(f.input,[]);
  assert.equal(f.shapes.length,1);
  assert.ok(f.shapes[0].some(rect=>rect.x<=300&&rect.x+rect.width>300&&rect.y<=48&&rect.y+rect.height>48));
});
