'use strict';
const assert=require('node:assert/strict');
const {execFile}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const {promisify}=require('node:util');
const {BrowserWindow,screen}=require('electron');
const run=promisify(execFile);
const xdo=(...args)=>run('xdotool',args.map(String),{timeout:5000});
const isWindows=process.platform==='win32',isMac=process.platform==='darwin';
const quartz=(...args)=>run(process.env.RP_QUARTZ_INPUT,args.map(String),{timeout:5000});
// This tool is used only on a disposable CI desktop, never in production.
const desktopInput=async(action,x=0,y=0)=>{
  assert.ok(['click','Tab','Return','Escape'].includes(action));
  assert.ok([x,y].every(Number.isSafeInteger));
  const api="using System; using System.Runtime.InteropServices; public static class Input { [StructLayout(LayoutKind.Sequential)] public struct Point { public int X; public int Y; } [DllImport(\"user32.dll\")] public static extern bool GetCursorPos(out Point p); [DllImport(\"user32.dll\")] public static extern IntPtr WindowFromPoint(Point p); [DllImport(\"user32.dll\")] public static extern IntPtr GetAncestor(IntPtr w,uint f); [DllImport(\"user32.dll\")] public static extern bool SetCursorPos(int x,int y); [DllImport(\"user32.dll\")] public static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr e); [DllImport(\"user32.dll\")] public static extern void keybd_event(byte k,byte s,uint f,UIntPtr e); }";
  const prefix="Add-Type -TypeDefinition '"+api+"'; ";
  const key={Tab:9,Return:13,Escape:27}[action];
  const cmd=action==='click'
    ? "if (-not [Input]::SetCursorPos("+x+","+y+")) { throw 'SetCursorPos failed' }; Start-Sleep -Milliseconds 100; $p=[Input+Point]::new(); [void][Input]::GetCursorPos([ref]$p); $w=[Input]::GetAncestor([Input]::WindowFromPoint($p),2); Write-Output ('cursor='+$p.X+','+$p.Y+' top-level handle='+$w.ToInt64()); [Input]::mouse_event(2,0,0,0,[UIntPtr]::Zero); Start-Sleep -Milliseconds 80; [Input]::mouse_event(4,0,0,0,[UIntPtr]::Zero)"
    : "[Input]::keybd_event("+key+",0,0,[UIntPtr]::Zero); [Input]::keybd_event("+key+",0,2,[UIntPtr]::Zero)";
  const {stdout}=await run('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',prefix+cmd],{timeout:15000});
  if(action==='click')console.log(stdout.trim());
};

async function until(get,expected,label){
  for(let t=0;t<25;t++){
    if(await get()===expected)return;
    await delay(40);
  }
  assert.equal(await get(),expected,label);
}
module.exports=async({win,setMode,state,strategy})=>{
  assert.ok(process.platform==='linux'||isWindows||isMac);
  if(isMac)assert.ok(process.env.RP_QUARTZ_INPUT,'A compiled Quartz helper is required on the isolated runner');
  assert.equal(process.env.RP_ISOLATED_NATIVE_TEST,'1','Native input tests require an isolated test desktop');
  assert.equal(strategy,isWindows?'shape':'pointer','OS test must run the exact production hit path');
  const work=screen.getDisplayMatching(win.getBounds()).workArea;
  const back=new BrowserWindow({...work,show:false,frame:false,resizable:false,acceptFirstMouse:isMac,backgroundColor:'#ffffff',webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
  const wid=isWindows||isMac?null:win.getNativeWindowHandle().readUInt32LE(0);
  if(isMac){
    const nativeSetIgnore=win.setIgnoreMouseEvents.bind(win);
    win.setIgnoreMouseEvents=(ignore,...options)=>{
      console.log('AppKit mouse routing:',JSON.stringify({ignore,cursor:screen.getCursorScreenPoint(),bounds:win.getContentBounds()}));
      return nativeSetIgnore(ignore,...options);
    };
  }
  const showMode=async(mode)=>{
    setMode(mode);
    await until(()=>win.webContents.executeJavaScript("document.querySelector('[data-mode]:not([hidden])').dataset.mode"),mode,'renderer matches native mode');
    if(isWindows||isMac){win.moveTop();if(isMac)win.focus();}else await xdo('windowactivate','--sync',wid);
    await delay(100);
  };
  const point=async(fx,fy)=>{
    if(isWindows||isMac){
      const b=win.getContentBounds(),p={x:b.x+Math.round(fx*b.width),y:b.y+Math.round(fy*b.height)};
      return isWindows?screen.dipToScreenPoint(p):p;
    }
    const {stdout}=await xdo('getwindowgeometry','--shell',wid);
    const g=Object.fromEntries(stdout.trim().split('\n').map(line=>line.split('=')));
    return {x:Number(g.X)+Math.round(fx*Number(g.WIDTH)),y:Number(g.Y)+Math.round(fy*Number(g.HEIGHT))};
  };
  const clickPoint=async p=>{
    if(isWindows)return desktopInput('click',p.x,p.y);
    if(!isMac)return xdo('mousemove',p.x,p.y,'sleep','.08','click',1);
    await quartz('move',p.x,p.y);
    await until(()=>{
      const observed=screen.getCursorScreenPoint();
      return Math.abs(observed.x-p.x)<=1&&Math.abs(observed.y-p.y)<=1;
    },true,'Quartz movement must be visible to Electron before testing the click');
    await delay(100);
    console.log('Quartz cursor observed by Electron:',JSON.stringify({aim:p,actual:screen.getCursorScreenPoint()}));
    return quartz('click',p.x,p.y);
  };
  const click=async(fx,fy)=>clickPoint(await point(fx,fy));
  const clicks=()=>back.webContents.executeJavaScript('window.clicks');
  try{
    await back.loadURL('data:text/html,<button id="behind" style="display:block;position:fixed;inset:0;width:100vw;height:100vh;margin:0">Browser tab stand-in</button>');
    await back.webContents.executeJavaScript("window.clicks=0;document.addEventListener('click',()=>window.clicks++);null");
    back.show();
    const covers=await back.webContents.executeJavaScript("(()=>{const b=document.querySelector('#behind').getBoundingClientRect();return b.x===0&&b.y===0&&Math.abs(b.width-innerWidth)<=1&&Math.abs(b.height-innerHeight)<=1})()");
    assert.equal(covers,true,'the fixture button must cover its entire underlay');
    await showMode('mini');
    const firstPoint=await point(.003,.125);
    win.hide();
    back.show();
    if(!isWindows&&!isMac){
      const backId=back.getNativeWindowHandle().readUInt32LE(0);
      await xdo('windowactivate','--sync',backId);
    }
    back.focus();
    await delay(150);
    console.log('Native test control geometry:',JSON.stringify({firstPoint,back:back.getContentBounds(),isBackFocused:back.isFocused(),isOverlayVisible:win.isVisible(),backHandle:back.getNativeWindowHandle().toString('hex'),overlayHandle:win.getNativeWindowHandle().toString('hex')}));
    await clickPoint(firstPoint);
    if(!isWindows&&!isMac)console.log('Native cursor after control:',(await xdo('getmouselocation','--shell')).stdout.trim());
    await until(clicks,1,'native input positive control reaches the underlay');
    await back.webContents.executeJavaScript('window.clicks=0');
    win.show();
    await showMode('mini');
    const forcedScale=process.argv.find(x=>x.startsWith('--force-device-scale-factor='))?.split('=')[1];
    const expectedScale=await win.webContents.executeJavaScript('window.devicePixelRatio');
    if(forcedScale)assert.equal(expectedScale,Number(forcedScale));
    assert.ok(expectedScale>0,'runner must report its effective device pixel ratio');
    await click(.003,.125);
    if(isMac)console.log('AppKit focus after transparent click:',JSON.stringify({underlay:back.isFocused(),island:win.isFocused(),clicks:await clicks()}));
    await until(clicks,1,'translucent Mini corner reaches app underneath');
    if(!isWindows&&!isMac){
      // Restore application focus after intentionally clicking the underlay.
      await xdo('windowactivate','--sync',wid);
      console.log('Visible region probe:',JSON.stringify(await point(.5,.5)));
    }
    await click(.5,.5);
    if(!isWindows&&!isMac)console.log('Native cursor in visible region:',(await xdo('getmouselocation','--shell')).stdout.trim());
    await until(()=>state().mode,'advanced','visible Mini surface expands');
    assert.equal(await clicks(),1,'visible Mini click must not leak through');
    await showMode('advanced');
    await click(.001,.978);await until(clicks,2,'translucent Advanced corner reaches app underneath');
    console.log('Native '+process.platform+' click-through and active pointer controls passed: scale '+expectedScale);

    // Send native keyboard events only to the controlled CI desktop.
    await showMode('hidden');
    if(isWindows||isMac){
      win.focus();
      await until(()=>win.isFocused(),true,'test island owns window keyboard focus');
    }else await xdo('windowactivate','--sync',wid);
    const key=name=>isWindows?desktopInput(name):isMac?quartz('key',name):xdo('key',name);
    const active=()=>win.webContents.executeJavaScript('document.activeElement.id');
    let nativeKeysAvailable=true;
    if(isMac)await win.webContents.executeJavaScript("window.nativeTabSeen=false;document.addEventListener('keydown',e=>{if(e.key==='Tab')window.nativeTabSeen=true});null");
    await key('Tab');
    try{await until(active,'reveal','Tab focuses Hidden controls');}
    catch(e){
      if(!isMac)throw e;
      const delivered=await win.webContents.executeJavaScript('window.nativeTabSeen');
      if(delivered)throw e; // A delivered Tab that does not focus the control is a real regression candidate.
      nativeKeysAvailable=false;
      console.warn('::warning::Native Mac keyboard NOT VERIFIED: Quartz Tab did not reach the renderer. No keyboard settings were changed; exercising DOM action wiring only.');
    }
    if(nativeKeysAvailable){
      await key('Return');
      await until(()=>state().mode,'mini','keyboard activates Hidden controls');
      await key('Escape');
      await until(()=>state().mode,'hidden','Escape returns to Hidden mode');
      console.log(process.platform+' native Tab/Enter/Escape passed; scale '+expectedScale);
    }else{
      await win.webContents.executeJavaScript("document.querySelector('#reveal').click();null");
      await until(()=>state().mode,'mini','DOM activation of Hidden enters Mini');
      await win.webContents.executeJavaScript("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));null");
      await until(()=>state().mode,'hidden','DOM Escape handler returns to Hidden');
      console.log(process.platform+' DOM-only activation and Escape handler passed; native keyboard NOT VERIFIED; scale '+expectedScale);
    }
  }finally{back.destroy();}
};