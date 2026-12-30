/* The motion tracker. AlienTracker(DATA, mount): one card, one scan. See README.md. */
(function(){
const CSS=`*{box-sizing:border-box}:host{display:block;background:#050605;color:#9aa39a;font:400 17px/1.3 Panelcut,sans-serif}main{max-width:680px;margin:0 auto;padding-bottom:20px}#scr{display:block;width:100%;height:auto;cursor:pointer;touch-action:manipulation}
#say{min-height:66px;padding:10px 24px 0;text-align:center;font-size:22px;color:#e4eee2}#say small{display:block;font-size:16px;color:#8a938a;margin-top:5px}
#opt{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 30px;padding:10px 20px}button{font:inherit;color:#8a938a;background:none;border:0;padding:0;min-height:44px;cursor:pointer}button:hover{color:#fff}#go{color:#1c0a04;background:#ff6a35;padding:0 38px;min-height:50px;font-size:21px;display:block;margin:12px auto 0}#go:hover{color:#000;background:#ff8050}#go:active{transform:translateY(2px)}#go[aria-disabled=true]{background:#24201c;color:#8d837c}button:focus-visible{outline:2px solid #9dffa6;outline-offset:3px}`;
const HTML=`<main>
<canvas id="scr" role="img" aria-label="Motion tracker. Its reading is written below."></canvas><div id="say" aria-live="polite"></div><button id="go">Scan</button><div id="opt"><button id="snd">Sound on</button></div></main>`;
/* fonts belong to the page, everything else lives in the widget's own shadow root, so two widgets can share a page */
const sheets=window.__alienFonts||(window.__alienFonts={});
function fonts(l){return Promise.race([Promise.all(l.map(u=>sheets[u]||(sheets[u]=new Promise(ok=>{const k=document.createElement('link');k.rel='stylesheet';k.href=u;k.onload=k.onerror=ok;document.head.append(k);})))),new Promise(ok=>setTimeout(ok,2500))]);}
function attach(mount){mount=mount||document.getElementById('alien')||document.body;const host=document.createElement('div');mount.append(host);const root=host.attachShadow({mode:'open'});root.innerHTML='<style>'+CSS+'</style>'+HTML;return root;}
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* a finished card is remembered under its own id where the page allows it, so reopening the chat can't change a result. No id, nothing remembered */
const keep=k=>({get(){if(!k)return null;try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},set(v){if(k)try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}});
const send=m=>{if(typeof sendPrompt!=='function')return false;try{sendPrompt(m);return true;}catch(e){return false;}},NOSEND='Could not send. Tell the Game Mother yourself.';
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'');
window.AlienTracker=function(DATA,mount){
const lettering=fonts([BASE+'fonts/fonts.css']);
const root=attach(mount),host=root.host,$=i=>root.getElementById(i);
const D0=DATA||{};const scr=$('scr'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,rnd=(a,b)=>a+Math.random()*(b-a),now=()=>performance.now();
const d6=()=>{const b=new Uint8Array(1);do crypto.getRandomValues(b);while(b[0]>=252);return b[0]%6+1;};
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
move(){const t=T(),u=rnd(.94,1.06);noise(t,.03,'bandpass',620*u,1.8,1.1);noise(t,.045,'lowpass',240*u,1.2,1.7);tone(t,'triangle',128*u,.3,.045,{to:88,out});},
pick(){const t=T()+.055,u=rnd(.96,1.04);noise(t,.04,'bandpass',480*u,1.6,.95);noise(t,.075,'lowpass',190*u,1.3,1.5);tone(t,'triangle',104*u,.36,.075,{to:62,out});noise(t+.05,.03,'bandpass',820*u,2,.3);},
pulse(at){const t=ax.currentTime+at;noise(t,.03,'bandpass',520,2,.9);noise(t,.07,'lowpass',170,1.2,1.5);tone(t,'sine',96,.32,.12,{to:58,out});},
/* the answer from whatever moved: closer is higher and louder */
back(at,z){const t=ax.currentTime+at,f=[0,890,670,505,390][z],v=[0,.5,.38,.27,.19][z];tone(t,'triangle',f,v,.2,{a:.002,hold:.035});tone(t,'sine',f*1.99,v*.2,.1);if(z===1)tone(t+.1,'triangle',f,v*.8,.2,{a:.002,hold:.035});},
wind(){const t=T();noise(t,.05,'lowpass',420,1,1.5);tone(t,'sawtooth',38,.16,.35,{a:.5,to:105,out:deep()});noise(t+.05,.55,'bandpass',900,1.2,.16,spk,.35);},
drop(i){const t=T();noise(t,.05,'bandpass',420,1.4,1);tone(t,'triangle',118-i*9,.3,.12,{to:60,out});},
die(){const t=T();tone(t,'sawtooth',150,.25,1.1,{to:20,out:deep()});noise(t,.9,'bandpass',900,.7,.35);noise(t+1.05,.08,'lowpass',240,1.2,1.5);}};
const play=(k,...a)=>{if(can())try{F[k](...a);}catch(e){console.error(e);}};
/* contacts come from the Game Mother, and only things that moved in the last stretch. b is the direction (0 is straight ahead, minus is left), z the zone, "to" is where it drifts */
const CON=(D0.contacts||[]).slice(0,6).map(o=>({b:+o.b||0,z:Math.max(1,Math.min(4,o.z|0||4)),to:o.to==null?+o.b||0:+o.to})),GOAL=typeof D0.goal==='number'?Math.max(-34,Math.min(34,D0.goal)):null,memo=keep(D0.id&&'alien-tracker:'+D0.id);
const NUM=['','One zone','Two zones','Three zones','Four zones'],HALF=40,side=b=>{b=((b+180)%360+360)%360-180;return Math.abs(b)<=HALF?null:Math.abs(b)>135?1:b<0?0:2;},dir=b=>{const s=side(b);return s===null?Math.abs(b)<12?'ahead':b<0?'ahead, to the left':'ahead, to the right':['to the left','behind you','to the right'][s];};
let cells=Math.max(0,Math.min(6,D0.power|0)),done=false,sent=false,read='',st='idle',t0=0,cur=[],roll=[],age=0,on=0;const PER=1550,TRIP=1100,N=4,SW=640,SH=600,AX=320,AY=484,RR=396,DR=112,ZR=RR/4,ANG=HALF*Math.PI/180;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},bx=mk(SW*1.5,SH*1.5),g=bx.getContext('2d'),bm=mk(120,112),bg=bm.getContext('2d'),BW=880,BH=800,cs=mk(BW*2,BH*2),k=cs.getContext('2d');g.scale(1.5,1.5);k.scale(2,2);bg.imageSmoothingQuality='high';
const ink=b=>'rgba(255,0,0,'+Math.max(0,Math.min(1,b))+')',pol=(a,r)=>[AX+Math.sin(a)*r,AY-Math.cos(a)*r];
const soft=(x,y,r,b)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,ink(b));q.addColorStop(.35,ink(b*.5));q.addColorStop(1,ink(0));g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);};
/* where each contact is right now, and how hard the dial should burn for it */
const plate=b=>{b=((b%360)+360)%360;return b<=45||b>=315?0:b<135?1:b<=225?2:3;};
function heat(n){const e=n-t0;return cur.map(o=>{const at=TRIP*(o.z-.5)/4;let p=1,v=0;if(st==='scan'){if(e<at)return{b:o.b,v:0};p=Math.min(1,(e-at)/((N-1)*PER));v=calm?1:.55+.45*Math.exp(-((e-at)%PER)/480);}else if(st==='held')v=.62*Math.max(.45,1-(n-age)/9000);return{b:o.b+(o.to-o.b)*p,v:v*[0,1,.8,.62,.48][o.z],p};});}
/* ---------- the picture ---------- */
function glass(n){g.fillStyle=calm?'#000':'rgba(0,0,0,.42)';g.fillRect(0,0,SW,SH);if(on<.02)return;const e=n-t0,live=st==='scan'&&e>=0,near=cur.length?Math.min(...cur.map(o=>o.z)):0;
/* the dial at your feet has four plates. The one facing the contact lights, ahead included, and it burns brighter the closer the contact is */
const L=heat(n);[0,90,180,-90].forEach((c,i)=>{const lit=Math.max(0,...L.filter(o=>plate(o.b)===i).map(o=>o.v)),A=(c-90)*Math.PI/180,h=.755;[[DR,.035,.42],[DR*.62,.02,.26]].forEach(([q,b0,k])=>{g.fillStyle=ink(b0+lit*k);g.beginPath();g.arc(AX,AY,q,A-h,A+h);g.arc(AX,AY,9,A+h,A-h,true);g.fill();});});
L.forEach(o=>{const a=o.b*Math.PI/180,[x,y]=pol(a,DR*.62);soft(x,y,58,o.v*.6);});
const arc=(r,w,b,dash)=>{g.setLineDash(dash||[]);g.strokeStyle=ink(b);g.lineWidth=w;g.beginPath();g.arc(AX,AY,r,-Math.PI/2-ANG,-Math.PI/2+ANG);g.stroke();g.setLineDash([]);};
[1,2,3].forEach(z=>arc(ZR*z,3,.72,[13,11]));arc(RR,5.5,1);arc(RR-10,2,.7);
g.lineCap='round';[-1,-.5,0,.5,1].forEach(f=>{const o=Math.abs(f)===1,a=f*ANG,[x,y]=pol(a,o?RR+2:RR+13);g.strokeStyle=ink(o?1:.8);g.lineWidth=o?5:3;g.beginPath();g.moveTo(AX,AY);g.lineTo(x,y);g.stroke();});g.lineCap='butt';
if(GOAL!==null){const a=GOAL*Math.PI/180;g.strokeStyle=ink(1);g.lineWidth=12;g.beginPath();g.arc(AX,AY,RR+13,-Math.PI/2+a-.085,-Math.PI/2+a+.085);g.stroke();}
/* what moved */
cur.forEach((o,i)=>{if(!L[i].v||side(L[i].b)!==null)return;const at=TRIP*(o.z-.5)/4;let l=0,p=0;if(live){if(e<at)return;p=Math.min(1,(e-at)/((N-1)*PER));l=.42+.58*Math.exp(-((e-at)%PER)/520);}else if(st==='held'){p=1;l=.5*Math.max(.45,1-(n-age)/9000)+.07*Math.sin(n/260);}else return;if(calm){p=1;l=.9;}
const a=(o.b+(o.to-o.b)*p+Math.sin(n/310+i)*.5)*Math.PI/180,r=ZR*(o.z-.5+(.28-.5*p)),[x,y]=pol(a,r);soft(x,y,72,l*.62);soft(x,y,30,l);g.fillStyle=ink(l*1.3);g.beginPath();g.arc(x,y,9.5,0,7);g.fill();});
/* corner readings */
g.textBaseline='middle';g.textAlign='left';const got=st==='held'||live&&near&&e>TRIP*near/4;for(let i=0;i<5;i++){g.fillStyle=ink(i<cells?.95:.13);g.fillRect(28,SH-128+(4-i)*-15,24+i*7,10);}g.fillStyle=ink(1);g.font='46px Panelcut';g.fillText(got?near||'-':'-',28,SH-84);g.font='22px Panelcut';g.fillStyle=ink(.85);g.fillText(near===1&&got?'zone':'zones',28,SH-42);
g.textAlign='right';g.font='22px Panelcut';['Left','Behind','Right'].forEach((w,i)=>{const h=(live||st==='held')&&L.some(o=>o.v&&side(o.b)===i);g.fillStyle=ink(h?1:.3);g.fillText(w,SW-26,SH-102+i*30);});}
/* ---------- the frame round the glass: black plastic and red lights ---------- */
const X0=138,Y0=92,X1=742,Y1=658;
function shell(){k.fillStyle='#050605';k.fillRect(0,0,BW,BH);const rr=(x,y,w,h,r)=>{k.beginPath();k.roundRect(x,y,w,h,r);};
k.fillStyle='#3a3d38';rr(28,8,824,784,20);k.fill();k.fillStyle='#141613';rr(30,11,820,781,19);k.fill();k.fillStyle='#262925';rr(58,34,764,722,12);k.fill();k.fillStyle='#090a09';rr(59.5,36,761,720,11);k.fill();k.strokeStyle='#1d201c';k.lineWidth=2;rr(X0-9,Y0-9,X1-X0+18,Y1-Y0+18,42);k.stroke();
const lit=cells>0,red=(f)=>{k.shadowColor='#ff3a10';k.fillStyle=lit?'#ff5a2a':'#2b130c';[34,14,0].forEach(b=>{k.shadowBlur=lit?b*2:0;f();});if(lit){k.shadowBlur=0;k.globalAlpha=.75;k.fillStyle='#ffc2a4';f(1);k.globalAlpha=1;}};
for(let i=0;i<9;i++){const y=128+i*61;red(c=>{const m=c?3:0;k.fillRect(92+m,y+m,22-m*2,9-m*2);k.fillRect(766+m,y+m,22-m*2,9-m*2);});}
k.textBaseline='middle';k.textAlign='left';red(c=>{k.font='24px Panelcut';if(c)k.globalAlpha=.45;k.fillText(String(D0.name||'Deck kit 2').slice(0,22),236,706);k.fillText(String(D0.tag||'').slice(0,8),560,706);k.beginPath();k.moveTo(262,54);k.lineTo(276,64);k.lineTo(262,74);k.lineTo(248,64);k.fill();});k.shadowBlur=0;}
/* ---------- light, glass and grain ---------- */
const gl=scr.getContext('webgl',{antialias:false,alpha:false});let U={},tx=[];
const FS=`precision highp float;uniform sampler2D t,b,c;uniform vec2 r;uniform float T,P,L,W,S;uniform vec3 C1,C2;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float px(sampler2D q,vec2 u){if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;return texture2D(q,u).r;}
float glow(vec2 u,float k){float a=0.;for(int i=0;i<18;i++){float f=float(i),g=f*2.399,m=(4.+f*k);a+=px(b,u+vec2(cos(g),sin(g))*m/vec2(640.,600.))*(1.-f/22.);}return a/11.;}
float sd(vec2 p,vec2 q,float k){vec2 d=abs(p)-q+k;return length(max(d,0.))+min(max(d.x,d.y),0.)-k;}
void main(){vec2 f=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y)/r*vec2(880.,800.);float an=-.045+S*.0016*sin(T*.7);vec2 q=f-vec2(440.,400.);q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));q*=1.035;q+=S*vec2(.5*sin(T*.6),.7*sin(T*.8+1.));f=q+vec2(440.,400.);
vec2 A=vec2(${X0}.,${Y0}.),B=vec2(${X1}.,${Y1}.),M=(A+B)*.5,H=(B-A)*.5;float d=sd(f-M,H,40.);float tk=floor(T*24.);float g1=h(gl_FragCoord.xy*.731+tk*1.37),g2=h(floor(gl_FragCoord.xy/2.)*.917+tk*2.11);float gr=(g1*.55+g2*.45)-.5;vec3 o;
if(d<0.){vec2 v=(f-M)/H;v*=1.+vec2(.018,.026)*(v.yx*v.yx);vec2 u=v*.5+.5;u.x+=(h(vec2(floor(u.y*L),tk))-.5)*.0013*P;
float roll=fract(T*.09),by=exp(-pow((fract(u.y-roll+.5)-.5)*7.,2.));vec2 w=u*vec2(640.,600.)-vec2(320.,484.);float D=length(w);
float c0=px(t,u),cr=px(t,u+vec2(.0016,0.)),cb=px(t,u-vec2(.0016,0.));float n=glow(u,1.6),wd=glow(u,6.2);
float sl=.5+.5*cos(u.y*L*6.28318);float vg=1.-.40*pow(length(v*vec2(.72,.74)),2.6);
/* the tube itself is lit: brightest at the dial, with each pulse washing outward */
vec2 wn=w/max(D,1.);float lean=pow(max(dot(wn,C1.xy),0.),3.)*C1.z+pow(max(dot(wn,C2.xy),0.),3.)*C2.z;float base=.45+.05*exp(-D/150.)+lean*(.30+.38*exp(-D/170.))+.13*vn(u*vec2(5.,4.)+3.);float wave=W<0.?0.:exp(-pow((D-W)/70.,2.))*.62*exp(-W/900.)+smoothstep(W,W-260.,D)*.16;wave*=mix(.3,1.,smoothstep(80.,170.,D));float mot=.86+.28*vn(u*vec2(150.,140.));
vec3 lit=mix(vec3(.10,.27,.085),vec3(.27,.66,.22),clamp(base+wave-.3,0.,1.))*(.62+base*.75+wave*.85)*mot*vg;
lit*=.84+.16*sl;lit*=1.+.10*by;
vec3 ln=vec3(cr*.80+c0*.06,c0*1.08,cb*.72+c0*.05);o=lit*(1.-.55*c0)+ln*(.92+.14*sl)+vec3(.20,.95,.26)*n*.95+vec3(.12,.62,.15)*wd*.75;
o*=1.+gr*.62;o+=vec3(.35,1.,.4)*gr*.075;o*=.975+.025*sin(T*47.);vec3 off=vec3(.040,.048,.038)*(.8+.5*vn(u*3.))*(1.+gr*.5);o=mix(off,o,P);
o+=vec3(.030,.036,.032)*smoothstep(.75,0.,length((u-vec2(.80,.06))*vec2(1.,2.4)));o*=smoothstep(0.,-7.,d)*.85+.15;}
else{o=texture2D(c,f/vec2(880.,800.)).rgb;if(f.x<0.||f.y<0.||f.x>880.||f.y>800.)o=vec3(.02,.024,.02);vec2 m=(clamp(f,A+30.,B-30.)-A)/(B-A);float sp=exp(-d/26.),s2=exp(-d/95.);o+=vec3(.16,.62,.16)*P*(sp*(.34+.9*glow(m,7.))+s2*.055)*(1.+(W<0.?0.:.35*exp(-W/260.)));o*=.88+.24*h(floor(f*1.4));o+=gr*.028;}
o=o/(1.+.16*o);gl_FragColor=vec4(o,1.);}`;
function setup(){const sh=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o;},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);'t b c r T P L W S C1 C2'.split(' ').forEach(q=>U[q]=gl.getUniformLocation(pr,q));tx=[0,1,2].map(()=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,...a));return x;});}
function size(){const w=scr.parentNode.clientWidth,d=Math.min(2,devicePixelRatio||1);scr.width=Math.round(w*d);scr.height=Math.round(w*d*BH/BW);}
let lt=0,key='';function frame(n){if(!host.isConnected)return;requestAnimationFrame(frame);if(n-lt<30)return;const dt=Math.min(100,n-lt);lt=n;const want=st==='idle'||st==='dead'?0:1;on=calm?want:Math.max(0,Math.min(1,on+(want?dt/450:-dt/800)));glass(n);const kk=String(cells>0),re=kk!==key;if(re){shell();key=kk;}
if(!gl){const c=scr.getContext('2d');c.drawImage(cs,0,0,scr.width,scr.height);const f=scr.width/BW;c.drawImage(bx,X0*f,Y0*f,(X1-X0)*f,(Y1-Y0)*f);return;}bg.globalCompositeOperation='copy';bg.drawImage(bx,0,0,120,112);gl.viewport(0,0,scr.width,scr.height);[bx,bm,cs].forEach((c,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx[i]);if(i<2||re)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);});const e=n-t0,q=e%PER;gl.uniform1i(U.t,0);gl.uniform1i(U.b,1);gl.uniform1i(U.c,2);gl.uniform2f(U.r,scr.width,scr.height);gl.uniform1f(U.T,calm?1:(n/1000)%600);gl.uniform1f(U.P,on*(st==='held'?Math.max(.72,1-(n-age)/14000):1));gl.uniform1f(U.L,Math.min(210,scr.height*.7/3));gl.uniform1f(U.W,!calm&&st==='scan'&&e>0&&e<N*PER?q/TRIP*RR:-1);gl.uniform1f(U.S,calm?0:1);{const h=heat(n);[U.C1,U.C2].forEach((u,i)=>{const o=h[i]||{b:0,v:0},a=o.b*Math.PI/180;gl.uniform3f(u,Math.sin(a),-Math.cos(a),o.v);});}gl.drawArrays(gl.TRIANGLES,0,3);}
const say=(a,b)=>{$('say').innerHTML='';$('say').append(a);if(b){const s=document.createElement('small');s.textContent=b;$('say').append(s);}},busy=b=>$('go').setAttribute('aria-disabled',b);
/* one use: roll for power first, and only then show anything. One card is one scan, and the finished one is remembered */
const power=()=>'Power roll '+roll.join(' ')+(lost()?'. '+(lost()>1?lost()+' cells':'One cell')+' gone.':'. No cells lost.'),lost=()=>roll.filter(v=>v===1).length;
function finish(quiet){done=true;busy(false);$('go').textContent=sent?'Sent':'Send result';if(sent)busy(true);say(read,power());if(!quiet)memo.set({roll,cells,read,sent});}
const words=()=>!cur.length?'Nothing moving.':cur.slice().sort((a,b)=>a.z-b.z).map(o=>NUM[o.z]+', '+dir(o.to)+'.').join(' ');
function scan(){wake();if(done||st==='wind'||st==='scan')return;if(!cells){play('drop',4);say('The battery is dead.','It needs a new one before the next scan.');return;}play('pick');play('wind');st='wind';cur=[];busy(true);roll=Array.from({length:cells},d6);const n=lost();cells-=n;const end=cells;cells+=n;
/* saved before anything shows, so closing the page can't buy a second roll */
cur=CON;memo.set({roll,cells:end,read:end?words():'The screen goes dark before it shows you anything.',sent});cur=[];say('Warming up',power());
for(let i=0;i<n;i++)setTimeout(()=>{cells--;play('drop',i);},520+i*170);setTimeout(()=>{if(!cells){st='dead';play('die');read='The screen goes dark before it shows you anything.';return finish();}
cur=CON;st='scan';t0=now()+40;say('Scanning',power());const L=ax?Math.min(.3,ax.outputLatency||0):0;for(let p=0;p<N;p++){const a=Math.max(0,.04+p*PER/1000-L);if(can()){play('pulse',a);cur.forEach(o=>play('back',a+TRIP*(o.z-.5)/4/1000,o.z));}}
setTimeout(()=>{st='held';age=now();read=words();finish();},N*PER);},1000+n*170);}
$('go').onclick=()=>{if(!done)return scan();if(sent)return;if(!send('[Motion tracker] '+power()+' Power is now '+cells+'. '+(cells?'It showed: '+read:read)))return say(read,NOSEND);sent=true;finish();};scr.onclick=scan;
$('snd').onclick=()=>{snd=!snd;wake();if(out)out.gain.setTargetAtTime(snd?.7:0,ax.currentTime,.02);$('snd').textContent=snd?'Sound on':'Sound off';};const had=memo.get();if(had&&had.roll){({roll,cells,read,sent}=had);if(cells){cur=CON;st='held';age=now();}else st='dead';finish(true);}else say(cells?'Ready':'The battery is dead.',cells?'It only sees what moves.':'It needs a new one before the next scan.');
const go=()=>{size();if(gl)setup();addEventListener('resize',size);requestAnimationFrame(frame);};lettering.then(()=>document.fonts.load('29px Panelcut')).then(go,go);
};
})();
