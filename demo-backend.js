// Runs only in a fresh, offline browser context. No Firebase SDK or credentials.
(() => {
  const uid = 'marketing-demo';
  const records = new Map();
  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));
  const snapshot = p => ({ id: p.split('/').pop(), exists: records.has(p), data: () => clone(records.get(p)), ref: ref(p) });
  function ref(p) { return {
    path:p, get: async () => snapshot(p),
    collection: name => collection(p+'/'+name),
    onSnapshot: fn => {queueMicrotask(()=>fn(snapshot(p)));return()=>{};},
    set: async value => { records.set(p,clone(value)); window.__demoWrites++; }
  }; }
  function collection(p, filters=[],order=null,count=Infinity) { return {
    doc: id => ref(p+'/'+id),
    add: async value => { const r=ref(p+'/demo-today'); await r.set(value); return r; },
    where: (key,op,value) => { if(!['==','>=','<='].includes(op)) throw Error('Unexpected demo query'); return collection(p,[...filters,[key,value,op]],order,count); },
    orderBy: (key,dir='asc') => collection(p,filters,[key,dir],count), limit: n => collection(p,filters,order,n),
    get: async () => { let rows=[...records].filter(([k,v])=>k.startsWith(p+'/') && k.split('/').length===p.split('/').length+1 && filters.every(([f,x,op])=>op==='>='?v[f]>=x:op==='<='?v[f]<=x:v[f]===x)); if(order)rows.sort((a,b)=>String(a[1][order[0]]).localeCompare(String(b[1][order[0]]))*(order[1]==='desc'?-1:1));const docs=rows.slice(0,count).map(([k])=>snapshot(k)); return {docs,empty:!docs.length,size:docs.length,forEach:fn=>docs.forEach(fn)}; }
  }; }
  const db={collection,runTransaction:async fn=>fn({get:r=>r.get(),set:(r,v)=>r.set(v)})};
  const user={uid,emailVerified:true};
  const auth={currentUser:user,onAuthStateChanged:fn=>{queueMicrotask(()=>fn(user));return()=>{};}};
  const firestore=()=>db; firestore.FieldValue={serverTimestamp:()=>new Date().toISOString()};
  window.__demoWrites=0;
  window.db=db; window.firebase={auth:()=>auth,firestore};
  window.pacResolveDelegatedContext=async()=>({allowed:true,authUid:uid,effectiveUserId:uid,isDelegated:false,canCoachEdit:location.pathname.includes('weekly-individual'),isCoach:location.pathname.includes('weekly-individual'),meProfile:{firstName:'Demo Athlete',sportType:'football'}});
  const localDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  // A small synthetic baseline lets the actual PAC trend functions operate.
  for(let i=6;i>=1;i--) { const d=new Date(); d.setDate(d.getDate()-i); const date=localDate(d); records.set('wellness_reports/'+uid+'_'+date,{userId:uid,date,timestamp:d.toISOString(),scores:{sleep:Math.min(7,i+1),soreness:Math.max(3,9-i),mood:5,water:7,stress:Math.max(3,9-i),ready:Math.min(7,i+1)}}); }
  const monday=new Date();monday.setDate(monday.getDate()-((monday.getDay()+6)%7));const weekId=localDate(monday);
  records.set('users/'+uid,{firstName:'Demo',lastName:'Athlete',sportType:'football',seasonPhase:'INSEASON'});
  records.set('weekly_plans/'+uid+'_'+weekId,{userId:uid,weekId,state:'ACTIVE',microcycleMode:'standard',microcycleMatchDays:[6],microcycle:Object.fromEntries(Array.from({length:7},(_,i)=>['day'+i,i===6?'MATCH':'TRAIN'])),planData:{}});
  if(location.pathname.includes('weekly-individual'))records.set('wellness_reports/demo-today',{userId:uid,date:localDate(new Date()),timestamp:new Date().toISOString(),scores:window.__demoScores});
})();
