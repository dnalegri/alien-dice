/* The battle screen. AlienBattle(DATA, mount): where the ships are, how fast they are closing, and what is broken. See README.md. */
(function(){
const CSS=`*{box-sizing:border-box}:host{--g:#7fe0c0;--d:#3d7a69;--a:#ffb02e;--r:#ff5536;--t:#d8f5ea;display:block;background:#050807;color:#8fb3a6;font:400 16px/1.4 Deckbit,monospace}
main{max-width:960px;margin:0 auto;padding:14px 16px 18px}
#view{position:relative;overflow:hidden;background:#07100e;border:1.5px solid #6d8a80}#view svg{display:block;width:100%}
#view:before{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 90px 10px #020403;z-index:1}
#rg{position:absolute;left:20px;top:14px;z-index:2;font-size:32px;line-height:1;color:#f1fffa}#rg small{display:block;font-size:16px;color:var(--g);margin-top:8px}
#rd{position:absolute;right:20px;top:18px;z-index:2;color:var(--g)}
.seg{stroke:var(--d);stroke-opacity:.55;stroke-width:1.3;stroke-dasharray:2 7}.star{fill:#b9d8cc}
.us{color:var(--t)}.them{color:var(--a)}.hull{fill:currentColor;fill-opacity:.2;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}.next .hull{fill:none;stroke-opacity:.45;stroke-dasharray:3 5}
.wake{stroke:currentColor;stroke-opacity:.55;stroke-width:1.7;stroke-dasharray:2 6;fill:none}.lock{fill:none;stroke:var(--r);stroke-width:2.4}
.ping{fill:none;stroke:currentColor;stroke-width:2;transform-box:fill-box;transform-origin:center;animation:pg 2.6s ease-out infinite}@keyframes pg{0%{transform:scale(.25);opacity:1}100%{transform:scale(1.7);opacity:0}}
.span{stroke:#fff;stroke-opacity:.55;stroke-width:1.4;fill:none}.sh{transition:transform 1.8s cubic-bezier(.4,0,.2,1)}
#ph{display:grid;grid-template-columns:repeat(5,1fr);margin-top:12px;text-align:center;color:#5f8075}#ph div{padding:9px 2px 8px;border-top:3px solid #1d3730}#ph .now{color:#fff;border-color:var(--g)}#ph .me{position:relative}#ph .me:before{content:'';position:absolute;left:50%;top:-15px;margin-left:-7px;border:7px solid transparent;border-top:9px solid #fff;border-bottom:0}
#two{display:grid;grid-template-columns:1fr 1fr;gap:6px 44px;margin-top:16px}h2{font:400 22px/1.2 Deckbit,monospace;margin:0 0 6px;color:var(--t)}.them h2{color:var(--a)}
.r{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:27px}.r b{font-weight:400;color:#fff}.tk{display:inline-flex;gap:3px;vertical-align:-3px;margin-right:10px}.tk i{width:7px;height:17px;background:#1b2b27}.tk i.on{background:var(--g)}.them .tk i.on{background:var(--a)}.tk.low i.on{background:var(--r)}
.bad,.bad b{color:var(--r)}#last{margin:14px 0 0;color:var(--t);font-size:17px;min-height:24px}#last:empty{display:none}
@media(max-width:560px){main{padding:8px 8px 14px}#two{gap:6px 22px}h2{font-size:18px}.tk{gap:2px;margin-right:7px}.tk i{width:4px;height:14px}#ph{font-size:13px}#rg{left:14px;font-size:26px}#rd{right:14px}.r{font-size:15px;gap:6px}}@media(max-width:440px){#two{grid-template-columns:1fr;gap:14px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
const HTML=`<main><div id="view"><div id="rg" aria-live="polite"></div><div id="rd"></div></div><div id="ph" aria-label="Order of the turn"></div><div id="two"></div><p id="last"></p></main>`;
/* fonts belong to the page, everything else lives in the widget's own shadow root, so two widgets can share a page */
const sheets=window.__alienFonts||(window.__alienFonts={});
function fonts(l){return Promise.race([Promise.all(l.map(u=>sheets[u]||(sheets[u]=new Promise(ok=>{const k=document.createElement('link');k.rel='stylesheet';k.href=u;k.onload=k.onerror=ok;document.head.append(k);})))),new Promise(ok=>setTimeout(ok,2500))]);}
function attach(mount){mount=mount||document.getElementById('alien')||document.body;const host=document.createElement('div');mount.append(host);const root=host.attachShadow({mode:'open'});root.innerHTML='<style>'+CSS+'</style>'+HTML;return root;}
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* a finished card is remembered under its own id where the page allows it, so reopening the chat can't change a result. No id, nothing remembered */
const keep=k=>({get(){if(!k)return null;try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},set(v){if(k)try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}});
const send=m=>{if(typeof sendPrompt!=='function')return false;try{sendPrompt(m);return true;}catch(e){return false;}},NOSEND='Could not send. Tell the Game Mother yourself.';
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'');
window.AlienBattle=function(DATA,mount){
const lettering=fonts([BASE+'fonts/fonts.css']);
const root=attach(mount),host=root.host,$=i=>root.getElementById(i);
DATA=DATA||{};const NS='http://www.w3.org/2000/svg',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ships are ours, drawn facing right in a 120 by 40 box */
const HULLS={hauler:'M4 14H12V8H22V14H28V10H42V14H46V10H60V14H64V10H78V14H84L92 9H108L116 17V23L108 31H92L84 26H78V30H64V26H60V30H46V26H42V30H28V26H22V32H12V26H4Z',gunship:'M4 12L20 9L26 14L58 12L70 6L78 13L112 18L118 20L112 22L78 27L70 34L58 28L26 26L20 31L4 28L10 20Z',small:'M28 13L38 10L44 14H74L88 17L94 20L88 23L74 27H44L38 31L28 28L33 20Z',station:'M52 2H68V12H92V16H110V24H92V28H68V38H52V28H28V24H10V16H28V12H52Z'};
const PH=['Command','Sensors','Movement','Attack','Repairs'],BAND=n=>n?n<2?'Short':n<3?'Medium':n<5?'Long':n<9?'Extreme':'Out of range':'Contact',cl=v=>Math.max(-4,Math.min(4,v));
const US=Object.assign({name:'Your ship',at:-4,speed:0,hull:0,max:0,look:'hauler'},DATA.us),TH=[].concat(DATA.them||[]).slice(0,3).map(o=>Object.assign({at:4,speed:0},o));[US,...TH].forEach(o=>{if(o.was==null)o.was=o.at;});
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e;};
let W=0;function draw(){const w=$('view').clientWidth;if(!w||w===W)return;const first=!W;W=w;const old=$('view').querySelector('svg');if(old)old.remove();const n=TH.length,H=(w<560?200:250)+Math.max(0,n-1)*62,k=Math.min(1.35,Math.max(.62,w/640)),step=(w-120*k-24)/8,X=s=>12+60*k+(cl(s)+4)*step,s=el('svg',{viewBox:`0 0 ${w} ${H}`,height:H,role:'img','aria-label':'Ship positions'},$('view'));
let q=7;const rn=()=>(q=q*16807%2147483647)/2147483647;for(let i=0;i<w/9;i++)el('circle',{cx:rn()*w,cy:rn()*H,r:rn()<.12?1.3:.7,class:'star',opacity:(.12+rn()*.4).toFixed(2)},s);for(let i=-4;i<5;i++)el('path',{d:`M${X(i)} 74V${H-10}`,class:'seg'},s);
const ship=(o,y,c,flip)=>{const seen=c==='us'||o.look&&HULLS[o.look],shape=(g,x)=>el('path',{d:HULLS[o.look]||HULLS.hauler,class:'hull',transform:`translate(${x} ${y}) scale(${flip?-k:k} ${k}) translate(-60 -20)`,'vector-effect':'non-scaling-stroke'},g);
if(o.speed&&!o.dead&&cl(o.at+o.speed)!==o.at){const a=X(o.at),b=X(o.at+o.speed),d=Math.sign(b-a),g=el('g',{class:c+' next'},s);if(Math.abs(b-a)>130*k)el('path',{d:`M${a+d*64*k} ${y}H${b-d*66*k}`,class:'wake'},g);if(seen)shape(g,b);else el('circle',{cx:b,cy:y,r:9,class:'wake'},g);}
const g=el('g',{class:c+' sh'},s);if(seen)shape(g,X(o.at));else{el('circle',{cx:X(o.at),cy:y,r:5,fill:'currentColor'},g);[0,1.3].forEach(d=>el('circle',{cx:X(o.at),cy:y,r:26,class:'ping',style:`animation-delay:-${d}s`},g));}
if(o.locked){const x=X(o.at),a=seen?(o.look==='small'?40:62)*k+8:32,b=seen?21*k+7:27,l=11;el('path',{d:`M${x-a} ${y-b+l}V${y-b}H${x-a+l}M${x+a-l} ${y-b}H${x+a}V${y-b+l}M${x+a} ${y+b-l}V${y+b}H${x+a-l}M${x-a+l} ${y+b}H${x-a}V${y+b-l}`,class:'lock'},g);}
if(first&&!calm&&o.was!==o.at){g.style.transition='none';g.style.transform=`translateX(${X(o.was)-X(o.at)}px)`;requestAnimationFrame(()=>requestAnimationFrame(()=>{g.style.transition='';g.style.transform='none';}));}};
const uy=H-36*Math.max(.9,k);TH.forEach((o,i)=>ship(o,(w<560?100:112)+i*62,'them',o.speed?o.speed<0:o.at>=US.at));ship(US,uy,'us',US.speed?US.speed<0:TH[0]&&TH[0].at<US.at);}
const near=TH.filter(o=>!o.dead).map(o=>Math.abs(o.at-US.at)).sort((a,b)=>a-b)[0];if(near!=null)$('rg').innerHTML=BAND(near)+`<small>${near?near+(near>1?' segments':' segment'):'Same segment'}</small>`;$('rd').textContent=DATA.round?'Stretch '+DATA.round:'';
$('ph').innerHTML=PH.map(p=>`<div class="${p===DATA.phase?'now':''}${p===DATA.seat?' me':''}"${p===DATA.phase?' aria-current="step"':''}>${p}${p===DATA.seat?'<span style="position:absolute;clip-path:inset(50%)">, your station</span>':''}</div>`).join('');
const tick=(n,m)=>`<span class="tk${n<=m/3?' low':''}" aria-hidden="true">${Array.from({length:Math.min(24,m)},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`,row=(a,b,c)=>`<div class="r${c?' bad':''}"><span>${a}</span><b>${b}</b></div>`;
const side=(o,c)=>`<div class="${c}"><h2>${esc(o.name||'Unknown ship')}</h2>${o.max?row('Hull',tick(o.hull,o.max)+esc(o.hull)):''}${o.armor!=null?row('Armor',esc(o.armor)):''}${row('Speed',Math.abs(o.speed))}${c==='them'?row('Target',o.locked?'Locked':'Not locked'):o.locked?row('Their lock','On you',1):''}${(o.notes||[]).map(x=>row(esc([].concat(x)[0]),esc([].concat(x)[1]||''))).join('')}${(o.hurt||[]).map(x=>row(esc([].concat(x)[0]),esc([].concat(x)[1]||''),1)).join('')}</div>`;
$('two').innerHTML=side(US,'us')+TH.map(o=>side(o,'them')).join('');$('last').textContent=DATA.last||'';
draw();new ResizeObserver(draw).observe($('view'));
};
})();
