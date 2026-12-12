/* Nocturne-only transactions. Never reads or writes CJ storage. */
(()=>{'use strict';
// The private bonus drill uses only ephemeral memory. It never opens normal saves.
const practiceParams=new URLSearchParams();
const shuttleTrial=practiceParams.get('essai')==='navette';
const lockTrial=practiceParams.get('essai')==='verrouillage';
const waveTrial=practiceParams.get('essai')==='vague';
const armTrial=practiceParams.get('essai')==='bras';
const shortTrial=armTrial||waveTrial||lockTrial||shuttleTrial;
const practice=shortTrial||practiceParams.get('essai')==='bonus';
const practiceMax=practice&&!shortTrial&&practiceParams.get('niveau')==='max';
const practiceStart=practice&&!shortTrial&&practiceParams.get('quartier')==='serres'?1380:0;
const memory=practice?new Map():null;
const storage=practice?{
 getItem:key=>memory.get(key)??null,setItem:(key,val)=>memory.set(key,String(val)),
 removeItem:key=>memory.delete(key),key:index=>[...memory.keys()][index],get length(){return memory.size;}
}:window.localStorage;
const KEY='nocturneRunnerV1Data',LEGACY='nocturneRunnerProfileV1',BACKUP='nocturneRunnerV1LegacyBackup',LOCK='nocturne-runner-v1-write';
const types=['magnet','board','surge','propulsion'];
const vocabulary=Object.freeze([
 ['NÉON','NEON'],['OMBRE','OMBRE'],['NOVA','NOVA'],['ÉCLIPSE','ECLIPSE'],
 ['SERRE','SERRE'],['ORBITE','ORBITE'],['AUBE','AUBE'],['BRUME','BRUME'],
 ['ÉCHO','ECHO'],['BRAISE','BRAISE'],['ÉTHER','ETHER'],['LUEUR','LUEUR']
].map(([label,letters])=>Object.freeze({label,letters})));
function wordFor(index,legacyAt=-1){return vocabulary[index%(index===legacyAt?4:vocabulary.length)];}
let queue=Promise.resolve();
const int=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
function prepare(raw){const d=raw||{};d.wallet=int(d.wallet);d.levels={board:0,magnet:0,propulsion:0,surcharge:0,surge:0,...d.levels};for(const k in d.levels)d.levels[k]=Math.min(5,int(d.levels[k]));d.options={effects:true,quality:'high',music:!raw,musicVolume:.22,...d.options};d.stats={crystals:0,distance:0,jumps:0,dodges:0,waves:0,armSlides:0,cleanGardens:0,...d.stats};d.claimed=Array.isArray(d.claimed)?d.claimed:[];d.word={completed:0,found:[],...d.word};d.word.completed=int(d.word.completed);
if(!Number.isInteger(d.word.legacyAt))d.word.legacyAt=Array.isArray(d.word.found)&&d.word.found.some(v=>v===true)?d.word.completed:-1;
d.word.found=Array.from({length:wordFor(d.word.completed,d.word.legacyAt).letters.length},(_,i)=>d.word.found?.[i]===true);d.ownedPets=Array.isArray(d.ownedPets)?d.ownedPets:['robot'];if(!d.ownedPets.includes('robot'))d.ownedPets.push('robot');d.pet=d.ownedPets.includes(d.pet)?d.pet:'robot';d.unlockedCharacters=Array.isArray(d.unlockedCharacters)?d.unlockedCharacters:['runner'];if((d.economyVersion!==2&&d.word.completed>=4)||d.word.completed>=20){if(!d.unlockedCharacters.includes('nova'))d.unlockedCharacters.push('nova');}d.character=d.unlockedCharacters.includes(d.character)?d.character:'runner';d.economyVersion=2;d.inventory=d.inventory||{};d.loadout=d.loadout||{};for(const t of types){d.inventory[t]=int(d.inventory[t]);d.loadout[t]=Math.min(3,int(d.loadout[t]??3));}d.runs=d.runs||{};d.best=Math.max(int(d.best),int(storage.getItem('nocturneRunnerBest')));d.schema=1;return d;}
function read(){const raw=storage.getItem(KEY);return prepare(raw?JSON.parse(raw):JSON.parse(storage.getItem(LEGACY)||'null'));}
function transaction(fn){const job=queue.catch(()=>{}).then(()=>{if(!navigator.locks?.request)throw Error('Navigateur sans verrou de sauvegarde : utiliser Chrome/Edge avec un serveur local.');return navigator.locks.request(LOCK,async()=>{const old=storage.getItem(KEY);const d=read();if(!old&&!storage.getItem(BACKUP)){storage.setItem(BACKUP,JSON.stringify({profile:storage.getItem(LEGACY),best:storage.getItem('nocturneRunnerBest')}));}const result=fn(d);if(result instanceof Promise)throw Error('Transaction must be synchronous');const json=JSON.stringify(d);storage.setItem(KEY,json);if(storage.getItem(KEY)!==json)throw Error('Sauvegarde non confirmée.');window.dispatchEvent(new CustomEvent('nr-data',{detail:d}));return result;});});queue=job;return job;}
const PREFIX='nocturneRunnerV1Pending:';
function staged(kind,payload,apply){const key=PREFIX+(payload.id||'words')+':'+payload.event,json=JSON.stringify({kind,payload});try{storage.setItem(key,json);}catch(e){return Promise.reject(e);}return transaction(apply).then(result=>{if(storage.getItem(key)===json)storage.removeItem(key);return result;});}
function run(d,id){const r=d.runs[id];if(!r||r.done)throw Error('Course terminée ou inconnue');return r;}
function once(r,event){if(r.events[event])return false;r.events[event]=true;return true;}
const api={KEY,BACKUP,practice,shuttleTrial,lockTrial,waveTrial,armTrial,shortTrial,practiceMax,practiceStart,types,vocabulary,wordFor,read,empty:()=>prepare({}),transaction,flush:()=>queue,ready:null,
 buyCharacter(id){return transaction(d=>{const ch=window.NRCharacters?.find(ch=>ch.id===id);if(!ch||d.unlockedCharacters.includes(id)||!window.NRCharacterEligible(ch,d)||d.wallet<ch.price)return false;d.wallet-=ch.price;d.unlockedCharacters.push(id);d.character=id;return true;});},
 async start(){const id=crypto.randomUUID();await transaction(d=>{if(practice){d.wallet=shortTrial?0:100;d.best=0;for(const t of types){d.inventory[t]=d.loadout[t]=shortTrial?0:3;if(practiceMax)d.levels[t]=5;}}d.runs[id]={events:{},remaining:Object.fromEntries(types.map(t=>[t,Math.min(d.loadout[t],d.inventory[t])])),resurrected:false,earned:0,near:0,done:false};});return id;},
 credit(id,event,amount){return staged('credit',{id,event,amount},d=>{const r=run(d,id);if(!once(r,event))return false;amount=int(amount);d.wallet+=amount;d.stats.crystals+=amount;r.earned+=amount;return true;});},
 pickup(id,event,type){return staged('pickup',{id,event,type},d=>{const r=run(d,id);if(!types.includes(type)||!once(r,event))return false;d.inventory[type]++;return true;});},
 consume(id,event,type){return transaction(d=>{const r=run(d,id);if(!types.includes(type)||r.events[event]||r.remaining[type]<1||d.inventory[type]<1)return false;once(r,event);d.inventory[type]--;r.remaining[type]--;return true;});},
 near(id,event){return staged('near',{id,event},d=>{const r=run(d,id);if(r.near>=10||!once(r,event))return false;r.near++;r.earned++;d.wallet++;d.stats.crystals++;return true;});},
 revive(id){return transaction(d=>{const r=run(d,id);if(r.resurrected||d.wallet<50)return false;r.resurrected=true;d.wallet-=50;return true;});},
 letter(o){return staged('letter',{event:'letter:'+o.wordId+':'+o.slot,o},d=>{if(o.wordId!==d.word.completed||o.slot<0||o.slot>=d.word.found.length||d.word.found[o.slot]||wordFor(d.word.completed,d.word.legacyAt).letters[o.slot]!==o.letter)return null;d.word.found[o.slot]=true;let message='Lettre '+o.letter+' récupérée';if(d.word.found.every(Boolean)){const reward=30+d.word.found.length*5;d.wallet+=reward;d.word.completed++;d.word.found=Array(wordFor(d.word.completed,d.word.legacyAt).letters.length).fill(false);message='Mot complété · +'+reward+' ◈';if(d.word.completed>=20&&!d.unlockedCharacters.includes('nova')){d.unlockedCharacters.push('nova');message+=' · NOVA DÉBLOQUÉE';}}return message;});},
 finish(id,distance,stats){return transaction(d=>{const r=d.runs[id];if(!r||r.done)return false;r.done=true;r.completedAt=Date.now();const closed=Object.keys(d.runs).filter(k=>d.runs[k].done).sort((a,b)=>(d.runs[b].completedAt||0)-(d.runs[a].completedAt||0));for(const old of closed.slice(10))delete d.runs[old];d.best=Math.max(d.best,int(distance));d.stats.distance=Math.max(d.stats.distance,int(distance));d.stats.jumps+=int(stats.jumps);d.stats.dodges+=int(stats.dodges);d.stats.waves+=int(stats.waves);d.stats.armSlides+=int(stats.armSlides);d.stats.cleanGardens+=int(stats.cleanGardens);return true;});}
};window.NRStore=api;api.ready=transaction(()=>true).then(async()=>{if(practice)return;const pending=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key.startsWith(PREFIX))pending.push(JSON.parse(storage.getItem(key)));}for(const item of pending){const p=item.payload;if(p.id&&!read().runs[p.id])continue;if(p.id&&read().runs[p.id].done){storage.removeItem(PREFIX+p.id+':'+p.event);continue;}if(item.kind==='credit')await api.credit(p.id,p.event,p.amount);else if(item.kind==='pickup')await api.pickup(p.id,p.event,p.type);else if(item.kind==='near')await api.near(p.id,p.event);else if(item.kind==='letter')await api.letter(p.o);}});api.ready.catch(e=>window.dispatchEvent(new CustomEvent('nr-store-error',{detail:e.message})));window.addEventListener('storage',e=>{if(e.key===KEY)try{window.dispatchEvent(new CustomEvent('nr-data',{detail:read()}));}catch{}});
})();
