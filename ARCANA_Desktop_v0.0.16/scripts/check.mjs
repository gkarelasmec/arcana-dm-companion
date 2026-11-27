import {readdirSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const files=[],vueFiles=[]
function walk(d){for(const e of readdirSync(d,{withFileTypes:true})){const p=join(d,e.name);if(e.isDirectory())walk(p);else if(/\.(?:js|cjs|mjs)$/.test(p))files.push(p);else if(p.endsWith('.vue'))vueFiles.push(p)}}
for(const d of ['src','desktop','scripts','tests'])walk(d)
files.push('vite.config.js')
for(const p of files){let r=spawnSync(process.execPath,['--check',p],{encoding:'utf8'});if(r.status!==0){console.error(p,r.stderr);process.exit(1)}}
for(const p of vueFiles){const code=readFileSync(p,'utf8').match(/<script\s+setup[^>]*>([\s\S]*?)<\/script>/)?.[1];if(code){let r=spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});if(r.status!==0){console.error(p,r.stderr);process.exit(1)}}}
const p=JSON.parse(readFileSync('package.json','utf8'))
for(const f of [p.main,'index.html','build/icon.ico','build/icon.png','reference/ARCANA_DM_Prototype_v0.0.14_Hotfix7.html'])if(!existsSync(f))throw Error('Missing '+f)
console.log(`Syntax OK: ${files.length} JS/CJS/MJS files. ${vueFiles.length} Vue SFC files inspected; template compilation requires npm run build.`)
