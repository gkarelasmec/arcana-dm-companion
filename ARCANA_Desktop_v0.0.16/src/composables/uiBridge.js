import {reactive} from 'vue'
import {mountInRoot} from '../designSystem.js'
import AttachmentProgress from '../components/AttachmentProgress.vue'
import AdvancementField from '../components/AdvancementField.vue'
import WeekdayField from '../components/WeekdayField.vue'
import ScheduleField from '../components/ScheduleField.vue'
import SessionZeroReportPreview from '../components/SessionZeroReportPreview.vue'
import CampaignCoverField from '../components/CampaignCoverField.vue'
import ContentBoundaries from '../components/ContentBoundaries.vue'
import TurnTracker from '../components/TurnTracker.vue'
import TurnResources from '../components/TurnResources.vue'
import SpellResources from '../components/SpellResources.vue'
import Spellbook from '../components/Spellbook.vue'
import AudioMiniPlayer from '../components/AudioMiniPlayer.vue'
import LiveNavigation from '../components/LiveNavigation.vue'
import PreparationNavigation from '../components/PreparationNavigation.vue'
import LegacyCharacterDetails from '../components/LegacyCharacterDetails.vue'
import { defineAsyncComponent } from 'vue'
import StoryRecordActions from '../components/StoryRecordActions.vue'
import RelationshipPortrait from '../components/RelationshipPortrait.vue'
import RelationshipEditor from '../components/RelationshipEditor.vue'
import MemberCharacterSheet from '../components/MemberCharacterSheet.vue'
import MapToolButtons from '../components/MapToolButtons.vue'
const WritingStudio=defineAsyncComponent(() => import('../components/WritingStudio.vue'))
const components={attachmentProgress:AttachmentProgress,relationshipEditor:RelationshipEditor,relationshipPortrait:RelationshipPortrait,storyRecord:StoryRecordActions,writingStudio:WritingStudio,advancement:AdvancementField,worldField:AdvancementField,weekdays:WeekdayField,schedule:ScheduleField,reportPreview:SessionZeroReportPreview,cover:CampaignCoverField,boundaries:ContentBoundaries,membersheet:MemberCharacterSheet,characterdetails:LegacyCharacterDetails,prepnav:PreparationNavigation,maptools:MapToolButtons,tracker:TurnTracker,economy:TurnResources,magic:SpellResources,spellbook:Spellbook,audio:AudioMiniPlayer,nav:LiveNavigation}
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
   const model=reactive(data);const app=mountInRoot(components[kind],{model,dispatch:(...args)=>el.isConnected&&dispatch(...args)},el)
   mounts.set(el,{kind,raw,app,model})
  }
 }
 function schedule(){if(!scheduled){scheduled=true;queueMicrotask(flush)}}
 function start(handler){dispatch=handler;observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-vue-island','data-vue-model']});flush()}
 function stop(){observer?.disconnect();for(const entry of mounts.values())entry.app.unmount();mounts.clear()}
 return {start,flush,stop,dispatch:(...args)=>dispatch(...args)}
}
