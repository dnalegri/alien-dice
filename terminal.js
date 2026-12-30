/* The ship's terminal. AlienTerminal(DATA, mount). See README.md for every field. */
(function(){
const CSS=`*{box-sizing:border-box}:host{display:block;background:#060706;color:#a5aba4;font:400 21px VT323,monospace}
#case{max-width:860px;margin:0 auto;background:#11120f}
#scr{display:block;width:100%;height:auto;outline:0;touch-action:manipulation}
#foot{display:flex;align-items:center;gap:18px;height:62px;padding:0 26px 8px}
#vents{flex:1;height:16px;background:repeating-linear-gradient(90deg,#040504 0 4px,transparent 4px 11px)}
#lamp{width:10px;height:10px;border-radius:50%;background:#2c2015}#lamp.on{background:#ff8a1c;box-shadow:0 0 12px #ff7a1c99}#lamp.crit{background:#ff3414;box-shadow:0 0 16px #ff3414}
#pow{font:inherit;color:#d3d6ca;background:#25261f;border:0;border-bottom:4px solid #070806;padding:0 20px;height:42px;cursor:pointer}#pow:active{border-bottom-width:0;transform:translateY(3px)}
.quiet{font:inherit;color:#8b918a;background:none;border:0;padding:0;min-height:44px;cursor:pointer}.quiet:hover{color:#fff}
button:focus-visible{outline:2px solid #45ff80;outline-offset:3px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media(max-width:560px){#foot{height:54px;padding-bottom:6px;padding-left:14px;padding-right:14px;gap:14px}#vents{display:none}#lamp{margin-left:auto;order:9}}`;
const HTML=`<div id="case"><canvas id="scr" tabindex="0" role="img" aria-label="Ship's computer. Its text is read out below."></canvas><div id="foot"><button id="pow">Power</button><button id="snd" class="quiet">Sound on</button><button id="bye" class="quiet">Step away</button><div id="vents" aria-hidden="true"></div><div id="lamp" aria-hidden="true"></div></div></div>
<nav class="sr" id="nav" aria-label="Ship's computer"></nav><div class="sr" id="live" aria-live="polite"></div>`;
/* fonts belong to the page, everything else lives in the widget's own shadow root, so two widgets can share a page */
const sheets=window.__alienFonts||(window.__alienFonts={});
function fonts(l){return Promise.race([Promise.all(l.map(u=>sheets[u]||(sheets[u]=new Promise(ok=>{const k=document.createElement('link');k.rel='stylesheet';k.href=u;k.onload=k.onerror=ok;document.head.append(k);})))),new Promise(ok=>setTimeout(ok,2500))]);}
function attach(mount){mount=mount||document.getElementById('alien')||document.body;const host=document.createElement('div');mount.append(host);const root=host.attachShadow({mode:'open'});root.innerHTML='<style>'+CSS+'</style>'+HTML;return root;}
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* a finished card is remembered under its own id where the page allows it, so reopening the chat can't change a result. No id, nothing remembered */
const keep=k=>({get(){if(!k)return null;try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},set(v){if(k)try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}});
const send=m=>{if(typeof sendPrompt!=='function')return false;try{sendPrompt(m);return true;}catch(e){return false;}},NOSEND='Could not send. Tell the Game Mother yourself.';
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'');
window.AlienTerminal=function(DATA,mount){
const lettering=fonts(['https://cdn.jsdelivr.net/npm/@fontsource/vt323@5/400.css']);
const root=attach(mount),host=root.host,$=i=>root.getElementById(i);
const D0=DATA||{};const scr=$('scr'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=(host.clientWidth||innerWidth)<560,rnd=(a,b)=>a+Math.random()*(b-a),now=()=>performance.now();
const C=small?32:64,R=small?23:27,CW=14,CH=26,W=C*CW,H=R*CH,ED=small?.032:.066,mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const bx=mkc(W,H),g=bx.getContext('2d'),bm=mkc(W>>3,H>>3),bg=bm.getContext('2d');bg.imageSmoothingQuality='high';
let st='off',style=D0.style==='columns'?'columns':'folders',lvl=Math.max(0,Math.min(2,D0.level|0)),dmg=0,page='',lines=[],shown=0,sel=0,seen=0,hot=[],on=0,tear=0,nextTear=0,beat=0,dead=0,wait=0,job=0,tape=null,keys=false;
/* up to six pages. k is the key to press */
const PG=(D0.pages||[]).slice(0,6).map(p=>Object.assign({n:'File',group:'Read'},p,{k:String(p.k||p.n||'?')[0].toUpperCase()})),of=k=>PG.find(p=>p.k===k)||{},cnt={},TP=(PG.find(p=>p.tape)||{}).tape||{lines:['']};
/* ---------- sound: everything the screen says goes through one small, cheap speaker ---------- */
let ax,out,spk,room,hum,snd=true;
function wake(){try{if(!ax){ax=new(window.AudioContext||webkitAudioContext)();const lim=ax.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=8;out=ax.createGain();out.gain.value=snd?.7:0;out.connect(lim).connect(ax.destination);
const hp=ax.createBiquadFilter(),pk=ax.createBiquadFilter(),lp=ax.createBiquadFilter();hp.type='highpass';hp.frequency.value=230;pk.type='peaking';pk.frequency.value=1500;pk.gain.value=7;lp.type='lowpass';lp.frequency.value=4300;spk=hp;hp.connect(pk).connect(lp).connect(out);
const n=ax.sampleRate*.5|0,ir=ax.createBuffer(2,n,ax.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,5);}room=ax.createConvolver();room.buffer=ir;const rg=ax.createGain();rg.gain.value=.22;lp.connect(room);room.connect(rg).connect(out);}
if(ax.state!=='running')ax.resume();}catch(e){ax=null;}}
const T=()=>ax.currentTime+.005,can=()=>ax&&snd;
function noise(t,d,type,f,q,v,to,att=.002){const n=ax.createBufferSource(),b=ax.createBuffer(1,ax.sampleRate*(d+.02)|0,ax.sampleRate),a=b.getChannelData(0),fl=ax.createBiquadFilter(),m=ax.createGain();for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;n.buffer=b;fl.type=type;fl.frequency.value=f;fl.Q.value=q;m.gain.setValueAtTime(.0001,t);m.gain.exponentialRampToValueAtTime(v,t+att);m.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(fl).connect(m).connect(to||out);n.start(t);n.stop(t+d+.02);}
function tone(t,type,f,v,d,o={}){const s=ax.createOscillator(),m=ax.createGain(),a=o.a||.003,h=o.hold||0;s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+a+h+d);m.gain.setValueAtTime(.0001,t);m.gain.exponentialRampToValueAtTime(v,t+a);m.gain.setValueAtTime(v,t+a+h);m.gain.exponentialRampToValueAtTime(.0001,t+a+h+d);s.connect(m).connect(o.out||spk);s.start(t);s.stop(t+a+h+d+.03);}
/* a second, bigger speaker for the low warnings, because the small one cannot go this deep */
function deep(){const l=ax.createBiquadFilter();l.type='lowpass';l.frequency.value=620;l.Q.value=.9;l.connect(out);const g=ax.createGain();g.gain.value=.3;l.connect(g).connect(room);return l;}
const F={
key(){const t=T(),u=rnd(.92,1.08);noise(t,.018,'bandpass',2900*u,1.6,.5);noise(t+.004,.05,'lowpass',330*u,1,.9);tone(t,'sine',150*u,.2,.05,{out});noise(t+.075,.016,'bandpass',2200*u,2,.2);},
move(){const t=T(),u=rnd(.94,1.06);noise(t,.03,'bandpass',620*u,1.8,1.1);noise(t,.045,'lowpass',240*u,1.2,1.7);tone(t,'triangle',128*u,.3,.045,{to:88,out});},
pick(){const t=T()+.055,u=rnd(.96,1.04);noise(t,.04,'bandpass',480*u,1.6,.95);noise(t,.075,'lowpass',190*u,1.3,1.5);tone(t,'triangle',104*u,.36,.075,{to:62,out});noise(t+.05,.03,'bandpass',820*u,2,.3);},
type(){noise(T(),.008,'bandpass',rnd(2600,3600),4,.09,spk);},
/* refused: a low slab of tone that drops, a bolt going home, then nothing */
deny(){const t=T()+.05;tone(t,'sawtooth',98,.3,.05,{a:.004,hold:.34,out:deep()});tone(t,'square',92.5,.2,.05,{a:.004,hold:.34,out:deep()});const b=t+.46;noise(b,.03,'bandpass',900,1.5,.8);noise(b,.17,'lowpass',210,1.2,2);tone(b,'sine',82,.75,.42,{to:31,out});tone(b,'triangle',164,.22,.13,{to:70,out});noise(b+.075,.05,'lowpass',420,1.5,.7);noise(b,.5,'bandpass',300,.8,.16,room);},
seek(){const t=T();for(let i=0,q=t;i<5;i++){noise(q,.02,'bandpass',rnd(480,760),4,.42);q+=rnd(.03,.075);}},
timeout(){const t=T();noise(t,.42,'bandpass',2300,.5,.42,spk,.02);noise(t+.12,.09,'highpass',3000,.7,.3,spk);[0,.13,.26].forEach(d=>tone(t+.46+d,'square',392,.13,.01,{hold:.06}));},
boot(){const t=T();noise(t,.05,'lowpass',420,1,1.6);noise(t,.02,'bandpass',2100,2,.8);tone(t,'sine',68,.8,.35,{to:40,out});tone(t+.05,'sawtooth',50,.28,.75,{a:.02,to:47,out});tone(t+.05,'triangle',100,.3,.7,{a:.02,out});tone(t+.12,'sine',2400,.012,.5,{a:.7,to:7400,out});noise(t+.1,.7,'highpass',5000,.5,.05,out,.3);},
chime(){const t=T();[[523.25,0],[783.99,.13]].forEach(([f,d])=>{tone(t+d,'triangle',f,.34,.75,{hold:.05});tone(t+d,'sine',f*2.01,.07,.4);});},
off(){const t=T(),D=1.25;noise(t,.05,'lowpass',380,1,1.5);
/* static that sinks as the tube loses power */
const n=ax.createBufferSource(),b=ax.createBuffer(1,ax.sampleRate*1.5|0,ax.sampleRate),a=b.getChannelData(0);let h=1;for(let i=0;i<a.length;i++){if(i%700===0)h=Math.random()<.16+.4*i/a.length?.12:1;a[i]=(Math.random()*2-1)*h;}n.buffer=b;const f=ax.createBiquadFilter(),g=ax.createGain();f.type='bandpass';f.Q.value=.75;f.frequency.setValueAtTime(5200,t);f.frequency.exponentialRampToValueAtTime(130,t+D);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.75,t+.03);g.gain.linearRampToValueAtTime(.5,t+D*.6);g.gain.exponentialRampToValueAtTime(.0001,t+D+.1);n.connect(f).connect(g).connect(out);n.start(t);n.stop(t+D+.15);
tone(t,'sawtooth',310,.13,D,{to:21,out:deep()});tone(t,'triangle',196,.42,D,{to:19,out});tone(t,'sine',3400,.035,D*.75,{to:70,out});for(let i=0;i<7;i++)noise(t+.12+i*i*.021,.012,'bandpass',rnd(1200,4200),2,.4);
noise(t+D+.02,.09,'lowpass',240,1.2,1.7);tone(t+D+.02,'sine',62,.6,.3,{to:28,out});},
/* a loose wire: a rough mains buzz that cuts in and out, never a snap */
zap(k){const t=T(),D=k>1?.52:.34,hz=k>1?100:120,g=ax.createGain(),bp=ax.createBiquadFilter(),lp=ax.createBiquadFilter();bp.type='peaking';bp.frequency.value=640;bp.gain.value=9;bp.Q.value=.8;lp.type='lowpass';lp.frequency.value=k>1?1900:1500;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(k>1?.34:.24,t+.025);for(let q=.07;q<D-.08;q+=rnd(.05,.11))g.gain.linearRampToValueAtTime(Math.random()<.3?.07:rnd(.2,k>1?.38:.28),t+q);g.gain.linearRampToValueAtTime(0,t+D);bp.connect(lp).connect(g).connect(out);
[[hz,'sawtooth',.5],[hz*2.01,'square',.2],[hz*1.007,'sawtooth',.3]].forEach(([f,y,v])=>{const o=ax.createOscillator(),q=ax.createGain();o.type=y;o.frequency.value=f;q.gain.value=v;o.connect(q).connect(bp);o.start(t);o.stop(t+D+.02);});
const n=ax.createBufferSource(),b=ax.createBuffer(1,ax.sampleRate*(D+.05)|0,ax.sampleRate),a=b.getChannelData(0),per=ax.sampleRate/hz;for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-(i%per)/per,2.2);n.buffer=b;const h=ax.createGain();h.gain.value=.5;n.connect(h).connect(bp);n.start(t);},
/* one note, very low, the same every time. The quiet upper layer is only there so small speakers can still hint at it */
alarm(){const t=T(),l=ax.createBiquadFilter(),g=ax.createGain();l.type='lowpass';l.Q.value=.8;l.frequency.setValueAtTime(90,t);l.frequency.linearRampToValueAtTime(260,t+.16);l.frequency.linearRampToValueAtTime(110,t+1.25);l.connect(out);g.gain.value=.35;l.connect(g).connect(room);
[[41.2,.36],[41.55,.3]].forEach(([f,v])=>tone(t,'sawtooth',f,v,.4,{a:.05,hold:.78,out:l}));tone(t,'sine',41.2,.34,.45,{a:.05,hold:.78,out});tone(t,'square',82.4,.16,.35,{a:.05,hold:.7,out:l});}};
const play=(k,...a)=>{if(can())try{F[k](...a);}catch(e){console.error(e);}};
function humOn(){if(!ax||hum)return;const m=ax.createGain(),lp=ax.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;m.gain.setValueAtTime(.0001,ax.currentTime);m.gain.exponentialRampToValueAtTime(.1,ax.currentTime+1.6);const os=[60,120.4,180].map((f,i)=>{const o=ax.createOscillator(),q=ax.createGain();o.type=i?'triangle':'sawtooth';o.frequency.value=f;q.gain.value=[.3,.22,.08][i];o.connect(q).connect(lp);o.start();return o;});const n=ax.createBufferSource(),b=ax.createBuffer(1,ax.sampleRate*2,ax.sampleRate),d=b.getChannelData(0);let y=0;for(let i=0;i<d.length;i++)d[i]=y=y*.96+(Math.random()*2-1)*.09;n.buffer=b;n.loop=true;n.connect(lp);n.start();lp.connect(m).connect(out);hum={m,os,n,sag(k){const t=ax.currentTime;os.forEach((o,i)=>o.frequency.setTargetAtTime([60,120.4,180][i]*(1-k*.16),t,.5));m.gain.setTargetAtTime(.1+k*.08,t,.4);}};hum.sag(lvl/2);}
function humOff(){if(!hum)return;const h=hum,t=ax.currentTime;hum=null;h.m.gain.cancelScheduledValues(t);h.m.gain.setTargetAtTime(.0001,t+.5,.25);h.os.forEach(o=>{o.frequency.cancelScheduledValues(t);o.frequency.setValueAtTime(o.frequency.value,t);o.frequency.exponentialRampToValueAtTime(16,t+1.2);});h.os.concat(h.n).forEach(o=>o.stop(t+1.8));}
/* ---------- the tape: one list of syllables drives the static, the wave and the words together ---------- */
const TAPE=TP.lines;
const SY=(()=>{const o=[];let t=1.15,c=0;TAPE.forEach((l,li)=>{l.split(' ').forEach((w,wi,a)=>{const n=Math.max(1,Math.round(w.replace(/\W/g,'').length/3));for(let k=0;k<n;k++){const d=.125+((li*7+wi*5+k*3)%5)*.017;o.push({t,d,line:li,c:Math.round(w.length*(k+1)/n)+(a.slice(0,wi).join(' ').length+(wi?1:0)),v:.55+((li*3+wi*7+k)%5)*.11,f:((li*5+wi*3+k*4)%6)});t+=d;}t+=/[.,]$/.test(w)?.34:.045;});t+=.42;});return o;})();
const CUT=SY[SY.length-1].t+.15,END=CUT+(TP.knocks?2.2+TP.knocks:1.2),KNOCK=Array.from({length:TP.knocks||0},(_,i)=>CUT+1.9+i);
function tapeStart(){tapeStop(true);tape={t0:now()+60,done:false,nodes:null};if(!ax)return;const t=ax.currentTime+.06,m=ax.createGain();m.connect(spk);tape.nodes=m;tape.src=[];
noise(t,.05,'lowpass',500,1,1.3,out);noise(t+.09,.03,'bandpass',1500,2,.6,out);
const n=ax.createBufferSource(),b=ax.createBuffer(1,ax.sampleRate*2,ax.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*.5;n.buffer=b;n.loop=true;const hg=ax.createGain(),hf=ax.createBiquadFilter();hf.type='bandpass';hf.frequency.value=2700;hf.Q.value=.4;hg.gain.setValueAtTime(.0001,t);hg.gain.linearRampToValueAtTime(.12,t+.5);hg.gain.setValueAtTime(.12,t+CUT);hg.gain.linearRampToValueAtTime(.55,t+CUT+.04);hg.gain.linearRampToValueAtTime(.1,t+CUT+.7);n.connect(hf).connect(hg).connect(m);
const sf=ax.createBiquadFilter(),sg=ax.createGain();sf.type='bandpass';sf.frequency.value=1150;sf.Q.value=.6;sg.gain.value=0;n.connect(sf).connect(sg).connect(m);
/* no voice: the static swells and catches where the words are */
SY.forEach(s=>{const q=t+s.t;sf.frequency.setTargetAtTime(800+s.f*170,q,.03);sg.gain.setTargetAtTime(s.v*.62,q,.02);sg.gain.setTargetAtTime(.05,q+s.d*.7,.035);if(s.f%3===1)noise(q,.018,'highpass',2600,.7,.24,m);});
sg.gain.setTargetAtTime(0,t+CUT,.01);KNOCK.forEach(k=>{noise(t+k,.09,'lowpass',420,2,1.5,m);tone(t+k,'triangle',310,.3,.16,{to:260,out:m});});noise(t+END,.04,'lowpass',600,1,1.2,out);
[n].forEach(o=>{o.start(t);o.stop(t+END);tape.src.push(o);});}
function tapeStop(q){if(!tape)return;const p=tape;tape=null;if(p.nodes&&!p.done){p.nodes.gain.setTargetAtTime(0,ax.currentTime,.02);p.src.forEach(o=>{try{o.stop(ax.currentTime+.1);}catch(e){}});if(!q)noise(T(),.04,'lowpass',600,1,1.2,out);}}
const tapeAt=()=>tape?(tape.done?END:(now()-tape.t0)/1000-(ax?Math.min(.3,ax.outputLatency||0):0)):0;
/* ---------- words. All of these are samples ---------- */
let P0;/* on a phone there is one thing at a time: home is the greeting and a big menu, and a page gets the whole screen and a way back */
const MB=20.2,MP=style==='columns'?1.75:2.75,MN=style==='columns'?PG.length:Math.ceil(PG.length/2),MY=MB-MN*MP;
const pane=()=>P0=small?page?{x:1.5,y:5.4,w:C-3,h:MB-5.4}:{x:1.5,y:4.2,w:C-3,h:MY-4.6}:style==='columns'?{x:2,y:10,w:C-4,h:13}:{x:24,y:7.6,w:38,h:14};
const wrap=(t,W=P0.w)=>{const o=[];String(t).split('\n').forEach(q=>{const hi=q[0]==='!',p=hi?q.slice(1):q,at=o.length;let l='';p.split(' ').forEach(w=>{if((l+' '+w).trim().length>W-1){o.push(l);l=w;}else l=l?l+' '+w:w;});o.push(l);if(hi)for(let i=at;i<o.length;i++)o[i]='!'+o[i];});return o;};
const row=(a,b='',c='')=>P0.w<50?a.padEnd(15)+b.padEnd(8)+c:a.padEnd(24)+b.padEnd(16)+c;
const headOf=()=>page?of(page).head||of(page).n:D0.hello&&D0.hello.head||'Ready',home=()=>wrap(small?String(D0.hello&&D0.hello.text||'Pick one.').replace(/press a letter/i,'Pick one'):D0.hello&&D0.hello.text||'Press a letter.');
/* a page can change each time it is opened: again[0] is the second time, again[1] the third, and the last one repeats */
/* crew files: a page with files:[{name,job,pic,text}] opens as a numbered list, and each one opens as a photo with its text beside it */
let file=-1,fsel=-1,fat=0;const seenF={},PIC={},PW=()=>small?11:13.5,PH=()=>small?8:10.2,fw=()=>P0.w-PW()-1.6;
/* a long file on a phone: beside the photo while there is photo, then the full width under it */
let under=false;const flow=(o,t)=>{String(t).split('\n').forEach(q=>{const hi=q[0]==='!',W=()=>(o.length-1<PH()+.3?fw():P0.w)-1;let l='',w0=W();const add=()=>{o.push((hi?'!':'')+l);w0=W();};(hi?q.slice(1):q).split(' ').forEach(w=>{if((l+' '+w).trim().length>w0){add();l=w;}else l=l?l+' '+w:w;});add();});return o;};
/* more than fits on a phone goes on a second screen */
let parts=[],part=0;const split=l=>{if(!small||l[0]==='#WAVE')return[l];const F=of(page).files,cost=(q,i)=>q==='#PHOTO'?0:q==='#MAP'?10.3:F&&file<0&&i<F.length?rowH(F):1;if(l.reduce((a,q,i)=>a+cost(q,i),0)<=P0.h)return[l];const o=[[]];let u=0;l.forEach((q,i)=>{const c=cost(q,i);if(u+c>P0.h-2&&o[o.length-1].length){o.push([]);u=0;if(!q.trim())return;}o[o.length-1].push(q);u+=c;});return o;},rowH=F=>small?Math.min(1.75,14.6/Math.min(9,F.length)):1.4;
function more(){play('key');part=(part+1)%parts.length;lines=parts[part];shown=0;acc=0;say();}
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
/* the photo is turned to grey, its contrast is stretched, and it is printed in dots, the way a cheap ship's screen would */
const drawn=f=>f.pic.indexOf('crew/')===0,bad=f=>f.pic+(f.gone==='dead'&&drawn(f)?'_gone':'');/* gone:'dead' tears a realistic photo and turns a drawn one negative. gone:'missing' fades either kind. gone:'locked' is a file the company won't open, so the photo stops loading at the eyes. Nothing on the page says why */
function photo(f){if(!f.pic)return null;const K=bad(f),C=K+(f.gone?' '+f.gone:'');if(PIC[C]!==undefined)return PIC[C];PIC[C]=0;const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const S=small?2:2,w=Math.round(PW()*CW/S),h=Math.round(PH()*CH/S),c=mkc(w,h),q=c.getContext('2d',{willReadFrequently:true}),z=Math.max(w/im.width,h/im.height),dw=im.width*z,dh=im.height*z;q.drawImage(im,(w-dw)/2,(h-dh)*.3,dw,dh);const d=q.getImageData(0,0,w,h),a=d.data,L=[];for(let i=0;i<a.length;i+=4)L.push(a[i]*.3+a[i+1]*.59+a[i+2]*.11);const s=[...L].sort((x,y)=>x-y),lo=s[s.length*.03|0],hi=s[s.length*.98|0]||255;L.forEach((v,i)=>{const x=i%w,y=i/w|0,u=Math.max(0,Math.min(1,(v-lo)/Math.max(1,hi-lo))),t=Math.pow(u,.85)*(f.gone==='missing'?.34:1),on=t>(BAY[(y&3)*4+(x&3)]+.5)/16;a[i*4]=255;a[i*4+1]=a[i*4+2]=0;a[i*4+3]=on?235:t*70;});q.putImageData(d,0,0);if(f.gone==='dead'&&!drawn(f)){const z=mkc(w,h),e=z.getContext('2d');let y=0,n=0;const B=[14,5,9,4,18,3,7,22,4,11,6,30];while(y<h){const b=B[n%B.length],dx=[0,9,-16,0,4,-30,14,0,22,-7,0,-12][n%12];if(n%12!==5&&n%12!==8)e.drawImage(c,0,y,w,b,dx,y,w,b);y+=b;n++;}q.clearRect(0,0,w,h);q.drawImage(z,0,0);}const o=mkc(w*S,h*S),r=o.getContext('2d');r.imageSmoothingEnabled=false;r.drawImage(c,0,0,o.width,o.height);PIC[C]=o;}catch(e){PIC[C]=null;}};im.onerror=()=>PIC[C]=null;im.src=/^(https:|data:)/.test(f.pic)?f.pic:BASE+K+'.webp';return 0;}
function drawPhoto(f){const im=photo(f),x=P0.x*CW,y=P0.y*CH,w=PW()*CW,h=PH()*CH;g.strokeStyle=ink(.8);g.lineWidth=2;g.strokeRect(x,y,w,h);if(im&&!fat)fat=now();if(im){const stop=f.gone==='locked',k=Math.min(stop?.37:1,calm?1:(now()-fat)/1500),H2=Math.floor(im.height*k/4)*4;if(H2>0)g.drawImage(im,0,0,im.width,H2,x,y,w,h*H2/im.height);if(k<1){const held=stop&&k>=.37;if(!held||calm||now()%1400<900){g.fillStyle=ink(1);g.fillRect(x,y+h*k-2,w,4);}if(!held&&Math.random()<.35)play('type');}}else{const t=im===0?'Loading':'No photo';put(P0.x+(PW()-t.length)/2,P0.y+PH()/2-.5,t,.6);}}
const listOf=p=>p.files.slice(0,9).map((f,i)=>(i+1)+'  '+(small?String(f.name).slice(0,P0.w-4):String(f.name).slice(0,16).padEnd(17)+String(f.job||'').slice(0,P0.w-21)));
function openFile(i){const p=of(page),f=p.files&&p.files[i];if(!f||st!=='on')return;wake();play('key');play('pick');setTimeout(()=>play('seek'),160);clearTimeout(job);wait=0;file=i;fat=0;seenF[f.name]=1;shown=0;acc=0;pane();let o=['#PHOTO',...wrap(f.name,fw()),...(f.job?wrap(f.job,fw()):[]),''];under=false;if(f.text){const a=o.concat(wrap(f.text,fw()));under=small&&a.length-1>P0.h;o=under?flow(o,f.text):a;}parts=split(o);part=0;lines=parts[0];say();}
function words(p,again){if(p.files){cnt[p.k]=(cnt[p.k]||0)+1;return[...listOf(p),...(p.text?['',...wrap(p.text)]:[])];}if(!again)cnt[p.k]=(cnt[p.k]||0)+1;const n=cnt[p.k]||1,o=[];if(p.tape)return['#WAVE'];if(p.plan)o.push('#MAP');(p.rows||[]).forEach(r=>o.push(r[0][0]==='!'?'!'+row(r[0].slice(1),r[1],r[2]).trimEnd():row(...r).trimEnd()));const t=n>1&&p.again?p.again[Math.min(n-2,p.again.length-1)]:p.text;if(t){if(p.rows)o.push('');o.push(...wrap(t));}return o;}
const BOOT=D0.boot||['Power                ok','Memory               ok','Door control         ok'];
/* ---------- drawing. Red channel is normal ink, green channel is warning ink ---------- */
const ink=(b,a)=>a?'rgba(0,255,0,'+b+')':'rgba(255,0,0,'+b+')',JUNK='#%/=+:<>*';
const ch=c=>tear&&lvl>1&&Math.random()<.05?JUNK[Math.random()*9|0]:c;
const put=(x,y,t,b=1,a)=>{g.fillStyle=ink(b,a);for(let i=0;i<t.length;i++)if(t[i]!==' ')g.fillText(ch(t[i]),(x+i)*CW+CW/2,y*CH+CH/2+1);};
const inv=(x,y,t,b=1,a)=>{g.fillStyle=ink(b,a);g.fillRect(x*CW,y*CH+1,t.length*CW,CH-2);g.fillStyle='#000';for(let i=0;i<t.length;i++)g.fillText(ch(t[i]),(x+i)*CW+CW/2,y*CH+CH/2+1);};
const box=(x,y,w,h,b=.8,lw=2,a)=>{g.strokeStyle=ink(b,a);g.lineWidth=lw;g.strokeRect(x*CW,y*CH,w*CW,h*CH);};
function map(X0,Y0,WW,rows){const k=WW*CW/680,sy=rows*CH/262,x0=X0*CW,y0=Y0*CH,tiny=WW<44;const r=(a,b,c,d,o=1,al)=>{g.strokeStyle=ink(o,al);g.lineWidth=2.4;g.strokeRect(x0+a*k,y0+b*sy,(c-a)*k,(d-b)*sy);},t=(s,a,b,o=1,al)=>{g.fillStyle=ink(o,al);g.save();g.font=(small?23:tiny?19:25)+'px VT323';g.fillText(s,x0+a*k,y0+b*sy);g.restore();};
const p=of(page).plan;(p.rooms||[]).forEach(([n,a,b,c,d,o={}])=>{r(a,b,c,d,o.dim?.45:1,o.bad);const q=o.at||[(a+c)/2,(b+d)/2];t(tiny&&o.short||n,q[0],q[1],o.dim?.5:1,o.bad);});g.fillStyle=ink(1);(p.doors||[]).forEach(([a,b])=>g.fillRect(x0+(a-11)*k,y0+b*sy,22*k,22*sy));
g.save();g.setLineDash([3,5]);g.strokeStyle=ink(.6);g.lineWidth=2;g.beginPath();(p.vents||[]).forEach(([a,b,c])=>{g.moveTo(x0+a*k,y0+b*sy);g.lineTo(x0+c*k,y0+b*sy);});g.stroke();g.restore();
if(p.you){const [a,b]=p.you;g.fillStyle=ink(1);g.fillRect(x0+(a-32)*k,y0+(b-15)*sy,64*k,30*sy);g.fillStyle='#000';g.save();g.font=(small?20:tiny?18:23)+'px VT323';g.fillText('YOU',x0+a*k,y0+(b+1)*sy);g.restore();}
if(p.dots&&p.dots.length&&(calm||now()%900<560)){const q=p.dots[Math.min((cnt[page]||1)-1,p.dots.length-1)];g.fillStyle=ink(1,lvl>1);g.beginPath();g.arc(x0+q[0]*k,y0+q[1]*sy,tiny?5.5:8,0,7);g.fill();}}
function wave(x,y,w){const t=Math.max(0,tapeAt()),n=w*2,mid=(y+1.5)*CH;for(let i=0;i<n;i++){const q=i/n*END,s=SY.find(s=>q>=s.t-.03&&q<s.t+s.d);let h=s?s.v*(.55+.45*Math.sin(i*2.7)**2):.04;if(q>CUT&&q<CUT+.5)h=.9;if(KNOCK.some(k=>Math.abs(q-k)<END/n))h=.75;const live=q<=t;g.fillStyle=ink(live?1:.34);g.fillRect(x*CW+i*7+1,mid-h*36,4,h*72);}
g.fillStyle=ink(1);g.fillRect(x*CW+t/END*w*CW,y*CH,2.5,3*CH);const m=Math.floor(t);put(x,y+3.3,(tape&&!tape.done?'Playing ':'Stopped ')+'0:'+String(m).padStart(2,'0'));if(small&&!(tape&&!tape.done)&&t>=END)put(x+w-13,y+3.3,'Tap to replay',.6);if(small)hot.push([x,y,w,4.5,PG.findIndex(q=>q.k===page)]);let yy=y+4.7;const Z=[];const cur=SY.filter(s=>s.t<=t).pop();TAPE.forEach((l,i)=>{if(!cur||i>cur.line)return;const f=i<cur.line?l:l.slice(0,cur.c);let o=wrap(l),k=f.length;o.forEach(p=>{if(k>0)Z.push(p.slice(0,k));else if(k>-2||i<cur.line)Z.push('');k-=p.length+1;});});(small?Z.slice(-8):Z).forEach(p=>{put(x,yy,p,1);yy++;});
if(TP.after&&t>CUT+.8)wrap(TP.after,small?P0.w+1:99).forEach((q,i)=>put(x,yy+.3+i,q,.6));}
const HL=(D0.readings||[]).slice(0,3);
function paint(){g.fillStyle=calm?'#000':'rgba(0,0,0,.4)';g.fillRect(0,0,W,H);if(on<=0)return;g.font='29px VT323';g.textAlign='center';g.textBaseline='middle';hot=[];
if(st==='boot'){lines.slice(0,shown).forEach((l,i)=>put(3,3+i*1.25,l,1,/answer/.test(l)));if(now()%600<350||calm)inv(3,3+shown*1.25,' ');return;}
if(st!=='on')return;pane();const pulse=calm||Math.sin(now()/382)>-.45,left=Math.max(0,(D0.left||0)-Math.floor((now()-dead)/1000)),clock=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
const tt=lvl&&D0.alert?' '+D0.alert:' '+(D0.name||'Ship\'s computer')+(small||!D0.note?'':'     '+D0.note),rr=lvl>1&&D0.left?clock+' left ':(D0.clock||'')+' ';
inv(1,1,tt.padEnd(C-2-rr.length)+rr,lvl>1&&!pulse?.55:1,lvl>0);
const off=k=>of(k).fails==='always',dimmed=k=>off(k)?.32:1;
if(small){if(page){const h=wrap(headOf(),C-9).slice(0,2);g.fillStyle=ink(1);g.fillRect(CW,2.7*CH,6*CW,1.6*CH);g.fillStyle='#000';[...'Back'].forEach((c,i)=>g.fillText(c,(2+i)*CW+CW/2,3.5*CH+1));h.forEach((t,i)=>put(8.4,h.length>1?2.5+i:3,t));g.fillStyle=ink(.6);g.fillRect(CW,4.75*CH,(C-2)*CW,2);hot.push([0,2.2,8,2.7,-1,null,leave]);}
else{put(P0.x,2.7,headOf(),1);PG.forEach(({k,n},i)=>{const f=style!=='columns',x=f?1+(i%2)*15.5:1,y=MY+(f?(i>>1):i)*MP,bw=f?14.5:C-2,bh=f?2.35:MP,h=keys&&sel===i;if(h){g.fillStyle=ink(1);g.fillRect(x*CW,y*CH,bw*CW,bh*CH);}else if(f)box(x,y,bw,bh,off(k)?.35:.85);else{g.fillStyle=ink(.4);g.fillRect(x*CW,y*CH,bw*CW,2);}
const t=String(n).slice(0,f?13:27),tx=f?x+(bw-t.length)/2:x+.6,ty=y+bh/2-.5;if(h){g.fillStyle='#000';for(let j=0;j<t.length;j++)g.fillText(ch(t[j]),(tx+j)*CW+CW/2,ty*CH+CH/2+1);}else put(tx,ty,t,dimmed(k));hot.push([x-.4,y-.15,bw+.8,f?MP:bh,i]);});}}
else if(style==='columns'){const it=(i,x,y)=>{const{k,n,long}=PG[i],t=k+'  '+(small?n:long||n);(sel===i||page===k)?inv(x,y,' '+t+' ',sel===i?1:.5):put(x+1,y,t,dimmed(k));hot.push([x,y-.1,t.length+2,1.2,i]);};
const G=[...new Set(PG.map(p=>p.group))].slice(0,3),w=small?13:18,bar=s=>{const n=Math.max(0,w-s.length-2);return'-'.repeat(n>>1)+' '+s+' '+'-'.repeat(n-(n>>1));},X=small?[1,18,18]:[2,23,42];let low=3;G.forEach((q,c)=>{let y=small&&c===2?low+.4:3;put(X[c]+1,y,bar(q),.6);y+=small?1.2:1;PG.forEach((p,i)=>{if(p.group===q){it(i,X[c],y);y+=small?1.25:1;}});if(c===1)low=y;});if(!small)for(let j=0;j<5;j++){put(20.5,3+j,':',.5);if(G.length>2)put(41,3+j,':',.5);}
put(1,P0.y-1.5,'L'+Array.from({length:C-4},(_,i)=>(i+1)%8?'-':'!').join('')+'R',.6);}
else{const BW=small?10.6:18,BH=small?2:2.5;let sx,sy;PG.forEach(({k,n},i)=>{const x=small?1+(i%3)*11.7:1,y=small?3.1+(i/3|0)*2.7:3.4+i*3.12,a=page===k,h=sel===i;if(h){g.fillStyle=ink(1);g.fillRect(x*CW,y*CH,BW*CW,BH*CH);g.fillStyle='#000';const s=small?n:k+'  '+n;for(let j=0;j<s.length;j++)g.fillText(ch(s[j]),((small?x+(BW-n.length)/2:x+.8)+j)*CW+CW/2,(y+BH/2)*CH+1);}else{box(x,y,BW,BH,off(k)?.3:a?1:.7,a?3.5:2);put(small?x+(BW-n.length)/2:x+.8,y+BH/2-.5,small?n:k+'  '+n,dimmed(k));}
if(a){sx=small?x+BW/2:x+BW;sy=small?y+BH:y+BH/2;}hot.push([x,y,BW,BH,i]);});
const hx=small?1:23,hy=small?9.2:3.4,hw=small?C-2:C-24,hh=small?1.8:2.5;box(hx,hy,hw,hh,.8);put(hx+1,hy+hh/2-.5,headOf());box(hx,P0.y-(small?.7:.9),hw,P0.h+(small?1:1.3),.8);
if(sx!=null){g.strokeStyle=ink(1);g.lineWidth=2.5;g.beginPath();if(small){g.moveTo(sx*CW,sy*CH);if(sy<6){const i=PG.findIndex(q=>q.k===page),gx=1+(i%3)*11.7+(i%3===2?-.55:11.15);g.lineTo(sx*CW,(sy+.35)*CH);g.lineTo(gx*CW,(sy+.35)*CH);g.lineTo(gx*CW,hy*CH);}else g.lineTo(sx*CW,hy*CH);}else{g.moveTo(sx*CW,sy*CH);g.lineTo(21*CW,sy*CH);g.lineTo(21*CW,(hy+hh/2)*CH);g.lineTo(hx*CW,(hy+hh/2)*CH);}g.stroke();
if(!calm&&!small){const a=(21-sx)*CW,b=Math.abs(sy-hy-hh/2)*CH,c=(hx-21)*CW,L=a+b+c,q=now()/5%(L+160);if(q<L){const px=q<a?sx*CW+q:q<a+b?21*CW:21*CW+q-a-b,py=q<a?sy*CH:q<a+b?sy*CH-(q-a)*Math.sign(sy-hy-hh/2):(hy+hh/2)*CH;g.fillStyle=ink(1);g.fillRect(px-4,py-4,8,8);}}}}
let lf=shown,y=P0.y,cx=P0.x,cy=y;const taped=!!of(page).tape;if(!small&&style==='columns'&&taped){put(P0.x,y-.4,headOf(),.7);y+=1;}
let li=-1,ox=0;const fl=of(page).files;for(const l of lines){li++;if(lf<=0)break;if(l==='#PHOTO'){drawPhoto(fl[file]);ox=PW()+1.6;continue;}if(under&&ox&&y>=P0.y+PH()+.3)ox=0;if(fl&&file<0&&!part&&li<fl.length&&li<9){const t=l.slice(0,lf);li===fsel?inv(P0.x,y,t.padEnd(P0.w-2)):put(P0.x,y,t);const rh=rowH(fl);hot.push([P0.x,y-(rh-1)/2,P0.w,rh,-1,li]);cx=P0.x+t.length;cy=y;lf-=l.length+1;y+=rh;continue;}if(l==='#WAVE'){wave(P0.x,y,P0.w-1);cy=-9;break;}if(l==='#MAP'){const n=small?10:9;map(P0.x,y,P0.w-(style==='columns'?0:1),n);y+=n+.3;lf-=10;cy=y;continue;}const hi=l[0]==='!',t=(hi?l.slice(1):l).slice(0,lf);hi?inv(P0.x+ox,y,t,1,true):put(P0.x+ox,y,t);cx=P0.x+ox+t.length;cy=y;lf-=t.length+1;y++;}
if(wait){const n=Math.min(12,(now()-wait)/90|0);put(P0.x,P0.y,'Reading'+'.'.repeat(n));}else if(cy>=0&&(calm||now()%1000<560))inv(cx,cy,' ');
if(small&&parts.length>1&&!wait){const t=part<parts.length-1?' More ':' Start over ',mx=C-1-t.length,my=(page?MB:MY)-1.5;inv(mx,my,t);hot.unshift([mx-1,my-.7,t.length+2,2.2,-1,null,more]);}
if(small&&page&&lines[0]==='!No answer')hot.push([1,P0.y,C-2,P0.h,PG.findIndex(q=>q.k===page)]);
/* ship readings, always on */
let x=1;const hy2=small?R-2.2:R-3.4;HL.forEach(h=>{const v=h[1],n=small?5:8,bad=v<40,mid=v<75;const s=h[0]+' ';put(x,hy2,s,.8);x+=s.length;for(let i=0;i<n;i++){g.fillStyle=ink(i<Math.round(v/100*n)?(bad&&!pulse?.4:1):.18,bad||(lvl&&mid));g.fillRect((x+i*(small?.62:.9))*CW,(hy2+.2)*CH,(small?.44:.62)*CW,.62*CH);}x+=n*(small?.62:.9)+(small?1.3:.6);if(!small){const q=String(v);bad?inv(x,hy2,q,pulse?1:.4,true):put(x,hy2,q);x+=q.length+3.5;}});
if(!small)put(1,R-1.9,file>=0?'Esc for the list, or press a number':of(page).files?'Press a number to open a file':taped?page+' plays it again, Esc stops':'Arrows to move, Enter to open, or press a letter',.5);}
/* ---------- the glass ---------- */
const gl=scr.getContext('webgl',{antialias:false,alpha:false});let U={},tx=[];
const BX=small?.026:.045,BY=small?.03:.06,IN=small?1.012:1.07;
const FS=`precision highp float;uniform sampler2D t,b;uniform vec2 r,s;uniform float T,P,D,K,E,L,A,Q;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n1(float x){float i=floor(x);return mix(h(vec2(i,3.)),h(vec2(i+1.,3.)),smoothstep(0.,1.,fract(x)));}
vec2 bend(vec2 v){v=v*2.-1.;v*=1.+vec2(${BX},${BY})*(v.yx*v.yx);return v*.5+.5;}
vec2 px(sampler2D q,vec2 u){if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec2(0.);return texture2D(q,u).rg;}
vec3 ph=vec3(.20,1.,.50);
vec3 col(vec2 c){vec3 w=mix(vec3(1.,.56,.10),vec3(1.,.24,.09),smoothstep(.5,1.,D));return ph*c.r+w*c.g*1.15;}
vec2 glow(vec2 u){vec2 a=vec2(0.);for(int i=0;i<14;i++){float f=float(i),g=f*2.399,m=(5.+f*3.6);a+=px(b,u+vec2(cos(g),sin(g))*m/s)*(1.-f/17.);}return a/7.4;}
vec3 wash(vec2 v){float p=A*(.55+.45*Q);float l=smoothstep(1.25,0.,length((v-vec2(-.05,.95))*vec2(.85,1.)))+.45*smoothstep(1.,0.,length(v-vec2(1.08,.05)));float bd=.72+.5*n1(v.y*7.+T*.35)*n1(v.y*19.-T*.8);return vec3(.62,.05,.035)*l*bd*p;}
float sd(vec2 p,vec2 h2,float k){vec2 d=abs(p)-h2+k;return length(max(d,0.))+min(max(d.x,d.y),0.)-k;}
void main(){vec2 f=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y);vec2 S=r-2.*E;vec2 v=(f-E)/S;float d=sd(f-r*.5,S*.5,S.x*.055);
float dim=1.-D*.16*(.5+.5*n1(T*5.))-K*.18;float gr=h(gl_FragCoord.xy+fract(T)*61.);vec3 o;
if(d<0.){vec2 q=(bend(v)-.5)*${IN}+.5;q.y=(q.y-.5)/max(P,.004)+.5;q.x=(q.x-.5)*mix(1.,1.+(1.-P)*.5,step(P,.999))+.5;vec2 z=q;
q.x+=sin(q.y*8.+T*1.6)*.0005+(h(vec2(floor(q.y*L),floor(T*30.)))-.5)*(.0007+.0016*D);
float bn=floor(q.y*17.+T*3.);q.x+=K*(step(.62,h(vec2(bn,floor(T*14.))))*(h(vec2(bn,9.))-.5)*.10);q.y+=K*.008*sin(T*40.);
float roll=fract(T*.055),by=exp(-pow((fract(v.y-roll+.5)-.5)*9.,2.));q.x+=by*D*.004;
float e=.9/s.x;vec2 c=px(t,q)*.62+px(t,q+vec2(e,0.))*.32+px(t,q-vec2(e,0.))*.24+px(t,q+vec2(e*2.4,0.))*.12;vec2 g=glow(q);
float sl=.5+.5*cos(q.y*L*6.28318);float bw=clamp(c.r+c.g,0.,1.);c*=mix(.42+.72*sl,.80+.28*sl,bw*.6);
vec3 hot=vec3(.55,.75,.62)*smoothstep(.55,1.3,g.r+c.r*.35)*c.r;
o=col(c)*1.02+hot*.42+col(g)*.62*(1.-.72*smoothstep(.45,.95,g.r+g.g))+col(px(b,q+vec2(.012,.016))+px(b,q-vec2(.014,.012)))*.05;
float lit=step(.02,P);vec2 e2=abs(v-.5)*2.;float vg=clamp(1.-.55*pow(length(e2*vec2(.72,.74)),3.2),0.,1.);
o+=ph*vec3(.7,1.,.9)*lit*(.050+.040*sl)*(1.+.6*by)*vg;o+=ph*(gr-.5)*(.085+.05*D+.25*K)*lit;o+=ph*by*(.018+.03*D)*lit;
o*=vg*dim*(.985+.015*sin(T*50.));o+=wash(v)*(.72+.5*sl)*lit;
o+=ph*2.4*(1.-P)*lit*exp(-pow((z.y-.5)*max(P,.004)*170.,2.));
o+=vec3(.030,.036,.034)*smoothstep(.75,0.,length((v-vec2(.24,.10))*vec2(1.,2.6)));
o*=smoothstep(0.,-S.x*.012,d)*.9+.1;}
else{vec2 c=clamp(v,0.,1.),m=c-(v-c)*1.6;float k=d/E;vec2 g=px(b,(bend(clamp(m,.02,.98))-.5)*${IN}+.5)*.5+glow((bend(clamp(m,.05,.95))-.5)*${IN}+.5)*.8;
float lip=smoothstep(.5,.0,k);float side=.5+.5*(v.y-.5);o=vec3(.018,.019,.016)+vec3(.052,.054,.046)*smoothstep(.44,.50,k)*(1.05-.45*v.y);
o+=(col(g)*.55+ph*.018*step(.02,P)+wash(c)*.55)*lip*dim;o+=(col(g)*.05+wash(c)*.14)*(1.-lip)*exp(-k*1.4);
o+=vec3(.05,.053,.047)*exp(-pow((k-.50)*22.,2.))*(1.2-v.y);o*=.93+.14*h(floor(gl_FragCoord.xy/1.5));}
gl_FragColor=vec4(o,1.);}`;
function setup(){const sh=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o;},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);'t b r s T P D K E L A Q'.split(' ').forEach(k=>U[k]=gl.getUniformLocation(pr,k));tx=[0,1].map(()=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,...a));return x;});}
function size(){const w=$('case').clientWidth,d=Math.min(2,devicePixelRatio||1),e=w*ED,sw=w-2*e;scr.width=Math.round(w*d);scr.height=Math.round((sw*H/W+2*e)*d);}
let lt=0,acc=0,t00=now();
function frame(n){if(!host.isConnected){humOff();return;}requestAnimationFrame(frame);if(n-lt<30)return;const dt=Math.min(100,n-lt);lt=n;const want=st==='off'?0:1;on=calm?want:Math.max(0,Math.min(1,on+(want?dt/520:-dt/620)));dmg+=(lvl/2-dmg)*Math.min(1,dt/420);
if(st==='on'&&lvl){if(!nextTear)nextTear=n+(lvl>1?900:1800);if(n>nextTear&&!calm){tear=1;nextTear=n+(lvl>1?rnd(1900,3900):rnd(4200,7600));setTimeout(()=>tear=0,lvl>1?430:270);play('zap',lvl);}if(lvl>1&&n>beat){beat=n+2400;play('alarm');}}
if(st==='on'&&!of(page).tape){const tot=lines.reduce((a,l)=>a+(l==='#MAP'?10:l.length+1),0);if(shown<tot&&on>=1){acc+=dt*.09;const k=acc|0;acc-=k;shown=calm?tot:Math.min(tot,shown+k);if(k&&Math.random()<.7)play('type');}}
if(tape&&!tape.done&&tapeAt()>=END)tape.done=true;
paint();if(!gl){const c=scr.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,scr.width,scr.height);const e=scr.width*ED;c.drawImage(bx,e,e,scr.width-2*e,scr.height-2*e);c.globalCompositeOperation='multiply';c.fillStyle='#fff';c.globalCompositeOperation='source-over';return;}
bg.globalCompositeOperation='copy';bg.drawImage(bx,0,0,bm.width,bm.height);gl.viewport(0,0,scr.width,scr.height);[bx,bm].forEach((c,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);});gl.uniform1i(U.t,0);gl.uniform1i(U.b,1);const e=scr.width*ED;
gl.uniform2f(U.r,scr.width,scr.height);gl.uniform2f(U.s,W,H);gl.uniform1f(U.T,calm?1:(n-t00)/1000%600);gl.uniform1f(U.P,on*on*(3-2*on));gl.uniform1f(U.D,dmg);gl.uniform1f(U.K,tear);gl.uniform1f(U.E,e);gl.uniform1f(U.L,Math.min(H/3.25,(scr.height-2*e)/3));const cr=Math.max(0,dmg*2-1);gl.uniform1f(U.A,st==='on'?cr+(dmg>.2?.13:0)*(1-cr):0);gl.uniform1f(U.Q,calm||!beat?.4:Math.max(0,1-(2400-(beat-n))/1700)**1.6);gl.drawArrays(gl.TRIANGLES,0,3);}
/* ---------- using it ---------- */
const say=()=>$('live').textContent=(headOf()+'. '+parts.flat().join(' ')).replace('#PHOTO','Photo.').replace('#MAP','A deck plan. '+((of(page).plan||{}).says||'')).replace('#WAVE',TAPE.join(' ')+(TP.knocks?'. The tape cuts out. Then '+TP.knocks+' knocks.':''));
function show(k,l){page=k;file=-1;fsel=-1;pane();parts=split(l);part=0;lines=parts[0];shown=0;acc=0;if(of(k).tape)shown=99;say();}
function open(k){wake();if(st!=='on')return;const p=of(k);pane();clearTimeout(job);wait=0;play('key');sel=PG.findIndex(q=>q.k===k);if(p.tape&&page===k&&tape&&!tape.done){tapeStop();return;}tapeStop(true);read[k]=1;
p.tried=(p.tried||0)+1;if(p.fails==='always'||p.tried<=(p.fails|0)){page=k;file=-1;parts=[];part=0;lines=[];shown=0;wait=now();play('seek');job=setTimeout(()=>{wait=0;play('timeout');if(!calm){tear=1;setTimeout(()=>tear=0,220);}show(k,['!No answer','',...wrap(p.fails==='always'?p.why||'The line is down.':small?'Tap to try again.':'Try again.')]);},1250);return;}
show(k,words(p));if(p.refuse)play('deny');else{play('pick');if(p.tape)tapeStart();else setTimeout(()=>play('seek'),160);}}
function leave(){if(st!=='on')return;wake();play('key');clearTimeout(job);wait=0;if(tape&&!tape.done&&!small)return tapeStop();tapeStop(true);pane();if(file>=0){show(page,listOf(of(page)).concat(of(page).text?['',...wrap(of(page).text)]:[]));return;}show('',home());}
const read={};
function power(){wake();clearTimeout(job);wait=0;if(st==='off'){st='boot';lines=BOOT;shown=0;page='';play('boot');humOn();$('lamp').className='on';let i=0;const step=()=>{if(st!=='boot')return;if(i<BOOT.length){shown=++i;BOOT[i-1]&&play('seek');if(/answer/.test(BOOT[i-1])&&can()){const t=T()+.1;tone(t,'square',392,.1,.01,{hold:.05});}job=setTimeout(step,i>4?430:270);}else{play('chime');if(root.activeElement===$('pow'))scr.focus({preventScroll:true});job=setTimeout(()=>{st='on';dead=now();beat=now()+500;pane();show('',home());lamp();},420);}};job=setTimeout(step,calm?50:950);}
else{tapeStop(true);st='off';play('off');humOff();lamp();$('live').textContent='Off';}}
const lamp=()=>$('lamp').className=st==='off'?'':lvl>1?'crit':'on';
$('pow').onclick=power;
function at(e){const b=scr.getBoundingClientRect(),E=b.width*ED;let x=(e.clientX-b.left-E)/(b.width-2*E)*2-1,y=(e.clientY-b.top-E)/(b.height-2*E)*2-1;const X=x*(1+BX*y*y),Y=y*(1+BY*x*x);x=(X*IN*.5+.5)*C;y=(Y*IN*.5+.5)*R;return hot.find(h=>x>=h[0]&&x<h[0]+h[2]&&y>=h[1]&&y<h[1]+h[3]);}
scr.addEventListener('click',e=>{if(st==='off')return power();const h=at(e);if(h)h[6]?h[6]():h[5]!=null?openFile(h[5]):open(PG[h[4]].k);});scr.addEventListener('pointermove',e=>{const h=st==='on'&&at(e);scr.style.cursor=h||st==='off'?'pointer':'default';if(e.pointerType==='mouse'&&h&&!h[6]){keys=true;if(h[5]!=null){if(h[5]!==fsel){fsel=h[5];play('move');}}else if(h[4]!==sel){sel=h[4];play('move');}}});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;keys=true;const k=e.key.toUpperCase(),n=PG.length,B=!!root.activeElement&&root.activeElement.tagName==='BUTTON';if(st!=='on'){if(k==='ENTER'&&!B&&st==='off')power();return;}const F9=of(page).files;if(F9&&/^[1-9]$/.test(k)&&F9[k-1]){if(!e.repeat)openFile(k-1);e.preventDefault();return;}if(F9&&file<0&&/^ARROW(UP|DOWN)$/.test(k)){const m=Math.min(9,F9.length);fsel=((fsel<0?(k==='ARROWDOWN'?-1:0):fsel)+(k==='ARROWDOWN'?1:m-1)+m)%m;wake();play('move');e.preventDefault();return;}if(F9&&file<0&&fsel>=0&&k==='ENTER'&&!B){openFile(fsel);return;}if(PG.some(q=>q.k===k)){if(!e.repeat)open(k);e.preventDefault();}else if(/^ARROW/.test(k)){sel=(sel+(/DOWN|RIGHT/.test(k)?1:n-1))%n;wake();play('move');e.preventDefault();}else if(k==='ENTER'&&!B)open(PG[sel].k);else if(k==='ESCAPE')leave();});
PG.forEach(({k,n,files})=>{const nb=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;$('nav').append(b);};nb(n,()=>open(k));(files||[]).slice(0,9).forEach((q,i)=>nb('File: '+q.name,()=>{open(k);openFile(i);}));});
$('snd').onclick=()=>{snd=!snd;wake();if(out)out.gain.setTargetAtTime(snd?.7:0,ax.currentTime,.02);$('snd').textContent=snd?'Sound on':'Sound off';};
/* leaving tells the Game Mother what was read, and nothing else */
let gone=false;$('bye').onclick=()=>{if(gone)return;const l=PG.filter(p=>read[p.k]).map(p=>(p.long||p.n)+(cnt[p.k]>1?' ('+cnt[p.k]+' times)':'')+(!cnt[p.k]?' (no answer)':'')+(p.files?' ['+(p.files.filter(f=>seenF[f.name]).map(f=>f.name).join(', ')||'none opened')+']':''));if(!send('[Terminal closed] '+(l.length?'Read: '+l.join(', ')+'.':'Nothing read.'))){$('bye').textContent='Could not send';return;}gone=true;$('bye').textContent='Sent';if(st!=='off')power();};
const go=()=>{size();if(gl)setup();addEventListener('resize',size);requestAnimationFrame(frame);};lettering.then(()=>document.fonts.load('29px VT323')).then(go,go);
};
})();
