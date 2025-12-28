// app.js — robust mobile input + group mini-games + simple top-edge peek
const suits = ["hearts","spades","diamonds","clubs"];
const ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

// ---- Default Action Map (editable in Settings) ----
const DEFAULT_ACTION_MAP = {
  "A":  "A กินคนเดียว",
  "2":  "2 DUO หาเพื่อนกิน 1 คน",
  "3":  "3 หาเพื่อนกิน 2 คน",
  "4":  "4 เพื่อนฝั่งซ้ายโดน!!",
  "5":  "5 เฮฮา โดนทุกคน",
  "6":  "6 เพื่อนฝั่งขวาโดน!!",
  "7":  "7 มินิเกมทั้งวง",
  "8":  "8 Relex",
  "9":  "9 คิดมินิเกม ใครแพ้โดน",
  "10": "10 ทาแป้ง",
  "J":  "J จับหน้าใคร จับคนสุดท้ายโดน",
  "Q":  "Q เพื่อนไม่คบ",
  "K":  "K ทำตามที่ตกลงไว้ก่อนเริ่มเกม"
};

// ---- Mini-games for rank 7 (ทุกคนเล่น) ----
const MINIGAMES_7 = [
  { id: "noLaugh", name: "ห้ามขำ",        how: "ทุกคนพยายามทำให้คนเปิดหลุดขำ ภายใน 20 วิ ถ้าหลุด = โดน", duration: 20 },
  { id: "alpha",   name: "A→Z Relay",     how: "พูดชื่อเมือง/ผลไม้ ไล่ตัวอักษรต่อกัน ใครคิดไม่ออกเกิน 3 วิ = โดน", duration: 45 },
  { id: "hum",     name: "ฮัมทายเพลง",    how: "ฮัมท่อนเพลง 1 เพลง ห้ามพูดคำ ทั้งวงช่วยทาย ใครตอบช้าสุด/ไม่ได้ = โดน", duration: 20 },
  { id: "thumb",   name: "Thumb Master",  how: "คนเปิดแตะนิ้วโป้งบนโต๊ะเมื่อไรก็ได้ใน 1 นาที คนสุดท้ายที่แตะ = โดน", duration: 60 },
  { id: "freeze",  name: "Freeze",        how: "ตะโกน 'ฟรีซ!' เมื่อไรก็ได้ใน 40 วิ ใครขยับช้าที่สุด = โดน", duration: 40 },
  { id: "count",   name: "นับเลขห้ามพูด", how: "เล่น 1–20 แต่ห้ามพูดเลขที่มี 7/หารด้วย 7 (พูด 'ป๊าบ!') ใครพลาด = โดน", duration: 50 },
  { id: "story",   name: "เล่านิทาน 1 ประโยค", how: "ต่อเรื่องทีละ 1 ประโยค ห้ามใช้คำว่า 'คือ' ใครเผลอพูด = โดน", duration: 40 }
];

let deck = [];
let discard = [];
let actionMap = (function(){
  const saved = loadMap();
  if(saved && typeof saved === 'object'){
    const merged = Object.assign({}, DEFAULT_ACTION_MAP, saved);
    try{ localStorage.setItem('ohana_action_map', JSON.stringify(merged)); }catch(e){}
    return merged;
  }
  return JSON.parse(JSON.stringify(DEFAULT_ACTION_MAP));
})();

// elements
const elHearts = document.getElementById('sprite_hearts');
const elSpades = document.getElementById('sprite_spades');
const elDiamonds = document.getElementById('sprite_diamonds');
const elClubs = document.getElementById('sprite_clubs');
const deckZone = document.getElementById('deckZone');
const topCardImg = document.getElementById('topCard');
const topLabel = document.getElementById('topLabel');
const deckCount = document.getElementById('deckCount');
const discardCount = document.getElementById('discardCount');
const btnDraw = document.getElementById('btnDraw');
const btnUndo = document.getElementById('btnUndo');
const btnShuffle = document.getElementById('btnShuffle');
const btnSettings = document.getElementById('btnSettings');
const dlg = document.getElementById('dlg');
const mapTxt = document.getElementById('map');
const saveMap = document.getElementById('saveMap');
const closeDlg = document.getElementById('closeDlg');

// hook up faces (loaded by faces_*.js in index.html)
elHearts.src = window.SPRITE_HEARTS;
elSpades.src = window.SPRITE_SPADES;
elDiamonds.src = window.SPRITE_DIAMONDS;
elClubs.src = window.SPRITE_CLUBS;

const suitEl = { hearts: elHearts, spades: elSpades, diamonds: elDiamonds, clubs: elClubs };

// cache & helpers
const cache = new Map();
function keyOf(suit, rank){ return suit + "_" + rank; }
function getActionText(card){
  const key = keyOf(card.suit, card.rank);
  return actionMap[key] ?? actionMap[card.rank] ?? DEFAULT_ACTION_MAP[card.rank] ?? '—';
}
function getCardDataURL(suit, rank){
  const key = keyOf(suit, rank);
  if(cache.has(key)) return cache.get(key);
  const sprite = suitEl[suit];
  const cols=13;
  const W = sprite && sprite.naturalWidth || 0, H = sprite && sprite.naturalHeight || 0;
  if(!W || !H){ const c=document.createElement('canvas'); c.width=1; c.height=1; return c.toDataURL('image/png'); }
  const cidx = ranks.indexOf(rank);
  const sx = Math.round(cidx * W / cols);
  const sw = Math.round((cidx+1)*W/cols) - sx;
  const canvas = document.createElement('canvas'); canvas.width = sw; canvas.height = H;
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sprite, sx, 0, sw, H, 0, 0, sw, H);
  const url = canvas.toDataURL('image/png'); cache.set(key, url); return url;
}

function makeDeck(){ const d=[]; for(const s of suits) for(const r of ranks) d.push({suit:s, rank:r}); return d; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

function render(){
  deckCount.textContent = deck.length;
  discardCount.textContent = discard.length;
  if(discard.length){
    const top = discard[discard.length-1];
    topCardImg.src = getCardDataURL(top.suit, top.rank);
    topLabel.textContent = keyOf(top.suit, top.rank);
  } else { topCardImg.removeAttribute('src'); topLabel.textContent = ''; }
}

function saveMapLS(m){ localStorage.setItem('ohana_action_map', JSON.stringify(m)); }
function loadMap(){ try{ const t=localStorage.getItem('ohana_action_map'); return t? JSON.parse(t):null; } catch(e){ return null; } }

btnSettings.addEventListener('click', ()=>{ const merged = Object.assign({}, DEFAULT_ACTION_MAP, actionMap); mapTxt.value = JSON.stringify(merged, null, 2); dlg.showModal(); });
closeDlg.addEventListener('click', ()=> dlg.close());
saveMap.addEventListener('click', (e)=>{ e.preventDefault(); try{ const obj = JSON.parse(mapTxt.value || '{}'); for(const k of Object.keys(obj)) if(typeof obj[k] !== 'string') delete obj[k]; actionMap = obj; saveMapLS(actionMap); dlg.close(); bigFlash("บันทึกกติกาแล้ว"); }catch(e){ alert('JSON ไม่ถูกต้อง'); } });

btnShuffle.addEventListener('click', ()=> init());
btnUndo.addEventListener('click', ()=>{ if(discard.length){ deck.push(discard.pop()); render(); } });
btnDraw.addEventListener('click', ()=>{ reshuffleIfNeed(); const card = deck.pop(); discard.push(card); showAction(card); render(); });

function showAction(card){ if(card.rank==='7'){ startMiniGame(); } else { bigFlash(getActionText(card), card); } }
function reshuffleIfNeed(){ if(deck.length===0){ if(discard.length>1){ const top = discard.pop(); deck = shuffle(discard); discard=[top]; } else { deck=makeDeck(); shuffle(deck); discard=[]; } } }
function init(){ deck = makeDeck(); shuffle(deck); discard=[]; render(); }

// -------- BIG stylish message overlay --------
let bigStyleInjected = false;
function ensureBigStyle(){
  if(bigStyleInjected) return; bigStyleInjected = true;
  const css = `
  .bigWrap{position:fixed;inset:0;display:grid;place-items:center;z-index:99999;pointer-events:auto}
  .bigBg{position:absolute;inset:0;background:rgba(3,9,24,.55);backdrop-filter:blur(6px);}
  .bigCard{position:relative;max-width:92vw;border-radius:20px;padding:min(4vw,28px);text-align:center;
    background:linear-gradient(135deg,rgba(22,41,95,.75),rgba(15,24,41,.75));
    border:1px solid rgba(70,115,255,.35); box-shadow:0 18px 80px rgba(0,0,0,.5); overflow:hidden}
  .bigTitle{font-weight:900;letter-spacing:.5px;line-height:1.1;margin:0;
    font-size:clamp(28px, 7.5vw, 64px); color:#e9f0ff; text-shadow:0 4px 20px rgba(0,0,0,.55)}
  .bigSub{margin-top:10px;color:#a9c3ff;font-size:clamp(14px,3.5vw,22px)}
  .bigGlow{position:absolute;inset:-40% -20%;background:radial-gradient(120% 70% at 50% 0, rgba(96,148,255,.30), transparent 60%);pointer-events:none}
  .bigCardImg{position:absolute;inset:0;opacity:.08;filter:contrast(1.1) saturate(1.1); pointer-events:none; display:flex;align-items:center;justify-content:center}
  .bigCardImg img{max-width:56vh;max-height:56vh;aspect-ratio:.714/1;object-fit:contain;transform:rotate(-6deg)}
  .popIn{animation:popIn .22s ease-out both}
  @keyframes popIn{from{transform:scale(.92);opacity:.0}to{transform:scale(1);opacity:1}}
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
}

function bigFlash(text, card=null, duration=1800){
  ensureBigStyle();
  const wrap = document.createElement('div'); wrap.className='bigWrap';
  const bg = document.createElement('div'); bg.className='bigBg'; wrap.appendChild(bg);
  const panel = document.createElement('div'); panel.className='bigCard popIn'; wrap.appendChild(panel);

  if(card){ const faint = document.createElement('div'); faint.className='bigCardImg'; const img = document.createElement('img'); img.src = getCardDataURL(card.suit, card.rank); faint.appendChild(img); panel.appendChild(faint); }
  const glow = document.createElement('div'); glow.className='bigGlow'; panel.appendChild(glow);
  const h = document.createElement('h2'); h.className='bigTitle'; h.textContent = text; panel.appendChild(h);
  const sub = document.createElement('div'); sub.className='bigSub'; sub.textContent='แตะเพื่อปิด'; panel.appendChild(sub);
  function remove(){ wrap.remove(); }
  wrap.addEventListener('click', (e)=>{ if(e.target===wrap || e.target===bg || e.target===panel || e.target===h || e.target===sub) remove(); });
  document.body.appendChild(wrap);
  if(duration>0){ clearTimeout(wrap._t); wrap._t = setTimeout(remove, duration); }
}

// ===== Mini-game overlay for rank 7 (กลุ่ม) =====
function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function startMiniGame(){ miniGameOverlay(pick(MINIGAMES_7)); }
function miniGameOverlay(g){
  ensureBigStyle();
  const wrap = document.createElement('div'); wrap.className='bigWrap';
  const bg = document.createElement('div'); bg.className='bigBg'; wrap.appendChild(bg);
  const panel = document.createElement('div'); panel.className='bigCard popIn'; wrap.appendChild(panel);

  const glow = document.createElement('div'); glow.className='bigGlow'; panel.appendChild(glow);
  const h = document.createElement('h2'); h.className='bigTitle'; h.textContent = `7 — ${g.name}`; panel.appendChild(h);
  const how = document.createElement('div'); how.className='bigSub'; how.textContent = g.how; panel.appendChild(how);

  const ctr = document.createElement('div'); ctr.style.marginTop='12px'; panel.appendChild(ctr);
  const time = document.createElement('div'); time.style.fontSize='clamp(24px,7vw,40px)'; time.style.margin='6px 0'; time.textContent=`⏱ ${g.duration}s`; ctr.appendChild(time);

  const row = document.createElement('div'); row.style.display='flex'; row.style.gap='10px'; row.style.justifyContent='center'; ctr.appendChild(row);
  const btnStart = mkBtn('เริ่ม'); const btnWin = mkBtn('ผ่าน'); const btnLose = mkBtn('แพ้/โดน');
  btnWin.disabled = true; btnLose.disabled = true; row.append(btnStart, btnWin, btnLose);

  let t = g.duration, timer = null;
  function tick(){ time.textContent = `⏱ ${t}s`; if(t<=0){ clearInterval(timer); btnWin.disabled=false; btnLose.disabled=false; time.textContent='หมดเวลา!'; } t--; }
  btnStart.onclick = ()=>{ btnStart.disabled=true; btnWin.disabled=false; btnLose.disabled=false; tick(); timer=setInterval(tick,1000); };
  btnWin.onclick   = ()=>{ clearInterval(timer); wrap.remove(); bigFlash('ผ่าน!'); };
  btnLose.onclick  = ()=>{ clearInterval(timer); wrap.remove(); bigFlash('โดน!!'); };

  document.body.appendChild(wrap);
  wrap.addEventListener('click', (e)=>{ if(e.target===bg) wrap.remove(); });
}
function mkBtn(label){ const b=document.createElement('button'); b.textContent=label; Object.assign(b.style,{ padding:'10px 14px', borderRadius:'12px', border:'1px solid #203a76', background:'#122446', color:'#d7e6ff', fontSize:'16px'}); return b; }

// ---- Robust input: use PointerEvents if available, otherwise Touch; prevent double commit ----
function getXY(e){ if(e && e.touches && e.touches[0]) return {x:e.touches[0].clientX, y:e.touches[0].clientY}; return {x:e.clientX, y:e.clientY}; }

let peek = null;
let activePointerId = null;

function bindPointer(){
  deckZone.addEventListener('pointerdown', (e)=>{
    if(e.pointerType==='mouse' && e.button!==0) return;
    if(activePointerId!==null || peek) return;
    activePointerId = e.pointerId;
    const {x,y}=getXY(e);
    startPeekCore(x,y);
    deckZone.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  }, {passive:false});

  const onMove = (e)=>{
    if(peek && e.pointerId===activePointerId){
      const {x,y}=getXY(e);
      movePeekCore(x,y);
      e.preventDefault();
    }
  };
  const onUp = (e)=>{
    if(e.pointerId!==activePointerId) return;
    endPeek();
    activePointerId = null;
  };
  const onCancel = (e)=>{
    if(e.pointerId!==activePointerId) return;
    cancelPeek();
    activePointerId = null;
  };

  window.addEventListener('pointermove', onMove, {passive:false});
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

function bindTouchFallback(){
  deckZone.addEventListener('touchstart', (e)=>{
    if(activePointerId!==null || peek) return;
    activePointerId = 'touch';
    const {x,y}=getXY(e);
    startPeekCore(x,y);
    e.preventDefault();
  }, {passive:false});

  window.addEventListener('touchmove', (e)=>{
    if(peek && activePointerId==='touch'){
      const {x,y}=getXY(e);
      movePeekCore(x,y);
      e.preventDefault();
    }
  }, {passive:false});

  window.addEventListener('touchend', ()=>{ if(activePointerId==='touch'){ endPeek(); activePointerId=null; } });
  window.addEventListener('touchcancel', ()=>{ if(activePointerId==='touch'){ cancelPeek(); activePointerId=null; } });
}

if('PointerEvent' in window){ bindPointer(); } else { bindTouchFallback(); }

function startPeekCore(x,y){
  if(peek) return;
  reshuffleIfNeed();
  const card = deck[deck.length-1];
  const faceURL = getCardDataURL(card.suit, card.rank);
  const wrap = document.createElement('div'); wrap.className = 'peeker';
  const face = document.createElement('div'); face.className = 'face';
  const faceImg = document.createElement('img'); faceImg.src = faceURL; face.appendChild(faceImg);
  const back = document.createElement('div'); back.className = 'back';
  const backL = document.createElement('img'); backL.src = 'back_left.png'; Object.assign(backL.style,{position:'absolute',left:'0',top:'0',width:'50%',height:'100%'});
  const backR = document.createElement('img'); backR.src = 'back_right.png'; Object.assign(backR.style,{position:'absolute',right:'0',top:'0',width:'50%',height:'100%'});
  back.appendChild(backL); back.appendChild(backR);
  wrap.appendChild(face); wrap.appendChild(back); document.body.appendChild(wrap);
  back.style.transformOrigin = 'bottom center';
  peek = { wrap, face, back, startX:x, startY:y, dx:0, dy:0, progress:0, card, t0: performance.now(), finishing:false };
}
function movePeekCore(x,y){
  if(!peek || peek.finishing) return;
  peek.dx = x - peek.startX; peek.dy = y - peek.startY;
  const up = Math.max(0, -peek.dy);
  const H = peek.wrap.getBoundingClientRect().height;
  const p = Math.min(1, up / (H*0.6)); peek.progress = p;
  const tx = Math.max(-40, Math.min(40, peek.dx * 0.2));
  const ty = Math.max(-20, Math.min(20, peek.dy * 0.1));
  peek.wrap.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px))`;
  const deg = p * 105; peek.back.style.transform = `rotateX(${deg}deg)`;
}
function endPeek(){
  if(!peek || peek.finishing) return;
  peek.finishing = true;
  const commit = peek.progress > 0.5;
  const elapsed = performance.now() - (peek.t0 || performance.now());
  const dist = Math.hypot(peek.dx||0, peek.dy||0);
  const isTap = dist < 10 && elapsed < 220;
  const wrap = peek.wrap; const back = peek.back; const cardAtStart = peek.card;
  if(commit || isTap){
    back.style.transition = 'transform .22s ease-out'; back.style.transform = 'rotateX(105deg)';
    setTimeout(()=>{
      wrap.remove();
      const idx = deck.length-1;
      if(idx>=0 && deck[idx].suit===cardAtStart.suit && deck[idx].rank===cardAtStart.rank){ deck.pop(); }
      else { const j = deck.findIndex(c=>c.suit===cardAtStart.suit && c.rank===cardAtStart.rank); if(j>=0) deck.splice(j,1); }
      discard.push(cardAtStart);
      showAction(cardAtStart);
      render();
      peek=null;
    }, 200);
  } else {
    back.style.transition = 'transform .16s ease-in'; back.style.transform = 'rotateX(0deg)';
    setTimeout(()=>{ wrap.remove(); peek=null; }, 140);
  }
}
function cancelPeek(){ if(!peek || peek.finishing) return; peek.wrap.remove(); peek=null; }

// --- start when a sprite is ready, with safe fallbacks ---
elHearts.onload = () => { if(!window._inited){ window._inited=true; init(); } };
document.addEventListener('DOMContentLoaded', ()=>{ setTimeout(()=>{ if(!window._inited){ window._inited=true; init(); } }, 300); });
window.addEventListener('load', ()=>{ if(!window._inited){ window._inited=true; init(); } });
