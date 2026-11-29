const {contextBridge,ipcRenderer}=require('electron');
// No filesystem or general IPC exposed to the renderer.
contextBridge.exposeInMainWorld('arcanaDesktop',{
 persistenceDiagnostics:ipcRenderer.sendSync('arcana:persistence-diagnostics')===true,
 regionalLocale:ipcRenderer.sendSync('arcana:regional-locale'),
 exportWritingPdf(html){return ipcRenderer.invoke('arcana:export-report-pdf',html,'writing');},
 saveCampaignBackup(name,contents){return ipcRenderer.invoke('arcana:save-campaign-backup',name,contents);},
 revealCampaignBackup(id){return ipcRenderer.invoke('arcana:reveal-campaign-backup',id);},
 exportIndividualReports(bytes){return ipcRenderer.invoke('arcana:export-individual-reports',bytes);},
 exportReportPdf(html){return ipcRenderer.invoke('arcana:export-report-pdf',html);},
 revealReportPdf(id,action){return ipcRenderer.invoke('arcana:reveal-report-pdf',id,action);},
 onPrepareClose(handler){
  if(typeof handler!=='function')return;
  ipcRenderer.removeAllListeners('arcana:prepare-close');
  ipcRenderer.on('arcana:prepare-close',async(_event,token)=>{
   let ok=false;try{ok=(await handler())===true;}catch{}
   ipcRenderer.send('arcana:close-result',token,ok);
  });
 }
});
