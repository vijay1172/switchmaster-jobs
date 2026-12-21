import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {SKILLS,ALIASES} from './job-skills.mjs';
const india=/\bindia\b|\bbengaluru\b|\bbangalore\b|\bhyderabad\b|\bgurugram\b|\bgurgaon\b|\bnoida\b|\bmumbai\b|\bpune\b|\bchennai\b|\bkolkata\b|\bahmedabad\b|\bdelhi\b|\bkochi\b|\bcoimbatore\b|\bvisakhapatnam\b|\bjaipur\b|\btrivandrum\b|\bthiruvananthapuram\b|\bindore\b|\bchandigarh\b|\bvadodara\b/i;
const tech=/software|developer|forward deployed engineer|cloud operations engineer|database reliability engineer|backend|back[- ]end|frontend|front[- ]end|full[- ]stack|platform engineer|data engineer|machine learning|\bml engineer|\bai engineer|devops|site reliability|\bsre\b|quality engineer|\bqa\b|test engineer|test automation|security engineer|embedded|mobile engineer|android|ios engineer|cloud engineer|infrastructure engineer|\bsde\b|\bsdet\b|programmer|application engineer|data scientist|research engineer|systems engineer/i;
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const patterns=SKILLS.filter(s=>!['C','R','Go','Git','HTML','CSS','HTTP','SQL','Java','React','CAN','BLE','IAM','MCP','RAG','SRE','TDD','BDD','ETL','DLP','SIEM','SAST','DAST','F#','ML','Artificial Intelligence'].includes(s)).map(s=>[s,new RegExp('(?:^|[^\\w])(?:'+[s,...ALIASES[s]||[]].map(escapeRegex).join('|')+')(?![\\w])','i')]);
export function extractSkills(text) {
 const list=patterns.filter(([,re])=>re.test(text)).map(([s])=>s);
 for(const s of ['C','R','Go','Git','HTML','CSS','HTTP','SQL','Java','React']) {
  const re=s==='Go'?/\bGolang\b|\bGo\b(?=\s*[,;/)]|\s+programming)/:s==='React'?/\bReact(?:JS|\.js)?\b(?!\s+Native)/i:s==='C'?/\bC\b(?![+#])(?=\s*[,;/)]|\s+programming)/:s==='R'?/\bR\b(?=\s*[,;/)]|\s+programming)/:new RegExp('\\b'+s+'\\b','i');
  if(re.test(text))list.push(s);
 }
 for(const s of ['BLE','IAM','MCP','RAG','SRE','TDD','BDD','ETL','DLP','SIEM','SAST','DAST','F#'])if(new RegExp('(?:^|[^\\w])'+escapeRegex(s)+'(?![\\w])').test(text))list.push(s);
 if(/\bCAN bus\b|\bController Area Network\b/i.test(text))list.push('CAN');
 if(/\bartificial intelligence\b/i.test(text))list.push('Artificial Intelligence');
 return [...new Set(list)].sort();
}
export const plain=s=>String(s||'').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|quot|#39|#x27);/gi,' ').replace(/\s+/g,' ').slice(0,80000);
export function extractExperience(text) {
 const values=[];
 const re=/\b(\d{1,2})(?:\s*(?:[-–—]|to)\s*(\d{1,2}))?\s*(\+|or more)?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:relevant\s+|professional\s+|hands[- ]on\s+|industry\s+|work\s+|software\s+|technical\s+|engineering\s+|commercial\s+|full[- ]time\s+){0,4}(?:experience|exp\b)/gi;
 for(const m of text.matchAll(re)){const min=+m[1],max=m[2]?+m[2]:null;if(min<=40&&(max===null||max>=min&&max<=40))values.push({minYears:min,maxYears:max});}
 // Requirements may mix unrelated skill-specific durations. Prefer the largest explicit minimum; never invent one.
 return values.sort((a,b)=>b.minYears-a.minYears)[0]||{minYears:null,maxYears:null};
}
function roles(title){
 const t=title.toLowerCase(),out=[];
 for(const [r,re] of [['Backend',/backend|back[- ]end|\bapi\b/],['Frontend',/frontend|front[- ]end|ui engineer/],['Full stack',/full[- ]stack/],['Mobile',/mobile|android|ios|flutter/],['AI / ML',/machine learning|\bai\b|\bml\b|data scientist|research engineer/],['Data engineering',/data engineer|analytics engineer|data platform/],['DevOps / SRE',/devops|sre|site reliability|cloud engineer|infrastructure/],['QA / Testing',/\bqa\b|test|quality|sdet/],['Security',/security/],['Embedded',/embedded|firmware/]])if(re.test(t))out.push(r);
 return out.length?out:['Software engineering'];
}
function officialURL(s,value) {
 try{const u=new URL(value); const hosts={greenhouse:['boards.greenhouse.io','job-boards.greenhouse.io'],lever:['jobs.lever.co','jobs.eu.lever.co'],ashby:['jobs.ashbyhq.com']};
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 if(s.provider==='greenhouse'&&s.careerHost===u.hostname&&(/^\d+$/.test(u.searchParams.get('gh_jid')||''))&&(u.pathname===s.careerPath||s.board==='rubrik'&&/^\/company\/careers\/departments\/job\.\d+$/.test(u.pathname))){const id=u.searchParams.get('gh_jid');u.search='?gh_jid='+id;u.hash='';return u.href;}
 if(!hosts[s.provider].includes(u.hostname)||u.pathname.split('/')[1].toLowerCase()!==s.board.toLowerCase())return null;
 u.search='';u.hash='';return u.href;
 }catch{return null;}
}
export function normalize(s,r,now) {
 const title=plain(r.title??r.text).slice(0,200),loc=plain(s.provider==='greenhouse'?r.location?.name:s.provider==='lever'?r.categories?.location:[r.location,...(r.secondaryLocations||[]).map(l=>l.location)].filter(Boolean).join('; ')).slice(0,300);
 if(!title||!india.test(loc)||!tech.test(title)||/\b(manager|director|vp|vice president|head of|recruiter|sales|account executive)\b/i.test(title))return null;
 const url=officialURL(s,r.absolute_url??r.hostedUrl??r.jobUrl); if(!url)return null;
 const detail=plain(r.content??r.descriptionPlain??[r.description,r.additional,...(Array.isArray(r.lists)?r.lists.map(l=>l.text+' '+l.content):[])].filter(Boolean).join(' '));
 const id=s.provider+':'+s.board+':'+String(r.id??new URL(url).pathname.split('/').filter(Boolean).at(-1));
 if(id.length>160)return null;
 return {id,title,company:s.name,location:loc,provider:s.provider,url,roles:roles(title),remote:r.isRemote===true||/\bremote\b/i.test(loc)||r.workplaceType==='remote',senior:/\b(senior|staff|principal|lead|architect|sr\.?|distinguished)\b/i.test(title),internship:/\bintern(?:ship)?\b/i.test(title)||r.employmentType==='Intern',skills:extractSkills(title+' '+detail),...extractExperience(detail),firstSeen:now,lastSeen:now};
}
const base={greenhouse:'https://boards-api.greenhouse.io/v1/boards/',lever:'https://api.lever.co/v0/postings/',ashby:'https://api.ashbyhq.com/posting-api/job-board/'};
export async function fetchBoard(s,fetcher=fetch) {
 if(!base[s.provider]||!/^[-\w.]+$/.test(s.board))throw Error('Invalid board');
 const url=base[s.provider]+s.board+(s.provider==='greenhouse'?'/jobs?content=true':s.provider==='lever'?'?mode=json&limit=100&skip=':'');
 const load=async u=>{const r=await fetcher(u,{signal:AbortSignal.timeout(20000),redirect:'error',headers:{Accept:'application/json','User-Agent':'SwitchMaster-Jobs/1.0 (public career board index)'}});if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
 if(s.provider==='lever'){let all=[];for(let n=0;n<50;n++){const page=await load(url+n*100);if(!Array.isArray(page))throw Error('Invalid board');all.push(...page);if(page.length<100)return all;}throw Error('Incomplete pagination');}
 const result=await load(url);if(!Array.isArray(result.jobs))throw Error('Invalid board');
 if(s.provider==='greenhouse'&&result.meta?.total!=null&&result.meta.total!==result.jobs.length)throw Error('Incomplete board');
 return result.jobs;
}
export function reconcile(previous,sources,results,now=new Date().toISOString()) {
 const jobs=[],status=[],prior=previous?.jobs||[];
 for(let i=0;i<sources.length;i++){
  const s=sources[i],result=results[i],prefix=s.provider+':'+s.board+':',old=prior.filter(j=>j.id.startsWith(prefix)),oldMap=new Map(old.map(j=>[j.id,j]));
  status.push({name:s.name,ok:result.ok});
  if(!result.ok){jobs.push(...old.map(j=>({...j,stale:Date.parse(now)-Date.parse(j.lastSeen)>48*3600000})));continue;}
  const visible=new Map(),closed=new Set();
  for(const r of result.rows){
   const j=normalize(s,r,now);if(!j)continue;
   if(r.isListed===false||r.closed===true){closed.add(j.id);continue;}
   visible.set(j.id,{...j,firstSeen:oldMap.get(j.id)?.firstSeen??now,missing:0});
  }
  jobs.push(...visible.values());
  for(const j of old)if(!visible.has(j.id)&&!closed.has(j.id)&&(j.missing||0)<1)jobs.push({...j,missing:(j.missing||0)+1,stale:true});
 }
 // Retain only source metadata. Deduplicate published URLs; keep source state internal.
 return {version:1,generatedAt:now,sources:status,jobs};
}
export function publish(state) {
 const seen=new Set(),jobs=[];
 for(const j of state.jobs){if(seen.has(j.url))continue;seen.add(j.url);const {missing,...job}=j;jobs.push(job);}
 return {...state,jobs};
}
async function main(){
 const sources=JSON.parse(await readFile('sources.json','utf8'));
 let previous;try{previous=JSON.parse(await readFile('state.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const results=[];
 for(let i=0;i<sources.length;i+=4)results.push(...await Promise.all(sources.slice(i,i+4).map(async s=>{try{return {ok:true,rows:await fetchBoard(s)};}catch(e){console.warn(s.name+': '+e.message);return {ok:false};}})));
 if(!results.some(r=>r.ok))throw Error('All sources unavailable; retaining previous snapshot');
 const state=reconcile(previous,sources,results);await mkdir('public',{recursive:true});
 for(const [file,data] of [['state.json',state],['public/jobs.json',publish(state)]]){await writeFile(file+'.tmp',JSON.stringify(data)+'\n');await rename(file+'.tmp',file);}
 console.log('Published',state.jobs.length,'jobs from',results.filter(r=>r.ok).length,'successful boards');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
