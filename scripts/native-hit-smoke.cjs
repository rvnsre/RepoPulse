'use strict';
const assert=require('node:assert/strict');
const {execFile}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const {promisify}=require('node:util');
const {BrowserWindow,screen}=require('electron');
const run=promisify(execFile);
const xdo=(...args)=>run('xdotool',args.map(String),{timeout:5000});

async function until(get,expected,label){
  for(let t=0;t<25;t++){
    if(await get()===expected)return;
    await delay(40);
  }
  assert.equal(await get(),expected,label);
}
module.exports=async({win,setMode,state,strategy})=>{
  assert.equal(process.platform,'linux');
  assert.equal(strategy,'shape','OS test must run the exact production native shape path');
  const work=screen.getDisplayMatching(win.getBounds()).workArea;
  const back=new BrowserWindow({...work,show:false,frame:false,backgroundColor:'#ffffff',webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
  const wid=win.getNativeWindowHandle().readUInt32LE(0);
  const showMode=async(mode)=>{
    setMode(mode);
    await until(()=>win.webContents.executeJavaScript("document.querySelector('[data-mode]:not([hidden])').dataset.mode"),mode,'renderer matches native mode');
    await xdo('windowraise',wid);
    await delay(100);
  };
  const click=async(fx,fy)=>{
    const {stdout}=await xdo('getwindowgeometry','--shell',wid);
    const g=Object.fromEntries(stdout.trim().split('\n').map(line=>line.split('=')));
    await xdo('mousemove',Number(g.X)+Math.round(fx*Number(g.WIDTH)), Number(g.Y)+Math.round(fy*Number(g.HEIGHT)), 'click', 1);
  };
  const clicks=()=>back.webContents.executeJavaScript('window.clicks');
  try{
    await back.loadURL('data:text/html,<button id="behind" style="position:fixed;inset:0">Browser tab stand-in</button>');
    await back.webContents.executeJavaScript("window.clicks=0;document.querySelector('#behind').onclick=()=>window.clicks++");
    back.show();
    await showMode('mini');
    const expectedScale=Number(process.argv.find(x=>x.startsWith('--force-device-scale-factor='))?.split('=')[1]||1);
    assert.equal(await win.webContents.executeJavaScript('window.devicePixelRatio'),expectedScale);
    await click(.003,.013);await until(clicks,1,'translucent Mini corner reaches app underneath');
    await click(.25,.5);await until(()=>state().mode,'advanced','visible Mini surface expands');
    assert.equal(await clicks(),1,'visible Mini click must not leak through');
    await showMode('advanced');
    await click(.001,.996);await until(clicks,2,'translucent Advanced corner reaches app underneath');

    // Send hardware keyboard events only to the controlled Xvfb desktop.
    await showMode('hidden');
    await xdo('windowfocus',wid);
    await xdo('key','Tab');
    await until(()=>win.webContents.executeJavaScript('document.activeElement.id'),'reveal','Tab focuses Hidden controls');
    await xdo('key','Return');
    await until(()=>state().mode,'mini','keyboard activates Hidden controls');
    await xdo('key','Escape');
    await until(()=>state().mode,'hidden','Escape returns to Hidden mode');
    console.log('Native X11 click-through and keyboard passed: scale '+expectedScale);
  }finally{back.destroy();}
};