'use strict';
const {app,BrowserWindow,screen,ipcMain,shell,Menu,globalShortcut}=require('electron');
const path=require('node:path'),fs=require('node:fs/promises'),os=require('node:os');
const {D,modes,seed,bounds,page,nextIndex,shouldRotate}=require('../src/core.cjs');
const {Catalog}=require('../src/catalog.cjs');
const {regions,contains,hitStrategy}=require('../src/hit-region.cjs');
const smoke=process.argv.includes('--smoke'),nativeHitSmoke=process.argv.includes('--smoke-native-hit'),testing=smoke||nativeHitSmoke;
const wayland=process.platform==='linux'&&!process.argv.includes('--ozone-platform=x11')&&(process.argv.includes('--ozone-platform=wayland')||process.env.XDG_SESSION_TYPE==='wayland'||Boolean(process.env.WAYLAND_DISPLAY));
let win,catalog,mode='advanced',index=0,paused=false,interacting=false,rotation,refresh,hitTimer,hitRows=[],lastIgnore=null,strategy='rectangle',canHide=false;
if(!testing&&!app.requestSingleInstanceLock())app.quit();
app.setName('RepoPulse V30');app.setPath('userData',path.join(app.getPath('appData'),'RepoPulse-V30'));
const system=()=>({win32:'Windows',darwin:'macOS',linux:'Linux'}[process.platform]||os.type())+' '+(process.platform==='darwin'?process.getSystemVersion():os.release());
function state(){return {mode,items:page(catalog?.items||seed,index,mode==='advanced'?4:1),paused,status:catalog?.status||'offline seed',system:system(),design:D};}
function send(){if(win&&!win.isDestroyed())win.webContents.send('rp:state',state());}
function pointerHit(){
  if(!win||win.isDestroyed()||!win.isVisible())return;
  const p=screen.getCursorScreenPoint(),b=win.getContentBounds();
  const ignore=!contains(hitRows,p.x-b.x,p.y-b.y);
  if(ignore===lastIgnore)return;
  win.setIgnoreMouseEvents(ignore);lastIgnore=ignore;
}
function refreshHitRegion(){
  if(!win||win.isDestroyed())return;
  const [w,h]=win.getContentSize();hitRows=regions(mode,w,h);
  if(strategy==='shape'){
    try{win.setShape(hitRows);return;}
    catch(e){console.warn('Native window shape unavailable:',e?.message);strategy=hitStrategy(process.platform,{wayland});}
  }
  if(strategy==='pointer'){
    pointerHit();
    if(!hitTimer)hitTimer=setInterval(pointerHit,24);
  }
}
function reposition(){
  if(!win||win.isDestroyed())return;
  const d=screen.getDisplayMatching(win.getBounds());
  win.setBounds(bounds(d.workArea,mode));
  refreshHitRegion();
}
function showAndFocus(){win.show();refreshHitRegion();win.focus();}
function toggleVisibility(){if(win.isVisible())win.hide();else showAndFocus();}
function setMode(m){if(!modes.includes(m))return state();mode=m;interacting=false;reposition();send();return state();}
function advance(){index=nextIndex(index,mode==='advanced'?4:1,(catalog?.items||seed).length);send();return state();}
function menu(){return Menu.buildFromTemplate([{label:'Advanced',click:()=>setMode('advanced')},{label:'Dynamic Island',click:()=>setMode('mini')},{label:'Hidden Mode',click:()=>setMode('hidden')},{label:paused?'Resume rotation':'Pause rotation',click:()=>{paused=!paused;send();}},...(canHide?[{label:'Hide window (Ctrl/⌘+Shift+H)',click:()=>win.hide()}]:[]),{type:'separator'},{label:'Quit RepoPulse',click:()=>app.quit()}]);}
function authorized(e){return win&&!win.isDestroyed()&&e.sender===win.webContents&&e.senderFrame===win.webContents.mainFrame;}
function handle(channel,fn){ipcMain.handle(channel,(e,...args)=>{if(!authorized(e))throw Error('Unauthorized IPC');return fn(...args);});}
async function start(){catalog=new Catalog(app.getPath('userData'));if(!testing)await catalog.load();win=new BrowserWindow({...bounds(screen.getPrimaryDisplay().workArea,mode),show:false,frame:false,transparent:true,resizable:false,hasShadow:false,alwaysOnTop:true,skipTaskbar:false,backgroundColor:'#00000000',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,spellcheck:false}});win.setMenuBarVisibility(false);win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());win.webContents.on('context-menu',()=>menu().popup({window:win}));win.webContents.session.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));win.webContents.session.setPermissionCheckHandler(()=>false);
handle('rp:get',state);handle('rp:mode',setMode);handle('rp:next',advance);handle('rp:pause',()=>{paused=!paused;send();return state();});handle('rp:open',async url=>{const allowed=(catalog.items||seed).some(r=>r.url===url);if(!allowed)throw Error('Unknown repository URL');if(!testing)await shell.openExternal(url);return true;});ipcMain.on('rp:interact',(e,v)=>{if(authorized(e)&&typeof v==='boolean')interacting=v;});
strategy=hitStrategy(process.platform,{wayland,shape:typeof win.setShape==='function'});
win.on('resize',refreshHitRegion);
win.on('hide',()=>{clearInterval(hitTimer);hitTimer=null;lastIgnore=null;});
win.on('show',refreshHitRegion);
await win.loadFile(path.join(__dirname,'index.html'));refreshHitRegion();win.show();send();
screen.on('display-metrics-changed',reposition);screen.on('display-removed',reposition);
if(!testing){
  globalShortcut.register('CommandOrControl+Shift+G',()=>{setMode(mode==='advanced'?'hidden':'advanced');showAndFocus();});
  globalShortcut.register('CommandOrControl+Shift+P',()=>{paused=!paused;send();});
  canHide=globalShortcut.register('CommandOrControl+Shift+H',toggleVisibility);
}
if(nativeHitSmoke){await require('../scripts/native-hit-smoke.cjs')({win,setMode,state,strategy});app.exit(0);return;}
if(smoke){await runSmoke();return;}rotation=setInterval(()=>{if(shouldRotate(mode,paused,interacting))advance();},D.rotationMs);const update=async()=>{await catalog.refresh();index=nextIndex(index,0,catalog.items.length);send();};void update();refresh=setInterval(update,30*60*1000);
}
async function runSmoke(){const assert=require('node:assert/strict');const axe=await fs.readFile(require.resolve('axe-core/axe.min.js'),'utf8');await win.webContents.executeJavaScript(axe);const out=path.resolve('dist/evidence');await fs.mkdir(out,{recursive:true});for(const m of modes){setMode(m);await new Promise(r=>setTimeout(r,250));const metrics=await win.webContents.executeJavaScript(`(()=>{const s=document.querySelector('[data-mode]:not([hidden])'),r=s.getBoundingClientRect();return {mode:s.dataset.mode,width:r.width,height:r.height,scroll:s.scrollWidth,client:s.clientWidth,items:document.querySelectorAll('#feed article').length,next:document.querySelector('#next').getBoundingClientRect().height,description:parseFloat(getComputedStyle(document.querySelector('.description')).fontSize)}})()`);assert.equal(metrics.mode,m);assert.ok(metrics.scroll<=metrics.client+1,JSON.stringify(metrics));if(m==='advanced'){assert.equal(metrics.items,4);assert.ok(metrics.next>=44);assert.ok(metrics.description>=16);}const results=await win.webContents.executeJavaScript("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}).then(r=>r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})))");assert.deepEqual(results,[]);await fs.writeFile(path.join(out,m+'.png'),(await win.webContents.capturePage()).toPNG());}
setMode('advanced');const before=state().items[0].url;advance();assert.notEqual(state().items[0].url,before);assert.equal(await win.webContents.executeJavaScript("document.querySelectorAll('#feed article').length"),4);console.log('Native smoke passed: all three surfaces, accessibility, NEXT and screenshots');app.exit(0);}
app.on('second-instance',()=>{if(win){setMode('advanced');showAndFocus();}});app.on('window-all-closed',()=>app.quit());app.on('will-quit',()=>{clearInterval(rotation);clearInterval(refresh);clearInterval(hitTimer);globalShortcut.unregisterAll();});app.whenReady().then(start).catch(e=>{console.error(e);app.exit(1);});

