const path=require('node:path');
// Resolve only bundled resources; never resolve arbitrary paths from renderer requests.
function bundledPath(root,input){
 let u;try{u=new URL(input);}catch{return null;}
 if(u.protocol!=='arcana:'||u.hostname!=='app'||u.port||u.username||u.password)return null;
 let decoded;try{decoded=decodeURIComponent(u.pathname);}catch{return null;}
 if(decoded.includes('\\')||decoded.includes('\0')||decoded.split('/').some(s=>s==='..'||s.includes(':')))return null;
 const absolute=path.resolve(root,'.'+(decoded==='/'?'/index.html':decoded));
 const rel=path.relative(root,absolute);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))return null;
 return absolute;
}
module.exports={bundledPath};
