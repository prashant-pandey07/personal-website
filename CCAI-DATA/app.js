(function(){
"use strict";
const CFG = window.CCAI_CONFIG, IDEAS = window.CCAI_IDEAS, TOPICS = window.CCAI_TOPICS, CATS = window.CCAI_CATEGORIES;
const CLOUD = !!(CFG.firebase && CFG.firebase.apiKey && CFG.firebase.projectId);
const $app = document.getElementById("app");

/* ---------- small helpers ---------- */
function h(tag, props, ...kids){
  const el = document.createElement(tag);
  for (const [k,v] of Object.entries(props||{})){
    if (v===undefined || v===null || v===false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k==="class") el.className = v;
    else if (k==="value") el._value = v;
    else el.setAttribute(k, v===true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid!==null && kid!==undefined && kid!==false) el.append(kid);
  if (el._value!==undefined) el.value = el._value;
  return el;
}
const store = {
  get(k, d){ try{ const v = localStorage.getItem("ccai."+k); return v===null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem("ccai."+k, JSON.stringify(v)); return true; }catch(e){ return false; } },
  del(k){ try{ localStorage.removeItem("ccai."+k); }catch(e){} }
};
let toastTimer;
function toast(msg){
  const t = document.getElementById("toast"); t.replaceChildren(h("div",{},msg));
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.replaceChildren(), 3500);
}
function download(name, text){
  const a = h("a",{href:URL.createObjectURL(new Blob([text],{type:"application/json"})), download:name});
  document.body.append(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();}, 2000);
}
const today = () => new Date().toISOString().slice(0,10);

/* ---------- text checks ---------- */
const toAscii = s => s.replace(/[०-९]/g, d => d.charCodeAt(0)-0x966);
function devShare(s){
  const d = (s.match(/[ऀ-ॣॱ-ॿ]/g)||[]).length, l = (s.match(/[A-Za-z]/g)||[]).length;
  return d+l===0 ? 1 : d/(d+l);
}
function privateInfo(s){
  const a = toAscii(s);
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(a)) return "an email address";
  if (/(^|\D)(\+?977[\s-]?)?9[678]\d{2}[\s-]?\d{3}[\s-]?\d{3}(?!\d)/.test(a) || /(^|\D)0\d{1,2}-\d{6,7}(?!\d)/.test(a)) return "a phone number";
  if (/(https?:\/\/|www\.)\S+/i.test(a)) return "a web link";
  return null;
}
const clean = s => String(s).normalize("NFC").replace(/[﻿​‎‏‪-‮⁦-⁩]/g,"").replace(/\r/g,"").replace(/[ \t  ]+/g," ").replace(/ ?\n ?/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
function fingerprint(turns){
  const s = turns.map(t => clean(t.text).toLowerCase().replace(/[\s‌‍।॥.,!?;:'"“”‘’()\-]/g,"")).join("|");
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,16777619); b=Math.imul(b^c,2246822519); }
  return (a>>>0).toString(16)+"-"+(b>>>0).toString(16)+"-"+s.length;
}
function check(turns, editingId){
  const bad = [], warn = [];
  if (turns.length < 2) bad.push("Add at least one user message and one reply.");
  if (turns.length % 2) bad.push("End with an assistant reply. The AI learns from the replies.");
  if (turns.length > 40) bad.push("Too long. Keep it to 40 messages or fewer.");
  turns.forEach((t,i)=>{
    const x = clean(t.text), n = "Message "+(i+1)+": ";
    if (!x){ bad.push(n+"it is empty."); return; }
    if (x.length > 2000) bad.push(n+"too long (2000 characters at most).");
    const p = privateInfo(x); if (p) bad.push(n+"remove "+p+". Never share private details.");
    if (/<\|.*?\|>/.test(x)) bad.push(n+"remove the <| |> symbols.");
    if (i%2 && devShare(x) < 0.8) bad.push(n+"assistant replies must be in Nepali (देवनागरी) script.");
    if (!(i%2) && devShare(x) < 0.5) warn.push(n+"this is mostly English letters. That is fine only for Romanized Nepali.");
  });
  const replies = turns.filter((t,i)=>i%2).map(t=>clean(t.text)).filter(Boolean);
  if (new Set(replies).size < replies.length) warn.push("Two replies are exactly the same.");
  if (!bad.length){
    const fp = fingerprint(turns);
    if (all().some(d => d.id!==editingId && d.fingerprint===fp)) bad.push("This conversation is already saved.");
  }
  return {bad, warn};
}

/* ---------- data ---------- */
const docs = new Map();
let me = null, backend = null, syncState = CLOUD ? "connecting" : "local", syncError = "";
const all = () => [...docs.values()].filter(d => !d.deleted);
const mine = () => all().filter(d => d.authorId===me.uid).sort((a,b)=>b.createdAt-a.createdAt);

const localBackend = {
  async start(){
    for (const d of store.get("practice",[])) docs.set(d.id,d);
    const m = store.get("practiceMe",null); if (m) me = m;
  },
  async join(name){ me = {uid:"local-"+Math.random().toString(36).slice(2,10), name}; store.set("practiceMe",me); },
  persist(){ if (!store.set("practice",[...docs.values()])) toast("This browser could not save. Download a backup now."); },
  save(data, id){
    id = id || "p"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    const old = docs.get(id), now = Date.now();
    docs.set(id, {...data, id, authorId:me.uid, authorName:me.name, status:"new", reviewedBy:"", reviewNote:"", deleted:false, createdAt:old?old.createdAt:now, updatedAt:now});
    this.persist();
  },
  review(id, status, note){ Object.assign(docs.get(id), {status, reviewNote:note, reviewedBy:me.name, updatedAt:Date.now()}); this.persist(); },
  remove(id){ Object.assign(docs.get(id), {deleted:true, updatedAt:Date.now()}); this.persist(); }
};

function cloudBackend(){
  let F, db, stop;
  const base = "https://www.gstatic.com/firebasejs/"+CFG.sdkVersion+"/firebase-";
  const toDoc = s => { const d = s.data({serverTimestamps:"estimate"}); return {...d, id:s.id, pending:s.metadata.hasPendingWrites, createdAt:d.createdAt?d.createdAt.toMillis():Date.now(), updatedAt:d.updatedAt?d.updatedAt.toMillis():Date.now()}; };
  const syncKey = "sync."+CFG.firebase.projectId;
  // Only changed documents are downloaded after the first visit, to stay inside the free read quota.
  async function listen(){
    if (stop) return;
    const col = F.collection(db,"conversations");
    let mark = store.get(syncKey,null);
    try{ (await F.getDocsFromCache(col)).forEach(s => docs.set(s.id,toDoc(s))); }catch(e){}
    if (!mark || docs.size < mark.count) mark = {ms:0,count:0};
    const q = F.query(col, F.where("updatedAt",">", F.Timestamp.fromMillis(Math.max(0, mark.ms-60000))));
    stop = F.onSnapshot(q, {includeMetadataChanges:true}, snap => {
      snap.docChanges({includeMetadataChanges:true}).forEach(c => { if (c.type!=="removed") docs.set(c.doc.id, toDoc(c.doc)); });
      syncError = "";
      syncState = snap.metadata.fromCache ? "offline" : snap.metadata.hasPendingWrites ? "uploading" : "synced";
      if (!snap.metadata.fromCache){
        let ms = mark.ms; docs.forEach(d => { if (!d.pending && d.updatedAt>ms) ms = d.updatedAt; });
        store.set(syncKey, {ms, count:docs.size});
      }
      refresh();
    }, err => { stop = null; syncState = "error"; syncError = err.code || err.message; refresh(); });
  }
  const fail = (what, data, id) => err => {
    if (data) store.set("failed", {data, id});
    toast(what+" failed ("+(err.code||"error")+"). "+(data?"Open Write to restore it.":"")); refresh();
  };
  return {
    async start(){
      const [app, fs] = await Promise.all([import(base+"app.js"), import(base+"firestore.js")]);
      F = fs;
      const fb = app.initializeApp(CFG.firebase);
      // Analytics is optional. A blocker or old browser must not stop the site.
      if (location.protocol.startsWith("http") && CFG.firebase.measurementId)
        import(base+"analytics.js").then(async a => { if (await a.isSupported()) a.getAnalytics(fb); }).catch(()=>{});
      try{ db = F.initializeFirestore(fb, {localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager(), cacheSizeBytes:F.CACHE_SIZE_UNLIMITED})}); }
      catch(e){ db = F.getFirestore(fb); }
      me = store.get("me",null);
      if (me) listen();
    },
    async join(name){
      // No sign-in while the database rules are open: each browser gets a random member ID.
      me = {uid:"m-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10), name};
      store.set("me",me);
      F.setDoc(F.doc(db,"members",me.uid), {name, consent:true, joinedAt:F.serverTimestamp()}).catch(fail("Joining the member list"));
      listen();
    },
    save(data, id){
      const ref = id ? F.doc(db,"conversations",id) : F.doc(F.collection(db,"conversations"));
      const old = id && docs.get(id);
      const full = {...data, status:"new", reviewedBy:"", reviewNote:"", deleted:false, updatedAt:F.serverTimestamp()};
      const p = old ? F.updateDoc(ref, full) : F.setDoc(ref, {...full, authorId:me.uid, authorName:me.name, createdAt:F.serverTimestamp()});
      p.catch(fail("Upload", data, id));
    },
    review(id, status, note){ F.updateDoc(F.doc(db,"conversations",id), {status, reviewNote:note, reviewedBy:me.name, updatedAt:F.serverTimestamp()}).catch(fail("Review")); },
    remove(id){ F.updateDoc(F.doc(db,"conversations",id), {deleted:true, status:"new", reviewedBy:"", reviewNote:"", updatedAt:F.serverTimestamp()}).catch(fail("Delete")); },
    retry: () => listen()
  };
}

/* ---------- state ---------- */
const blank = () => ({id:null, topic:TOPICS[0], register:"informal", source:"self", idea:"", turns:[{text:""},{text:""}]});
let view = "write", draft = blank(), ideaCat = 0, reviewId = null, mineQuery = "", pasteText = "";
const draftKey = () => "draft."+(me?me.uid:"");
const saveDraft = () => store.set(draftKey(), draft);
function go(v){ view = v; render(); window.scrollTo(0,0); }
// Do not rebuild the page while someone is typing.
function refresh(){
  if (!me) return;
  updateStatus();
  const a = document.activeElement;
  if (view!=="write" && view!=="about" && !(a && /TEXTAREA|INPUT|SELECT/.test(a.tagName))) render();
}
function statusText(){
  if (syncState==="local") return "Practice mode";
  const n = [...docs.values()].filter(d=>d.pending).length;
  if (n) return n+" waiting to upload";
  return {connecting:"Connecting…",synced:"Saved online",uploading:"Uploading…",offline:"Offline",error:"Sync problem"}[syncState];
}
function updateStatus(){ const e = document.getElementById("status"); if (e) e.textContent = statusText(); }

/* ---------- join screen ---------- */
function joinScreen(){
  const name = h("input",{id:"name",autocomplete:"name",maxlength:40,required:true,placeholder:"जस्तै: आशा"});
  const ok = h("input",{type:"checkbox",required:true,style:"width:22px;height:22px;flex:none"});
  const msg = h("p",{role:"alert",style:"color:var(--red)"});
  const btn = h("button",{class:"primary",type:"submit",style:"width:100%"},"Start writing");
  return h("div",{class:"join"},
    h("h1",{},"Teach our AI to talk in Nepali"),
    h("div",{class:"mini"}, h("p",{class:"say user"},"तिम्रो नाम के हो?"), h("p",{class:"say assistant"},"म नेपालीमा कुरा गर्न सिक्दै गरेको सहायक हुँ।")),
    h("p",{},"You write short chats like this one. Our model learns from them."),
    !CLOUD && h("p",{class:"panel"},"Practice mode: the online database is not connected yet. What you write stays on this device only."),
    h("form",{class:"panel",onsubmit:async e=>{
        e.preventDefault(); const n = clean(name.value);
        if (n.length<2){ msg.textContent = "Write your name (2 letters or more)."; return; }
        btn.disabled = true; msg.textContent = "";
        try{ await backend.join(n); draft = store.get(draftKey(), blank()); go("write"); }
        catch(err){ msg.textContent = err.message || "Could not join. Try again."; btn.disabled = false; }
      }},
      h("label",{class:"field"},"Your name",name),
      h("label",{class:"row",style:"flex-wrap:nowrap;align-items:flex-start;margin-bottom:12px"}, ok, h("span",{},"I will add only text I have the right to share, with no private details. I allow the CC-AI team to use it to train and release its AI, including commercially.")),
      msg, btn));
}

/* ---------- write ---------- */
let recog = null;
function mic(area, turn){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
  return h("button",{type:"button",class:"small",onclick:e=>{
    const b = e.currentTarget;
    if (recog){ recog.stop(); return; }
    recog = new SR(); recog.lang = "ne-NP"; recog.interimResults = false;
    recog.onresult = ev => { turn.text = (turn.text+" "+ev.results[0][0].transcript).trim(); area.value = turn.text; area.dispatchEvent(new Event("input")); };
    recog.onerror = () => toast("Voice typing did not work. Type instead.");
    recog.onend = () => { recog = null; b.textContent = "Speak"; };
    try{ recog.start(); b.textContent = "Stop"; }catch(err){ recog = null; toast("Voice typing is not available."); }
  }},"Speak");
}
function writeView(){
  const list = h("ul",{class:"checks","aria-live":"polite"});
  const saveBtn = h("button",{class:"primary",onclick:()=>{
    const turns = draft.turns.map((t,i)=>({role:i%2?"assistant":"user", text:clean(t.text)}));
    const r = check(turns, draft.id);
    if (r.bad.length){ showChecks(true); list.scrollIntoView({block:"center"}); toast("Fix the red notes first."); return; }
    backend.save({topic:draft.topic, register:draft.register, source:draft.source, turns, fingerprint:fingerprint(turns)}, draft.id);
    const keep = {topic:draft.topic, register:draft.register};
    toast(draft.id ? "Changes saved" : "Conversation saved. धन्यवाद!");
    draft = {...blank(), ...keep}; saveDraft(); render(); window.scrollTo(0,0);
  }}, draft.id ? "Save changes" : "Save conversation");
  function showChecks(force){
    const started = force || draft.turns.every(t=>t.text.trim());
    list.replaceChildren();
    if (!started) return;
    const r = check(draft.turns.map(t=>({text:t.text})), draft.id);
    r.bad.forEach(m=>list.append(h("li",{class:"bad"},m)));
    r.warn.forEach(m=>list.append(h("li",{},m)));
    if (!r.bad.length && !r.warn.length) list.append(h("li",{class:"good"},"Looks good. Read it once aloud, then save."));
  }
  const thread = h("div",{class:"thread"}, draft.turns.map((t,i)=>{
    const who = i%2 ? "assistant" : "user";
    const area = h("textarea",{id:"turn"+i,lang:"ne",rows:2,value:t.text,"aria-label":who+" message "+(i+1),
      placeholder: i%2 ? "सहायकको जवाफ (helpful, polite, correct)" : "प्रयोगकर्ताले के सोध्छ?",
      oninput:e=>{ t.text = e.target.value; grow(e.target); saveDraft(); showChecks(false); }});
    return h("div",{class:"turn "+who}, h("div",{class:"who"}, h("span",{}, i%2?"Assistant (AI)":"User (person)"), mic(area,t)), area);
  }));
  const set = k => e => { draft[k] = e.target.value; saveDraft(); };
  const reg = v => h("button",{type:"button","aria-pressed":String(draft.register===v),class:"grow",onclick:()=>{ draft.register=v; saveDraft(); render(); }}, v==="informal"?"Informal (तिमी)":"Formal (तपाईं)");
  const failed = store.get("failed",null);
  const el = h("section",{},
    h("h1",{}, draft.id ? "Edit conversation" : "Write a conversation"),
    failed && h("div",{class:"panel"},"One conversation did not upload. ", h("button",{class:"small",onclick:()=>{ draft={...blank(),...failed.data,id:failed.id&&docs.has(failed.id)?failed.id:null,turns:failed.data.turns.map(t=>({text:t.text}))}; store.del("failed"); saveDraft(); render(); }},"Restore it")),
    draft.idea && h("div",{class:"panel"}, h("b",{},"Your idea: "), draft.idea),
    h("div",{class:"row"}, reg("informal"), reg("formal")),
    h("div",{class:"row",style:"margin-top:10px"},
      h("label",{class:"field grow"},"Topic",h("select",{value:draft.topic,onchange:set("topic")},TOPICS.map(x=>h("option",{},x)))),
      h("label",{class:"field grow"},"Where is it from?",h("select",{value:draft.source,onchange:set("source")},
        h("option",{value:"self"},"I wrote it myself"), h("option",{value:"copied"},"Copied or collected"), h("option",{value:"machine"},"Machine translated or AI made")))),
    thread,
    h("div",{class:"row",style:"margin-bottom:12px"},
      h("button",{class:"grow",disabled:draft.turns.length>=40,onclick:()=>{ draft.turns.push({text:""},{text:""}); saveDraft(); render(); document.getElementById("turn"+(draft.turns.length-2)).focus(); }},"Add next question and reply"),
      draft.turns.length>2 && h("button",{onclick:()=>{ const last=draft.turns.slice(-2); if (last.some(t=>t.text.trim()) && !confirm("Remove the last question and reply?")) return; draft.turns.splice(-2); saveDraft(); render(); }},"Remove last pair"),
      h("button",{class:"danger",onclick:()=>{ if (draft.turns.some(t=>t.text.trim()) && !confirm("Clear everything on this page?")) return; draft=blank(); saveDraft(); render(); }}, draft.id?"Cancel editing":"Clear")),
    list, h("div",{class:"save"},saveBtn),
    pasteBox());
  showChecks(false);
  requestAnimationFrame(()=>el.querySelectorAll("textarea").forEach(grow));
  return el;
}
function grow(a){ if (a.scrollHeight>a.clientHeight) a.style.height = a.scrollHeight+4+"px"; }

/* ---------- paste and file import ---------- */
function parseText(text){
  text = text.trim(); if (!text) return [];
  if (text[0]==="{" || text[0]==="["){
    let rows;
    try{ const j = JSON.parse(text); rows = Array.isArray(j)?j:[j]; }
    catch(e){ rows = text.split("\n").filter(x=>x.trim()).map((x,i)=>{ try{ return JSON.parse(x); }catch(err){ throw new Error("Line "+(i+1)+" is not valid JSON."); } }); }
    return rows.map(r => {
      const m = r.meta || {};
      return {turns:(r.messages||r.turns||[]).filter(t=>t && t.role!=="system").map(t=>({role:t.role, text:String(t.content??t.text??"")})),
        topic:m.topic, register:m.register, source:m.source==="human"?"self":m.source==="machine_translated"?"machine":m.source==="copied"?"copied":undefined};
    });
  }
  const out = []; let cur = [];
  const re = /^\s*(user|u|प्रयोगकर्ता|assistant|a|ai|सहायक)\s*[:：]\s*(.*)$/i;
  const end = () => { if (cur.length) out.push({turns:cur}); cur = []; };
  for (const line of text.split("\n")){
    if (/^\s*(-{3,}|={3,})\s*$/.test(line)){ end(); continue; }
    const m = line.match(re);
    if (m) cur.push({role:/^(user|u|प्रयोगकर्ता)$/i.test(m[1])?"user":"assistant", text:m[2]});
    else if (cur.length) cur[cur.length-1].text += "\n"+line;
    else if (line.trim()) throw new Error("Start each message with “User:” or “Assistant:”.");
  }
  end(); return out;
}
function addMany(items, report){
  let ok = 0; const problems = [];
  items.forEach((c,n)=>{
    const turns = c.turns.map(t=>({role:t.role, text:clean(t.text)}));
    const order = turns.every((t,i)=>t.role===(i%2?"assistant":"user"));
    const r = order ? check(turns,null) : {bad:["messages must go User, Assistant, User, Assistant."]};
    if (r.bad.length){ problems.push({n:n+1, why:r.bad[0], c}); return; }
    backend.save({turns, fingerprint:fingerprint(turns),
      topic:TOPICS.includes(c.topic)?c.topic:draft.topic,
      register:["formal","informal"].includes(c.register)?c.register:draft.register,
      source:c.source||draft.source}, null);
    ok++;
  });
  report.replaceChildren(h("li",{class:"good"}, ok+" saved."), ...problems.slice(0,20).map(p=>h("li",{class:"bad"},"Conversation "+p.n+" not saved: "+p.why)));
  if (problems.length>20) report.append(h("li",{class:"bad"},(problems.length-20)+" more were not saved."));
  return {ok, problems};
}
function pasteBox(){
  const report = h("ul",{class:"checks","aria-live":"polite"});
  const area = h("textarea",{rows:7,lang:"ne",value:pasteText,"aria-label":"Paste conversations",placeholder:"User: के छ खबर?\nAssistant: सबै ठीक छ। तपाईंलाई कस्तो छ?\n---\nUser: …\nAssistant: …",oninput:e=>pasteText=e.target.value});
  const run = text => { try{ const items = parseText(text); if (!items.length) throw new Error("Nothing to add yet."); return addMany(items, report); }catch(e){ report.replaceChildren(h("li",{class:"bad"},e.message)); return null; } };
  return h("details",{class:"panel",open:!!pasteText},
    h("summary",{},"Add many at once (paste or upload)"),
    h("p",{class:"muted"},"Put a line with --- between conversations. The topic, style and source chosen above are used for all of them."),
    area,
    h("div",{class:"row",style:"margin:8px 0"},
      h("button",{class:"primary",onclick:()=>{ const r = run(area.value); if (r && r.ok && !r.problems.length){ area.value = pasteText = ""; } }},"Check and save all"),
      h("label",{class:"btn"},"Upload .txt or .jsonl", h("input",{type:"file",accept:".txt,.json,.jsonl,text/plain,application/json",style:"position:absolute;opacity:0;width:1px;height:1px",onchange:async e=>{ const f=e.target.files[0]; if (f){ run(await f.text()); e.target.value=""; } }}))),
    report);
}

/* ---------- ideas ---------- */
function useIdea(x){
  if (draft.turns.some(t=>t.text.trim()) && !confirm("Replace the conversation you are writing with this idea?")) return;
  draft = {...blank(), topic:x.t, register:x.r, idea:x.k+" Example start: "+x.s}; saveDraft(); go("write");
}
function ideasView(){
  return h("section",{},
    h("h1",{},"Writing ideas"),
    h("p",{},"Pick one, then write it in your own words. Change the names, places and details so no two chats look alike."),
    h("button",{class:"primary",style:"margin-bottom:12px",onclick:()=>useIdea(IDEAS[Math.floor(Math.random()*IDEAS.length)])},"Surprise me"),
    h("div",{class:"chips"},CATS.map((c,i)=>h("button",{class:"small","aria-pressed":String(i===ideaCat),onclick:()=>{ideaCat=i;render();}},c))),
    IDEAS.filter(x=>x.c===ideaCat).map(x=>h("div",{class:"panel"},
      h("p",{},x.k), h("div",{class:"mini"},h("p",{class:"say user",lang:"ne"},x.s)),
      h("div",{class:"row"}, h("button",{onclick:()=>useIdea(x)},"Write this"), h("span",{class:"tag"},x.r)))),
    h("div",{class:"panel"},h("h3",{},"Make your own"),
      h("p",{},"Mix one from each list: a person (student, farmer, shopkeeper, parent), a need (advice, steps, a correction, a joke), a mood (happy, worried, in a hurry), and a length (2, 4 or 8 messages).")));
}

/* ---------- mine ---------- */
const tag = d => d.pending ? h("span",{class:"tag wait"},"waiting to upload") : d.status==="good" ? h("span",{class:"tag good"},"approved") : d.status==="fix" ? h("span",{class:"tag fix"},"needs fix") : h("span",{class:"tag"},"not reviewed");
const bubbles = d => h("div",{class:"mini"},d.turns.map(t=>h("p",{class:"say "+(t.role==="user"?"user":"assistant"),lang:"ne"},t.text)));
function mineView(){
  const items = mine(), box = h("div",{});
  const fill = () => {
    const q = mineQuery.toLowerCase();
    const f = items.filter(d=>!q || (d.topic+" "+d.turns.map(t=>t.text).join(" ")).toLowerCase().includes(q)).sort((a,b)=>(b.status==="fix")-(a.status==="fix"));
    box.replaceChildren(...(f.length ? f.slice(0,50).map(d=>h("article",{class:"panel"},
      h("div",{class:"row"},tag(d),h("span",{class:"tag"},d.register),h("span",{class:"muted"},d.topic)),
      d.status==="fix" && d.reviewNote && h("p",{},h("b",{},d.reviewedBy+": "),d.reviewNote),
      bubbles(d),
      h("div",{class:"row"},
        h("button",{onclick:()=>{ if (draft.turns.some(t=>t.text.trim()) && draft.id!==d.id && !confirm("Replace the unsaved conversation on the Write page?")) return; draft={id:d.id,topic:d.topic,register:d.register,source:d.source,idea:"",turns:d.turns.map(t=>({text:t.text}))}; saveDraft(); go("write"); }},"Edit"),
        h("button",{class:"danger",onclick:()=>{ if (confirm("Delete this conversation?")){ backend.remove(d.id); if (draft.id===d.id){draft=blank();saveDraft();} render(); toast("Deleted"); } }},"Delete"))))
      : [h("div",{class:"panel"}, items.length?"No match.":"You have not saved anything yet.", " ", !items.length && h("button",{class:"small",onclick:()=>go("ideas")},"See ideas"))]),
      f.length>50 ? h("p",{class:"muted"},"Showing 50 of "+f.length+". Search to find others.") : "");
  };
  fill();
  return h("section",{},
    h("h1",{},"My conversations: "+items.length),
    h("div",{class:"row",style:"margin-bottom:12px"},
      h("input",{type:"search",class:"grow",placeholder:"Search my text","aria-label":"Search my text",value:mineQuery,style:"width:auto",oninput:e=>{mineQuery=e.target.value;fill();}}),
      items.length>0 && h("button",{onclick:()=>download("my-conversations-"+today()+".jsonl", toJsonl(items))},"Download backup")),
    box);
}

/* ---------- team: progress, review, export ---------- */
function toJsonl(list){
  const src = {self:"human",copied:"copied",machine:"machine_translated"};
  return list.map(d=>JSON.stringify({id:d.id, messages:d.turns.map(t=>({role:t.role,content:t.text})),
    meta:{language:"ne",script:"devanagari",register:d.register,topic:d.topic,turns:d.turns.length/2,source:src[d.source],
      author:d.authorId,author_name:d.authorName,review_status:d.status,reviewers:d.reviewedBy?[d.reviewedBy]:[],license:"team-consent-v1"}})).join("\n")+"\n";
}
let onlyGood = true, withMachine = false;
function teamView(){
  const a = all(), good = a.filter(d=>d.status==="good").length, inf = a.filter(d=>d.register==="informal").length;
  const goal = CFG.teamGoal, pct = Math.min(100, a.length/goal*100), share = a.length?Math.round(inf/a.length*100):0;
  const week = Date.now()-7*864e5, people = new Map();
  a.forEach(d=>{ const k=d.authorName.trim().toLowerCase(), p=people.get(k)||{name:d.authorName,n:0,w:0,g:0}; p.n++; if (d.createdAt>week) p.w++; if (d.status==="good") p.g++; people.set(k,p); });
  const queue = a.filter(d=>d.authorId!==me.uid && d.status==="new" && !d.pending).sort((x,y)=>x.createdAt-y.createdAt);
  if (!queue.some(d=>d.id===reviewId)) reviewId = queue.length?queue[0].id:null;
  const r = queue.find(d=>d.id===reviewId);
  const note = h("input",{placeholder:"What should be fixed?","aria-label":"Review note",maxlength:300});
  const act = status => () => {
    if (status==="fix" && !note.value.trim()){ toast("Write what to fix."); note.focus(); return; }
    backend.review(r.id, status, status==="fix"?note.value.trim():""); reviewId = null; document.activeElement.blur(); render(); toast(status==="good"?"Approved":"Sent back to the writer");
  };
  const chosen = a.filter(d=>(!onlyGood||d.status==="good") && (withMachine||d.source!=="machine"));
  const box = (on, set, text) => h("label",{class:"row",style:"flex-wrap:nowrap;margin-bottom:6px"},h("input",{type:"checkbox",style:"width:22px;height:22px;flex:none",checked:on,onchange:e=>{set(e.target.checked);e.target.blur();render();}}),text);
  return h("section",{},
    h("h1",{},"Team progress"),
    syncError && h("div",{class:"panel"},"Sync problem: "+syncError+". ", h("button",{class:"small",onclick:()=>backend.retry()},"Try again")),
    h("div",{class:"panel"},
      h("h2",{},a.length+" of "+goal+" conversations"), h("div",{class:"bar"},h("i",{style:"width:"+pct+"%"})),
      h("p",{},good+" approved. Next milestone: "+([250,1000,goal].find(m=>m>a.length)||goal)+"."),
      h("p",{},"Style mix: "+share+"% informal, "+(a.length?100-share:0)+"% formal. Target: "+CFG.informalShare+"% informal."), h("div",{class:"bar"},h("i",{style:"width:"+share+"%"}))),
    h("div",{class:"panel"}, h("h2",{},"Writers"),
      people.size ? h("table",{},h("tr",{},h("th",{},"Name"),h("th",{},"7 days"),h("th",{},"Approved"),h("th",{},"All")),
        [...people.values()].sort((x,y)=>y.n-x.n).map(p=>h("tr",{},h("td",{},p.name),h("td",{},String(p.w)),h("td",{},String(p.g)),h("td",{},String(p.n))))) : h("p",{},"No conversations yet. Be the first.")),
    h("div",{class:"panel"}, h("h2",{},"Check a teammate’s work ("+queue.length+" waiting)"),
      r ? [h("p",{class:"muted"},"By "+r.authorName+" · "+r.register+" · "+r.topic), bubbles(r),
           h("p",{},"Is it natural, correct, helpful, in the right style, and safe?"), note,
           h("div",{class:"row",style:"margin-top:8px"},h("button",{class:"primary grow",onclick:act("good")},"Approve"),h("button",{class:"grow",onclick:act("fix")},"Needs fix"),
             queue.length>1 && h("button",{onclick:()=>{ reviewId=queue[(queue.indexOf(r)+1)%queue.length].id; render(); }},"Skip"))]
        : h("p",{},"Nothing to check right now.")),
    h("div",{class:"panel"}, h("h2",{},"Download training data"),
      box(onlyGood,v=>onlyGood=v,"Only approved conversations"), box(withMachine,v=>withMachine=v,"Include machine translated or AI made"),
      h("button",{class:"primary",disabled:!chosen.length,onclick:()=>download("ccai-sft-"+today()+".jsonl",toJsonl(chosen))},"Download "+chosen.length+" as JSONL")));
}

/* ---------- about ---------- */
function aboutView(){
  const sec = (t, ...c) => h("div",{class:"panel"},h("h2",{},t),...c);
  const li = x => h("ul",{},x.map(y=>h("li",{},y)));
  return h("section",{},
    h("h1",{},"About CC-AI"),
    h("p",{},"CC-AI means Commercial Conversational Artificial Intelligence. We are building a small AI model from scratch that chats in Nepali."),
    h("p",{},h("a",{class:"btn primary",href:"CCAI_Team_Guide.pdf",target:"_blank"},"Open the 2-page team guide (PDF)")),
    sec("What we are building", li(["A transformer model of about 45–48 million parameters.","It understands and replies in Nepali only, at first.","It should hold a short, natural conversation and try simple maths. Small models make maths mistakes, so we test it carefully.","It will not know many facts."])),
    sec("The steps", h("ol",{},["Collect and clean a large amount of Nepali text.","Pre-training: the model reads that text and learns the language.","Fine-tuning: the model studies our conversations and learns to chat.","Testing by people, then fixing weak spots."].map(x=>h("li",{},x))), h("p",{},"Training runs on Google Colab’s T4 graphics processor. We save checkpoints so training can continue another day.")),
    sec("Who does what", li(["Team lead: model design, Colab training and testing.","Members: only data. Collect, write and check conversations. A phone is enough."])),
    sec("What makes a good conversation", li(["Natural Nepali, the way people really speak.","Correct spelling and facts. If unsure, the assistant says so.","Replies in देवनागरी.","Informal chats use तिमी / तँ naturally. Formal chats use तपाईं. Do not mix them without a reason.","Polite and safe. No hate, abuse or private details."])),
    sec("Example", h("div",{class:"mini"},h("p",{class:"say user"},"तिमीसँग कस्तो फोन छ?"),h("p",{class:"say assistant"},"म एउटा एआई सहायक हुँ, त्यसैले मसँग फोन छैन। तिमी फोनबारे केही सोध्न चाहन्छौ?"),h("p",{class:"say user"},"फोन १५ मिनेटमै फुल चार्ज हुन्छ?"),h("p",{class:"say assistant"},"केही फोनमा छिटो चार्ज हुने सुविधा हुन्छ, तर सबैमा हुँदैन। तिम्रो फोनको मोडल र चार्जर हेर्नुपर्छ।")),
      h("p",{class:"muted"},"The assistant is an AI. It should not pretend to own things or to have a life.")),
    sec("Rules", li(["No real phone numbers, emails, addresses or private chats.","Do not copy from books, websites or other apps without permission.","Choose the true source for every conversation.","Quality matters more than speed."])),
    CLOUD ? null : sec("Practice mode", h("p",{},"Your team lead must connect the database (see SETUP.md). Until then, download a backup from “Mine”.")));
}

/* ---------- shell ---------- */
function render(){
  if (!me){ $app.replaceChildren(joinScreen()); return; }
  const views = {write:["Write",writeView],ideas:["Ideas",ideasView],mine:["Mine",mineView],team:["Team",teamView],about:["About",aboutView]};
  const root = document.documentElement;
  $app.replaceChildren(
    h("header",{}, h("div",{},h("b",{},"CC-AI Kura"),h("div",{style:"font-size:.85rem"},me.name+" · "+mine().length+" saved · ",h("span",{id:"status"},statusText()))),
      h("div",{class:"row",style:"flex-wrap:nowrap"},
        h("button",{class:"small",onclick:()=>{ const dark = root.dataset.theme ? root.dataset.theme==="dark" : matchMedia("(prefers-color-scheme: dark)").matches; root.dataset.theme = dark?"light":"dark"; store.set("theme",root.dataset.theme); render(); }},"Theme"),
        h("button",{class:"small",onclick:async()=>{
          const url = location.origin+location.pathname;
          try{ if (navigator.share) await navigator.share({title:"CC-AI Kura",text:"Help us teach our AI Nepali.",url}); else { await navigator.clipboard.writeText(url); toast("Link copied"); } }catch(e){}
        }},"Invite"))),
    !CLOUD ? h("div",{class:"banner"},"Practice mode: saved on this device only. Download a backup from “Mine”.") : "",
    h("main",{},views[view][1]()),
    h("nav",{"aria-label":"Sections"},Object.entries(views).map(([k,v])=>h("button",{"aria-current":k===view?"page":null,onclick:()=>go(k)},v[0]))));
}

(async function(){
  const th = store.get("theme",null); if (th) document.documentElement.dataset.theme = th;
  try{
    backend = CLOUD ? cloudBackend() : localBackend;
    await backend.start();
    if (me) draft = store.get(draftKey(), blank());
    render();
  }catch(e){
    console.error(e);
    $app.replaceChildren(h("div",{class:"join"},h("h1",{},"Could not connect"),h("p",{},"Check your internet, then try again. If it keeps failing, tell your team lead this message: "+(e.code||e.message)),h("button",{class:"primary",onclick:()=>location.reload()},"Try again")));
  }
  window.addEventListener("online",()=>updateStatus()); window.addEventListener("offline",()=>updateStatus());
})();
})();
