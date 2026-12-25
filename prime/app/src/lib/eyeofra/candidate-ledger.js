'use strict';
/* SENTINEL PRIME · EYE OF RA
   Append-only candidate ledger. It records every named, interpretable, motif
   and AI candidate searched, then freezes selection before unseen evaluation.
   This prevents a winning rule from being presented without its full search. */
const crypto=require('crypto');
const stable=x=>Array.isArray(x)?`[${x.map(stable).join(',')}]`:x&&typeof x==='object'?`{${Object.keys(x).sort().map(k=>`${JSON.stringify(k)}:${stable(x[k])}`).join(',')}}`:JSON.stringify(x);
const hash=x=>crypto.createHash('sha256').update(stable(x)).digest('hex');
const freeze=x=>Object.freeze(x);
const ORIGINS=new Set(['NAMED_PATTERN','INTERPRETABLE_DNA','UNNAMED_MOTIF','SEQUENCE_MODEL','FOUNDATION_MODEL']);
class CandidateLedger {
  constructor({researchId,openedAt=new Date().toISOString()}={}){if(!researchId||typeof researchId!=='string')throw new TypeError('Eye of Ra candidate ledger requires researchId');this.researchId=researchId;this.openedAt=new Date(openedAt).toISOString();this.entries=new Map();this.events=[];this.selection=null;}
  register({origin,definition,planPolicy,side='BIDIRECTIONAL',createdAt=new Date().toISOString()}){
    if(this.selection)throw new Error('Eye of Ra candidate ledger selection is frozen; no new candidate may enter this research episode');
    if(!ORIGINS.has(origin))throw new TypeError('Eye of Ra candidate ledger origin is invalid');
    if(!definition||typeof definition!=='object'||!planPolicy||typeof planPolicy!=='object')throw new TypeError('Eye of Ra candidate ledger needs immutable definition and planPolicy');
    const body=freeze({origin,definition:freeze({...definition}),planPolicy:freeze({...planPolicy}),side,createdAt:new Date(createdAt).toISOString()});
    const id=`EOR-${hash(body).slice(0,20).toUpperCase()}`;
    if(!this.entries.has(id)){this.entries.set(id,body);this.events.push(freeze({at:body.createdAt,type:'REGISTER',id,origin}));}
    return id;
  }
  recordInSample(id,metrics,{at=new Date().toISOString()}={}){
    if(this.selection)throw new Error('Eye of Ra candidate ledger cannot alter in-sample records after selection freeze');
    if(!this.entries.has(id))throw new Error('Eye of Ra candidate ledger unknown candidate');
    if(!metrics||typeof metrics!=='object')throw new TypeError('Eye of Ra candidate ledger metrics required');
    this.events.push(freeze({at:new Date(at).toISOString(),type:'IN_SAMPLE',id,metrics:freeze({...metrics})}));
  }
  freezeSelection(ids,{at=new Date().toISOString(),selectionRule}={}){
    if(this.selection)throw new Error('Eye of Ra candidate ledger is already frozen');
    if(!Array.isArray(ids)||!ids.length)throw new TypeError('Eye of Ra candidate ledger needs a non-empty selected list');
    const selected=[...new Set(ids)].sort();for(const id of selected)if(!this.entries.has(id))throw new Error(`Eye of Ra candidate ledger cannot select unknown candidate ${id}`);
    if(!selectionRule||typeof selectionRule!=='object')throw new TypeError('Eye of Ra candidate ledger requires a declared selectionRule');
    this.selection=freeze({at:new Date(at).toISOString(),selected:freeze(selected),selectionRule:freeze({...selectionRule})});
    this.events.push(freeze({at:this.selection.at,type:'FREEZE_SELECTION',selected:this.selection.selected,selectionHash:hash(this.selection)}));
    return this.selection;
  }
  recordUnseen(id,metrics,{at=new Date().toISOString()}={}){
    if(!this.selection)throw new Error('Eye of Ra candidate ledger must freeze selection before unseen evaluation');
    if(!this.selection.selected.includes(id))throw new Error('Eye of Ra candidate was not selected before unseen evaluation');
    if(!metrics||typeof metrics!=='object')throw new TypeError('Eye of Ra candidate ledger unseen metrics required');
    this.events.push(freeze({at:new Date(at).toISOString(),type:'UNSEEN',id,metrics:freeze({...metrics})}));
  }
  manifest(){
    const entries=[...this.entries.entries()].map(([id,entry])=>({id,...entry})).sort((a,b)=>a.id.localeCompare(b.id));
    const events=this.events.map(x=>({...x}));const out={version:'EYE_OF_RA_CANDIDATE_LEDGER_v1',researchId:this.researchId,openedAt:this.openedAt,entries,selection:this.selection,events};
    return freeze({...out,hash:hash(out)});
  }
}
module.exports={CandidateLedger,ORIGINS};
