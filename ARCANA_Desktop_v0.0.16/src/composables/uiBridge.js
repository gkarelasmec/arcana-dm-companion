import {createApp,reactive} from 'vue'
import TurnTracker from '../components/TurnTracker.vue'
import TurnResources from '../components/TurnResources.vue'
import SpellResources from '../components/SpellResources.vue'
import Spellbook from '../components/Spellbook.vue'
import AudioMiniPlayer from '../components/AudioMiniPlayer.vue'
import LiveNavigation from '../components/LiveNavigation.vue'
import LiveSessionHeader from '../components/LiveSessionHeader.vue'
import LiveContextPanel from '../components/LiveContextPanel.vue'
import LiveWorkArea from '../components/live/LiveWorkArea.vue'
import LiveFooter from '../components/live/LiveFooter.vue'
import PreparationNavigation from '../components/PreparationNavigation.vue'
import MemberCharacterSheet from '../components/MemberCharacterSheet.vue'
import MapToolButtons from '../components/MapToolButtons.vue'
import PartyConnections from '../components/connections/PartyConnections.vue'
const components={connections:PartyConnections,membersheet:MemberCharacterSheet,prepnav:PreparationNavigation,maptools:MapToolButtons,tracker:TurnTracker,economy:TurnResources,magic:SpellResources,spellbook:Spellbook,audio:AudioMiniPlayer,nav:LiveNavigation,liveHeader:LiveSessionHeader,liveContext:LiveContextPanel,liveWork:LiveWorkArea,liveFooter:LiveFooter}
// Each host has a single owner. The legacy domain engine is still the source of truth.
// Delegated data-tool18 buttons keep all existing journal, undo and persistence rules.
export function createUIBridge(){
 const mounts=new Map(); let dispatch=()=>{}, observer=null, scheduled=false
 function flush(){
  scheduled=false
  for(const [el,entry] of mounts){if(!el.isConnected||el.dataset.vueIsland!==entry.kind){entry.app.unmount();mounts.delete(el)}}
  for(const el of document.querySelectorAll('[data-vue-island]')){
   const kind=el.dataset.vueIsland,raw=el.dataset.vueModel||'{}';if(!components[kind])continue
   let entry=mounts.get(el);if(entry?.raw===raw)continue
   let data;try{data=JSON.parse(raw)}catch(e){console.error('ARCANA Vue projection',e);continue}
   if(entry){Object.assign(entry.model,data);entry.raw=raw;continue}
   const model=reactive(data),component=components[kind],props={model};if(component.props&&'dispatch' in component.props)props.dispatch=(...args)=>dispatch(...args);const app=createApp(component,props)
   app.mount(el);mounts.set(el,{kind,raw,app,model})
  }
 }
 function schedule(){if(!scheduled){scheduled=true;queueMicrotask(flush)}}
 function start(handler){dispatch=handler;observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-vue-island','data-vue-model']});flush()}
 function stop(){observer?.disconnect();for(const entry of mounts.values())entry.app.unmount();mounts.clear()}
 return {start,flush,stop}
}
