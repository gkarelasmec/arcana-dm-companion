const {contextBridge,ipcRenderer}=require('electron');
// No filesystem or general IPC exposed to the renderer.
contextBridge.exposeInMainWorld('arcanaDesktop',{
 onPrepareClose(handler){
  if(typeof handler!=='function')return;
  ipcRenderer.removeAllListeners('arcana:prepare-close');
  ipcRenderer.on('arcana:prepare-close',async(_event,token)=>{
   let ok=false;try{ok=(await handler())===true;}catch{}
   ipcRenderer.send('arcana:close-result',token,ok);
  });
 }
});
