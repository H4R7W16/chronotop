import { createStore } from 'zustand/vanilla';
import { BURG_MODULE, BURG_VERSION, materials, levelLabels, type PilotLevel } from '../content/burgPilot.js';
export interface Evidence { claim: string; reference: string; status: string; limit: string }
export interface Investigation { lastVisited?: number; step: number; hypothesis: string; evidence: Evidence[]; comparison: string; draft: string; revision: string; reason: string; transfer: string; checks: boolean[]; feedbackSeen: boolean }
export const emptyInvestigation = (): Investigation => ({step:0,hypothesis:'',evidence:Array.from({length:3},()=>({claim:'',reference:'',status:'',limit:''})),comparison:'',draft:'',revision:'',reason:'',transfer:'',checks:[false,false,false,false,false],feedbackSeen:false});
const PREFIX='chronotop.investigation.v1:';
export const investigationKey = (mode:'demo'|'server', userId:string|undefined, level:PilotLevel) => PREFIX+JSON.stringify([mode,mode==='demo'?'local':userId??'anonymous',BURG_MODULE,'burg',level]);
type StorageAccess = Pick<Storage,'length'|'key'|'getItem'|'setItem'>;
interface State { records: Record<string,Investigation>; storageAvailable:boolean; update:(key:string, patch:Partial<Investigation>)=>void }
function valid(value: unknown): value is Investigation {
  if(!value || typeof value!=='object')return false;
  const v=value as Investigation;
  return (v.lastVisited === undefined || (Number.isFinite(v.lastVisited) && v.lastVisited >= 0)) && Number.isInteger(v.step)&&v.step>=0&&v.step<=4
    && ['hypothesis','comparison','draft','revision','reason','transfer'].every(k=>typeof v[k as keyof Investigation]==='string')
    && typeof v.feedbackSeen==='boolean' && Array.isArray(v.checks)&&v.checks.length===5&&v.checks.every(x=>typeof x==='boolean')
    && Array.isArray(v.evidence)&&v.evidence.length===3&&v.evidence.every(e=>e&&['claim','reference','status','limit'].every(k=>typeof e[k as keyof Evidence]==='string'));
}
export function createInvestigationStore(getStorage:()=>StorageAccess) {
  const records: Record<string,Investigation>={}; let storageAvailable=true;
  try {const storage=getStorage(); for(let i=0;i<storage.length;i++){
    const key=storage.key(i);if(!key?.startsWith(PREFIX))continue;
    try {const value:unknown=JSON.parse(storage.getItem(key)??'null');if(!valid(value))throw Error('Invalid');records[key]=value;}catch{storageAvailable=false;}
  }}catch{storageAvailable=false;}
  const unsaved=new Set<string>();
  return createStore<State>((set,get)=>({records,storageAvailable,update:(key,patch)=>{
    const base=get().records[key]??emptyInvestigation();
    let latest=base; let saved=true;
    try {
      const raw=getStorage().getItem(key);
      if(raw&&!unsaved.has(key)) {
        const stored:unknown=JSON.parse(raw);
        if(valid(stored)) latest=stored; else saved=false;
      }
    } catch { saved=false; }
    // Ein älterer Tab darf durch Navigation keine neueren Texte zurücksetzen.
    // Auch bei Belegzeilen/Checkboxen nur tatsächlich bearbeitete Felder anwenden.
    const value:Investigation={...latest,...patch,lastVisited:Math.max(Date.now(),latest.lastVisited??0,...Object.values(get().records).map(r=>r.lastVisited??0))+1};
    if(patch.evidence) value.evidence=patch.evidence.map((row,i)=>Object.fromEntries(
      (['claim','reference','status','limit'] as const).map(field=>[field,row[field]===base.evidence[i]?.[field]?(latest.evidence[i]?.[field]??row[field]):row[field]])
    ) as unknown as Evidence);
    if(patch.checks) value.checks=patch.checks.map((check,i)=>check===base.checks[i]?latest.checks[i]:check);
    try{getStorage().setItem(key,JSON.stringify(value));unsaved.delete(key);}catch{saved=false;unsaved.add(key);}
    set(s=>({records:{...s.records,[key]:value},storageAvailable:s.storageAvailable&&saved}));
  }}));
}
export const investigationStore=createInvestigationStore(()=>window.localStorage);
export function exportInvestigation(v:Investigation,level:PilotLevel):string {
  const sections=[
    '# Burg oder Burggarten?', levelLabels[level]+' · Materialfassung '+BURG_VERSION,
    'Arbeitsstand; Selbstprüfung ist keine fachliche Bewertung. Exportiert: '+new Date().toISOString(),
    '## Erste Vermutung',v.hypothesis,
    '## Belegnotizen',...v.evidence.map((e,i)=>'### Beleg '+(i+1)+'\nAussage: '+e.claim+'\n\nFundstelle: '+e.reference+'\n\nEinordnung: '+e.status+'\n\nGrenze: '+e.limit),
    '## Abwägung',v.comparison,'## Erster Kartentext',v.draft,'## Überarbeiteter Kartentext',v.revision,
    '## Begründung der Änderung',v.reason,'## Transfer',v.transfer,
    '## Materialnachweise',...materials.map(m=>m.id+' – '+m.citation+'\n\n'+m.url+'\n\n'+m.status),
  ]; return sections.join('\n\n')+'\n';
}
