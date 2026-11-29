const {app,BrowserWindow,Menu,protocol,net,session,ipcMain,dialog,shell}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
const {randomUUID}=require('node:crypto');
const {bundledPath}=require('./protocol-path.cjs');
const {registerCampaignBackup}=require('./campaign-backup.cjs');
const {registerIndividualReportExport}=require('./individual-reports.cjs');
const {registerReportPdf}=require('./report-pdf.cjs');
const officialSheetURLs = new Set(Object.values(require('./official-sheets.json')));
const ROOT=path.join(__dirname,'..');
const ORIGIN='arcana://app';
// Keep Chromium interface controls in English. Display formatting uses the separate system region.
app.commandLine.appendSwitch('lang','en-US');
app.setName('ARCANA Dungeon Master Companion');
app.setAppUserModelId('studio.arcana.dm');
const diagnostics = process.env.ARCANA_STAB_DIAGNOSTICS === '1';
const isolated = process.env.ARCANA_STAB_ISOLATED === '1';
const profileId = process.env.ARCANA_STAB_PROFILE_ID;
if ((isolated || profileId !== undefined) &&
    (!isolated || !diagnostics || !/^[0-9a-f]{32}$/.test(profileId || ''))) {
 throw Error('Controlled acceptance requires diagnostics, isolation, and a disposable profile ID.');
}
const userData = isolated ? path.join(fs.realpathSync(os.tmpdir()), 'arcana-stab-' + profileId) :
  path.join(app.getPath('appData'), 'ARCANA Dungeon Master Companion');
if (isolated && (!fs.lstatSync(userData).isDirectory() || fs.realpathSync(userData) !== userData)) {
 throw Error('Controlled acceptance requires an existing, non-redirected temporary profile directory.');
}
function persistenceDiagnostic(event, elapsedMs = 0) {
 if (diagnostics) console.info('[ARCANA persistence]', JSON.stringify({ event, elapsedMs }));
}
fs.mkdirSync(userData,{recursive:true});
app.setPath('userData',userData);
if (isolated) app.setPath('sessionData',userData);
protocol.registerSchemesAsPrivileged([{scheme:'arcana',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
let dm=null,allowClose=false,pendingClose=null;
const children=new Set();
const icon=path.join(ROOT,'build','icon.png');
const prefs={nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false};
function localURL(url){try{const u=new URL(url);return u.protocol==='arcana:'&&u.hostname==='app'&&!u.port&&!u.username&&!u.password;}catch{return false;}}
function authorizedWindow(event){
 return dm&&!dm.isDestroyed()&&event.sender===dm.webContents&&event.senderFrame&&
  event.senderFrame===dm.webContents.mainFrame&&localURL(event.senderFrame.url)?dm:null;
}
registerReportPdf({ipcMain,BrowserWindow,dialog,shell,authorizedWindow});
registerIndividualReportExport({ipcMain,dialog,authorizedWindow});
registerCampaignBackup({ipcMain,dialog,shell,authorizedWindow});
function secureContents(contents,child=false){
 contents.on('will-attach-webview',e=>e.preventDefault());
 contents.on('will-navigate',(e,details)=>{const url=typeof details==='string'?details:details?.url||e.url||'';if(child?!(url==='about:blank'||url.startsWith('blob:arcana://app/')):!localURL(url))e.preventDefault();});
 contents.on('will-redirect',(e,details)=>{const url=typeof details==='string'?details:details?.url||e.url||'';if(child||!localURL(url))e.preventDefault();});
 contents.setWindowOpenHandler(({url})=>{
  if (!child && officialSheetURLs.has(url)) {
   void shell.openExternal(url).catch(() => {
    if (dm && !dm.isDestroyed()) dialog.showErrorBox('ARCANA — Unable to open browser', url);
   });
   return {action:'deny'};
  }
  if(child||!(url==='about:blank'||url===''))return {action:'deny'};
  // Legacy player/print view starts about:blank and is populated only with selected material.
  // It must inherit the DM origin for the existing canvas/image presentation API.
  return {action:'allow',overrideBrowserWindowOptions:{width:1100,height:720,minWidth:400,minHeight:300,backgroundColor:'#050505',autoHideMenuBar:true,icon,webPreferences:prefs}};
 });
}
function cancelPending(){if(!pendingClose)return;clearTimeout(pendingClose.timer);pendingClose=null;}
async function settleClose(ok, reason){
 if(!pendingClose)return;persistenceDiagnostic(reason, Date.now()-pendingClose.started);cancelPending();if(!dm||dm.isDestroyed())return;
 if(!ok){let result=await dialog.showMessageBox(dm,{type:'warning',buttons:['Keep ARCANA open','Exit without confirmed save'],defaultId:0,cancelId:0,title:'ARCANA — Local data safety',message:'The last save was not confirmed.',detail:'Keep ARCANA open and export a .arcana backup before exiting. Unsaved changes could be lost.'});if(result.response!==1)return;}
 allowClose=true;for(const child of children)if(!child.isDestroyed())child.close();dm.close();
}
ipcMain.on('arcana:persistence-diagnostics',event=>{event.returnValue=Boolean(diagnostics&&authorizedWindow(event));});
ipcMain.on('arcana:regional-locale',(event)=>{
 event.returnValue=dm&&!dm.isDestroyed()&&event.sender===dm.webContents&&event.senderFrame===dm.webContents.mainFrame&&localURL(event.senderFrame?.url)?app.getSystemLocale():undefined;
});
ipcMain.on('arcana:close-result',(event,token,ok)=>{if(!dm||event.sender!==dm.webContents||token!==pendingClose?.token)return;void settleClose(ok===true, ok===true?'close-ack-confirmed':'close-ack-failed');});
function createDM(){
 allowClose=false;
 dm=new BrowserWindow({title:'ARCANA — Dungeon Master Companion',width:1500,height:950,minWidth:900,minHeight:600,backgroundColor:'#101114',autoHideMenuBar:true,icon,webPreferences:{...prefs,preload:path.join(__dirname,'preload.cjs')}});
 secureContents(dm.webContents);
 dm.on('unresponsive',()=>persistenceDiagnostic('renderer-unresponsive'));
 dm.on('responsive',()=>persistenceDiagnostic('renderer-responsive'));
 dm.webContents.on('render-process-gone',()=>persistenceDiagnostic('renderer-gone'));
 dm.webContents.on('did-create-window',child=>{children.add(child);secureContents(child.webContents,true);child.setMenuBarVisibility(false);child.on('closed',()=>children.delete(child));});
 dm.on('close',e=>{if(allowClose)return;e.preventDefault();if(pendingClose)return;let token=randomUUID();persistenceDiagnostic('close-request');pendingClose={token,started:Date.now(),timer:setTimeout(()=>void settleClose(false,'close-ack-timeout'),15000)};dm.webContents.send('arcana:prepare-close',token);});
 dm.on('closed',()=>{cancelPending();dm=null;});
 dm.webContents.on('did-fail-load',(_e,code,description,url,isMainFrame)=>{if(isMainFrame&&code!==-3)dialog.showErrorBox('ARCANA — Startup error',description+'\n'+url+'\nRun Build again. Your existing data has not been intentionally removed.');});
 dm.loadURL(ORIGIN+'/index.html').catch(e=>dialog.showErrorBox('ARCANA — Startup error',String(e)));
}
if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on('second-instance',()=>{if(dm){if(dm.isMinimized())dm.restore();dm.focus();}});
 app.whenReady().then(()=>{
  const s=session.defaultSession;
  if (isolated) {
   if (!s.storagePath || fs.realpathSync(s.storagePath) !== userData) {
    throw Error('Controlled acceptance storage verification failed.');
   }
   console.info('[ARCANA acceptance] Disposable userData and session storage: ' + userData);
  }
  s.setPermissionRequestHandler((_wc,permission,callback)=>callback(permission==='fullscreen'));
  s.setPermissionCheckHandler((_wc,permission)=>permission==='fullscreen');
  // Keep remote requests out of the Electron renderer.
  s.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_details,callback)=>callback({cancel:true}));
  protocol.handle('arcana',req=>{const f=bundledPath(path.join(ROOT,'dist'),req.url);if(!f||req.method!=='GET')return new Response('Not found',{status:404});return net.fetch(pathToFileURL(f).toString()).catch(()=>new Response('Not found',{status:404}));});
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Window',submenu:[{label:'Toggle fullscreen',accelerator:'F11',click:()=>{const w=BrowserWindow.getFocusedWindow();if(w)w.setFullScreen(!w.isFullScreen());}},{role:'minimize'},{role:'close'},...(diagnostics?[{role:'toggleDevTools'}]:[])]}]));
  createDM();
 }).catch(e=>{dialog.showErrorBox('ARCANA — Startup error',String(e));app.quit();});
 app.on('window-all-closed',()=>app.quit());
}
