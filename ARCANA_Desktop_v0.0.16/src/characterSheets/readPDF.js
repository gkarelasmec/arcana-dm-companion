export const pdfKeys={name:['charactername','charname','character','pcname','namecharacter','charactername1','charactername2'],species:['species','race','ancestry','characterspecies','characterrace'],cls:['class','classlevel','classandlevel','characterclass','class1','classlevel1'],subclass:['subclass','charactersubclass','subclass1','archetype'],level:['level','characterlevel','charlevel','level1'],background:['background','characterbackground'],alignment:['alignment','characteralignment']};
const normalizePDFKey=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
function bytesText(bytes){if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes.slice(2));if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes.slice(2));return new TextDecoder('windows-1252').decode(bytes)}
function pdfValueAt(str,at){while(/\s/.test(str[at]||'')&&at<str.length)at++;if(str[at]==='('){let b=[],depth=1,i=at+1;for(;i<str.length&&depth;i++){let c=str[i];if(c==='\\'){let n=str[++i];if(/[0-7]/.test(n||'')){let o=n;for(let j=0;j<2&&/[0-7]/.test(str[i+1]||'');j++)o+=str[++i];b.push(parseInt(o,8));}else if(n==='\r'||n==='\n'){if(n==='\r'&&str[i+1]==='\n')i++;}else b.push(({n:10,r:13,t:9,b:8,f:12}[n]??(n||'').charCodeAt(0))&255)}else if(c==='('){depth++;b.push(40)}else if(c===')'){if(--depth)b.push(41)}else b.push(c.charCodeAt(0)&255)}return {value:bytesText(Uint8Array.from(b)),bytes:Uint8Array.from(b),end:i}}if(str[at]==='<'&&str[at+1]!=='<'){let end=str.indexOf('>',at+1);if(end<0)return null;let h=str.slice(at+1,end).replace(/\s/g,'');if(!/^[0-9a-f]*$/i.test(h))return null;if(h.length%2)h+='0';return {value:bytesText(Uint8Array.from(h.match(/../g)||[],x=>parseInt(x,16))),bytes:Uint8Array.from(h.match(/../g)||[],x=>parseInt(x,16)),end:end+1}}if(str[at]==='/'){let m=str.slice(at+1).match(/^[^\s\[\]()<>/]+/);if(m)return{value:m[0].replace(/#([\da-f]{2})/ig,(_,h)=>String.fromCharCode(parseInt(h,16))),end:at+1+m[0].length}}return null}
const pdfLatin=bytes=>{let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return s};
function cleanSheet(out){for(let k of Object.keys(out)){let v=String(out[k]).replace(/\u0000/g,'').replace(/\s+/g,' ').trim();if(!v||v.length>150||/^(character name|name|species|race|class(?: & level)?|subclass|level|background|alignment|undefined|off)$/i.test(v))delete out[k];else out[k]=v}if(out.cls){let m=out.cls.match(/^(.*?)\s*(?:\bLevel\s*|\s)(\d{1,2})$/i);if(m&&m[1].trim()&&+m[2]>=1&&+m[2]<=20){out.cls=m[1].trim();out.level ||= m[2]}}if(out.level){let n=String(out.level).match(/^(?:level\s*)?(\d{1,2})$/i);if(n&&+n[1]>=1&&+n[1]<=20)out.level=n[1];else delete out.level}return out}
export function sheetFromText(txt){let out={},labels={name:'(?:character\\s*name|char\\s*name)',species:'(?:species|race|ancestry)',cls:'(?:class\\s*(?:&|and|/)\\s*level|class)',subclass:'subclass',level:'(?:character\\s*level|level)',background:'background',alignment:'alignment'};let lines=txt.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);for(const [key,label] of Object.entries(labels)){for(let i=0;i<lines.length;i++){let line=lines[i],m=line.match(new RegExp('^'+label+'\\s*[:=–—]\\s*(.{1,100})$','i'));if(m){out[key]=m[1];break}}}return cleanSheet(out)}
export async function parsePDFBetter(file,magic23=null,{includeBackstory=false}={}){if(file.size>64*1024*1024)throw Error("PDF exceeds 64 MiB. Attach it and enter fields manually.");let bytes=new Uint8Array(await file.arrayBuffer());if(!pdfLatin(bytes.subarray(0,1024)).includes("%PDF-"))throw Error("Invalid PDF header");let raw=pdfLatin(bytes),objects=[],streamTexts=[],sheetStreams=new Map(),expandedTotal=0;let re=/(\d+)\s+(\d+)\s+obj\b/g,m;while((m=re.exec(raw))){let from=re.lastIndex,end=raw.indexOf('endobj',from);if(end<0)break;let obj=raw.slice(from,end);let sm=/\bstream(?:\r\n|\n|\r)/.exec(obj);if(sm){let start=from+sm.index+sm[0].length,header=obj.slice(0,sm.index),len=header.match(/\/Length\s+(\d+)\b(?!\s+\d+\s+R)/);let stop=len?start+Number(len[1]):raw.indexOf('endstream',start);if(stop>start&&stop<=bytes.length){let b=bytes.subarray(start,stop);if(!len){while(b.length&&[10,13].includes(b[b.length-1]))b=b.subarray(0,-1)}let decoded=null;try{if(/\/Subtype\s*\/Image\b/.test(header)){}else if(/\/FlateDecode\b/.test(header)){let reader=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(),parts=[],total=0;try{while(true){let {done,value}=await reader.read();if(done)break;total+=value.length;if(total>16*1024*1024||expandedTotal+total>64*1024*1024)throw Error('PDF expansion limit');parts.push(value)}}finally{await reader.cancel().catch(()=>{})}decoded=pdfLatin(new Uint8Array(await new Blob(parts).arrayBuffer()));expandedTotal+=total}else if(!/\/Filter\b/.test(header))decoded=pdfLatin(b)}catch{}if(decoded!==null){sheetStreams.set(+m[1],decoded);if(/\/Type\s*\/ObjStm\b/.test(header)){let first=Number(header.match(/\/First\s+(\d+)/)?.[1]),n=Number(header.match(/\/N\s+(\d+)/)?.[1]);if(Number.isSafeInteger(first)&&first>=0&&first<=decoded.length&&Number.isSafeInteger(n)&&n>0&&n<=50000){let ix=decoded.slice(0,first).trim().split(/\s+/).map(Number);for(let j=0;j<n&&j*2+1<ix.length;j++){let a=first+ix[j*2+1],z=j===n-1?decoded.length:first+ix[(j+1)*2+1];objects.push({id:ix[j*2],str:decoded.slice(a,z)})}}}else if(/\bBT\b/.test(decoded)&&!/\/Subtype\s*\/Image\b/.test(header))streamTexts.push(decoded)}let es=raw.indexOf('endstream',stop);if(es>=0){let eo=raw.indexOf('endobj',es);if(eo>=0)end=eo}}obj=header}objects.push({id:+m[1],str:obj});re.lastIndex=end+6}
let byId=new Map(objects.map(o=>[o.id,o.str])),out={};for(let {str} of objects){if(!/\/FT\s*\/(?:Tx|Ch)\b|\/Subtype\s*\/Widget\b/.test(str))continue;let t=keyVal(str,'T')||keyVal(str,'TU');if(!t)continue;if(magic23){let val=keyVal(str,'V');if(val===undefined){let indirect=str.match(/\/V\s+(\d+)\s+\d+\s+R\b/);if(indirect){let v=byId.get(+indirect[1])||'';val=pdfValueAt(v,0)?.value??v.trim().match(/^\d+$/)?.[0]}else val=str.match(/\/V\s+(\d+)\s*(?=\/|>>|$)/)?.[1];}if(val!==undefined)(magic23.fields??=[]).push([t,val]);}let norm=normalizePDFKey(t.split('.').at(-1));let k=Object.keys(pdfKeys).find(k=>pdfKeys[k].includes(norm));if(!k)continue;let v=keyVal(str,'V');if(v===undefined){let ref=str.match(/\/V\s+(\d+)\s+\d+\s+R/);if(ref)v=pdfValueAt(byId.get(+ref[1])||'',0)?.value}if(v&&!out[k])out[k]=v}
// Flattened PDFTron-style 2024 sheet profile: resolve page-local Form XObjects, never adjacent labels.
const official = readOfficialSheet2024(byId);
const backstory = includeBackstory ? readNamedBackstory(byId) : '';
if (official !== null && !magic23) return backstory ? { ...official, backstory } : official;
let flattened=flatSheet11(byId,sheetStreams,magic23);const identity=official ?? {...flattened,...cleanSheet(out)};return backstory?{...identity,backstory}:identity}
function flatSheet11(objects,streams,magic23=null){
 const ref=(str,key)=>Number((str||'').match(new RegExp('/'+key+'\\s+(\\d+)\\s+\\d+\\s+R\\b'))?.[1]);
 const obj=(str,key)=>objects.get(ref(str,key))||'';
 const pages=[...objects.values()].filter(x=>/\/Type\s*\/Page\b/.test(x)&&/\/MediaBox\s*\[\s*0\s+0\s+603\s+774\s*\]/.test(x));
 const getForms=page=>{let res=obj(page,'Resources'),xs=obj(res,'XObject'),contents=page.match(/\/Contents\s*\[([^\]]*)\]/)?.[1]||'',forms=[];for(let m of contents.matchAll(/(\d+)\s+\d+\s+R/g)){let stream=streams.get(+m[1])||'',pos=stream.match(/^\s*q\s+q\s+1\s+0\s+0\s+1\s+([\d.]+)\s+([\d.]+)\s+cm\s+\/(Fm\d+)\s+Do\s+Q\s+Q\s*$/);if(!pos)continue;let id=ref(xs,pos[3]),header=objects.get(id)||'',body=streams.get(id)||'';if(!/\/Subtype\s*\/Form\b/.test(header)||!/\/FormType\s+1\b/.test(header))continue;let box=header.match(/\/BBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);if(!box)continue;forms.push({x:+pos[1],y:+pos[2],w:+box[1],h:+box[2],header,body})}return forms};
 const find=(forms,x,y,w,h)=>{let f=forms.filter(f=>f.x===x&&f.y===y&&f.w===w&&f.h===h);return f.length===1?f[0]:null};
 const read=f=>{if(!f)return undefined;let m=f.body.match(/\/F0\s+[\d.]+\s+Tf\s*/);if(!m)return undefined;let t=pdfValueAt(f.body,m.index+m[0].length);if(!t?.bytes||!/^\s*Tj\s+ET\b/.test(f.body.slice(t.end)))return undefined;if(!t.bytes.length)return '';let font=obj(obj(obj(f.header,'Resources'),'Font'),'F0');if(!/\/Encoding\s*\/Identity-H\b/.test(font)||t.bytes.length%2)return undefined;let cmap=streams.get(ref(font,'ToUnicode'))||'',map=new Map();for(let block of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))for(let pair of block[1].matchAll(/<([0-9a-f]{4})>\s*<([0-9a-f]{4})>/gi))map.set(parseInt(pair[1],16),String.fromCharCode(parseInt(pair[2],16)));let v='';for(let i=0;i<t.bytes.length;i+=2){let c=map.get(t.bytes[i]*256+t.bytes[i+1]);if(c===undefined)return undefined;v+=c}return v.trim()};
 let profiles=pages.map(getForms);if(magic23){let pages2=profiles.filter(fs=>fs.some(f=>f.x===41&&f.y===581&&f.w===110&&f.h===16)&&fs.some(f=>f.x===17&&f.y===581&&f.w===21&&f.h===16));if(pages2.length===1){let fs=pages2[0];magic23.spells=fs.filter(f=>f.x===41&&f.w===110&&f.h===16&&f.y<=581&&f.y>=10).sort((a,b)=>b.y-a.y).map(f=>{let near=(x,w)=>fs.filter(a=>Math.abs(a.x-x)<=1&&a.w===w&&Math.abs(a.y-f.y)<=2);let val=(x,w)=>{let a=near(x,w);return a.length===1?read(a[0]):undefined};let name=read(f),lv=val(17,21);return {name,level:lv===''||lv===undefined?null:Number(lv),time:val(155,31)||'',range:val(188,41)||'',notes:''}}).filter(x=>x.name&&Number.isInteger(x.level)&&x.level>=0&&x.level<=9);magic23.profile='2024 flattened character sheet';magic23.flatSlots25=[];for(let level=1;level<=9;level++){let col=Math.floor((level-1)/3),row=(level-1)%3,x=[181,269,348][col],y=677-14*row;let candidates=fs.filter(f=>Math.abs(f.y-y)<=5&&f.x>=x-3&&f.x+f.w<=x+18&&f.h>=8&&f.h<=20).map(read).filter(v=>/^\d{1,2}$/.test(v||''));if(candidates.length===1&&+candidates[0]>0)magic23.flatSlots25.push({kind:'Spell',level,total:+candidates[0],used:null});}}let page1=profiles.find(fs=>fs.some(f=>f.x===25&&f.y===744&&f.w===224));if(page1){let speed=read(find(page1,339,629,37,17));if(/^\d+$/.test(speed||''))magic23.speed=+speed;}}let matches=profiles.filter(f=>find(f,25,744,224,14)&&find(f,25,723,224,13)&&find(f,24,700,224,14)&&find(f,262,728,28,17));if(matches.length!==1)return {};let f=matches[0],name=read(find(f,25,744,224,14)),row=read(find(f,25,723,224,13)),speciesRow=read(find(f,24,700,224,14)),level=read(find(f,262,728,28,17));let result={name,level};
 // The two combined boxes lack a physical divider. Split only recognized class/species boundaries.
 const classes='Artificer|Barbarian|Bard|Blood Hunter|Cleric|Druid|Fighter|Monk|Paladin|Ranger|Rogue|Sorcerer|Warlock|Wizard';
 let c=row?.match(new RegExp('^(.+?)\\s+('+classes+')$','i'));if(c){result.background=c[1];result.cls=c[2]}else if(row&&new RegExp('^(?:'+classes+')$','i').test(row)){result.cls=row;result.background=''}
 const species='Aasimar|Dragonborn|Dwarf|Elf|Gnome|Goliath|Halfling|Human|Orc|Tiefling|Half-Elf|Half-Orc|Wood Elf|High Elf|Drow';if(speciesRow&&new RegExp('^(?:'+species+')$','i').test(speciesRow)){result.species=speciesRow;result.subclass=''}
 let alignment=profiles.filter(x=>x!==f).map(x=>find(x,413,471,174,17)).filter(Boolean);if(alignment.length===1){let val=read(alignment[0]);if(val===''||/^(?:(?:Lawful|Neutral|Chaotic) (?:Good|Neutral|Evil)|True Neutral|Neutral|Unaligned)$/i.test(val||''))result.alignment=val}
 let clean=cleanSheet(Object.fromEntries(Object.entries(result).filter(([k,v])=>v!==undefined&&v!=='')));for(let [k,v] of Object.entries(result))if(v==='')clean[k]='';return clean;
}

// Generic widget names are specific to the official editable 2024 PDF.
// Verify their geometry before mapping them to character properties.
const official2024Fields = {
  Text1: ['name', 26.18, 743.49],
  Text6: ['background', 25.09, 722.76],
  Text7: ['cls', 148.36, 722.76],
  Text8: ['species', 24.65, 701.38],
  Text9: ['subclass', 148.36, 700.73],
  Text11: ['level', 262.26, 726.91],
  Text100: ['alignment', 413.02, 469.24],
};

function keyVal(object, key) {
  const index = keyIndex(object, key);
  return index >= 0 ? pdfValueAt(object, index)?.value : undefined;
}

function keyIndex(object, key) {
  const match = new RegExp('/' + key + '\\b\\s*').exec(object);
  return match ? match.index + match[0].length : -1;
}

function inheritedFieldValue(widget, key, objects) {
  const seen = new Set();
  let object = widget;
  while (object && !seen.has(object)) {
    seen.add(object);
    const index = keyIndex(object, key);
    if (index >= 0) {
      const raw = object.slice(index);
      const indirect = raw.match(/^(\d+)\s+\d+\s+R\b/);
      return indirect ? pdfValueAt(objects.get(Number(indirect[1])) || '', 0)?.value
        : pdfValueAt(object, index)?.value ?? raw.match(/^\d+(?=\s*(?:\/|>>|$))/)?.[0];
    }
    const parent = object.match(/\/Parent\s+(\d+)\s+\d+\s+R\b/);
    object = parent && objects.get(Number(parent[1]));
  }
}

function readNamedBackstory(objects) {
  const found = new Set();
  for (const object of objects.values()) {
    if (!/\/FT\s*\/Tx\b|\/Subtype\s*\/Widget\b/.test(object)) continue;
    const name = inheritedFieldValue(object, 'T', objects);
    if (!['backstory', 'characterbackstory'].includes(normalizePDFKey((name || '').split('.').at(-1)))) continue;
    const value = inheritedFieldValue(object, 'V', objects)?.replace(/\u0000/g, '').trim();
    if (value && value.length <= 300000) found.add(value);
  }
  return found.size === 1 ? [...found][0] : '';
}

function readOfficialSheet2024(objects) {
  const values = {};
  const matched = new Set();
  for (const object of objects.values()) {
    if (!/\/Subtype\s*\/Widget\b/.test(object)) continue;
    const name = inheritedFieldValue(object, 'T', objects);
    if (!Object.hasOwn(official2024Fields, name)) continue;
    const [field, x, y] = official2024Fields[name];
    const coordinates = object.match(/\/Rect\s*\[\s*([\d.]+)\s+([\d.]+)/);
    if (!coordinates || Math.abs(Number(coordinates[1]) - x) > 0.5 ||
        Math.abs(Number(coordinates[2]) - y) > 0.5) continue;
    if (matched.has(field)) return null;
    matched.add(field);
    const value = inheritedFieldValue(object, 'V', objects);
    if (value?.trim()) values[field] = value;
  }
  return matched.size === Object.keys(official2024Fields).length ? cleanSheet(values) : null;
}
