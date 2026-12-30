/* The scene card. AlienScene(DATA, mount): a moving picture of the kind of place, with a title over it. See README.md. */
(function(){
const CSS=`*{box-sizing:border-box}:host{display:block;background:#06090a}
#s{position:relative;max-width:960px;margin:0 auto;background:#06090a;color:#eef3f0;font:400 18px/1.45 Jost,Futura,sans-serif;container-type:inline-size}
#v{position:relative;overflow:hidden;aspect-ratio:2.25;min-height:270px;width:100%;background:#0a1012}#v canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 2.2s ease-out}#v canvas.on{opacity:1}
#t{position:absolute;left:clamp(18px,4cqw,38px);right:18px;bottom:clamp(16px,3cqw,28px);text-shadow:0 1px 14px #000,0 0 3px #000a}
h2{font:300 clamp(31px,6.4cqw,58px)/1.06 Jost,Futura,sans-serif;letter-spacing:-.012em;margin:0;text-wrap:balance;animation:up 1.1s ease-out .5s both}
#w{margin-top:9px;font-size:clamp(16px,2.2cqw,19px);color:#c5d0cc;animation:up 1.1s ease-out 1s both}
#m{margin:0;padding:17px clamp(18px,4cqw,38px) 20px;max-width:44em;font-size:19px;color:#d3dbd8;animation:up 1.1s ease-out 1.5s both}#m:empty{display:none}
@keyframes up{from{opacity:0;transform:translateY(9px)}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
const HTML=`<section id="s"><div id="v"><canvas id="c" aria-hidden="true"></canvas><div id="t"><h2></h2><div id="w"></div></div></div><p id="m"></p></section>`;
/* fonts belong to the page, everything else lives in the widget's own shadow root, so two widgets can share a page */
const sheets=window.__alienFonts||(window.__alienFonts={});
function fonts(l){return Promise.race([Promise.all(l.map(u=>sheets[u]||(sheets[u]=new Promise(ok=>{const k=document.createElement('link');k.rel='stylesheet';k.href=u;k.onload=k.onerror=ok;document.head.append(k);})))),new Promise(ok=>setTimeout(ok,2500))]);}
function attach(mount){mount=mount||document.getElementById('alien')||document.body;const host=document.createElement('div');mount.append(host);const root=host.attachShadow({mode:'open'});root.innerHTML='<style>'+CSS+'</style>'+HTML;return root;}
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* a finished card is remembered under its own id where the page allows it, so reopening the chat can't change a result. No id, nothing remembered */
const keep=k=>({get(){if(!k)return null;try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},set(v){if(k)try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}});
const send=m=>{if(typeof sendPrompt!=='function')return false;try{sendPrompt(m);return true;}catch(e){return false;}},NOSEND='Could not send. Tell the Game Mother yourself.';
const FS=`precision highp float;uniform vec2 r;uniform float T,M,A,S;
float h1(float n){return fract(sin(n*127.1+S*3.7)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+S)*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.;a*=.5;}return s;}
float bx(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
bool is(float m){return abs(M-m)<.5;}
float W,HH,G;/* half width, half height, spacing of lamps */
float tun(vec3 p,float s){float a=W-s-abs(p.x),b=HH-s-abs(p.y),c=(W+HH)*.78-s*1.2-(abs(p.x)+abs(p.y));return min(min(a,b),c*.72);}
float map(vec3 p){float d=tun(p,0.);float rp=is(1.)?1.1:2.;float q=mod(p.z,rp)-rp*.5;float rib=max(tun(p,is(1.)?.05:.2),abs(q)-(is(1.)?.04:.15));d=min(d,rib);
if(is(1.))return d;
if(is(2.)){vec3 c=vec3(abs(p.x)-W+.72,p.y+HH-.62,mod(p.z,1.8)-.9);float pod=length(vec3(max(abs(c.x)-.62,0.),c.y*1.15,c.z*1.05))-.5;d=min(d,pod*.8);d=min(d,bx(c+vec3(0,.42,0),vec3(1.1,.22,.62)));return d;}
if(is(7.)){float id=floor(p.z/3.),sx=sign(p.x);float k=h1(id*2.+sx);vec3 c=vec3(abs(p.x)-W+1.25,p.y+HH-.7-.7*k,mod(p.z,3.)-1.5);d=min(d,bx(c,vec3(1.15,.7+.7*k,1.05+.25*k)));return d;}
d=min(d,length(vec2(abs(p.x)-W+.42,p.y-HH+.5))-.085);d=min(d,length(vec2(abs(p.x)-W+.2,p.y-HH+.86))-.05);
float id=floor(p.z/2.);vec3 c=vec3(abs(p.x)-W+.05,p.y+.18,mod(p.z,2.)-1.);float k=h1(id+sign(p.x)*9.);if(k>.35)d=min(d,bx(c-vec3(0,.2*k,0),vec3(.13,.3+.2*k,.42)));return d;}
vec3 nor(vec3 p){vec2 e=vec2(.004,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float lamp(float i){float k=h1(i*1.7+3.);if(is(6.))return k>.86?.25:0.;float f=1.;if(k>(is(7.)?.8:.62))f=step(.32,ns(vec2(T*9.,i*5.)))*(.55+.45*ns(vec2(T*2.,i)));if(k<.16)f=0.;return f;}
vec3 inside(vec2 u){W=1.5;HH=1.25;G=4.;if(is(1.)){W=.62;HH=.44;G=3.3;}if(is(2.)){W=2.5;HH=1.5;G=3.6;}if(is(7.)){W=4.2;HH=3.;G=6.;}
float z0=S*40.+T*(is(1.)?.1:.13);vec3 o=vec3(.12*sin(T*.21)*W,-.12*HH+.02*sin(T*.7),z0);if(is(2.))o.y=.25;
vec3 d=normalize(vec3(u.x+.05*sin(T*.17),u.y+(is(2.)?-.12:0.),is(1.)?1.05:1.25));float t=0.,m;for(int i=0;i<84;i++){m=map(o+d*t);if(m<.002*t+.001||t>34.)break;t+=m*.86;}
vec3 p=o+d*t,n=nor(p),c=vec3(0),cool=mix(vec3(.62,.93,.86),vec3(1.,.2,.1),A),base=vec3(.30,.34,.33);
float g=ns(p.zy*vec2(3.,5.))*.5+ns(p.xz*9.)*.5;base*=.55+.6*g;if(n.y>.6&&!is(1.)&&p.y<-HH+.06){float gr=step(.2,fract(p.x*7.))*step(.16,fract(p.z*3.5));base*=mix(.25,1.,gr);}
float seam=is(2.)||is(7.)?1.:smoothstep(.0,.03,abs(fract(p.z*.5+.25)-.5)*2.);base*=.6+.4*seam;
if(is(2.)){float cx=abs(p.x)-W+.72,cz=mod(p.z,1.8)-.9;float cy=p.y+HH-.62;float sk=length(vec3(max(abs(cx)-.62,0.),cy*1.15,cz*1.05))-.5;float pod=step(sk,.03)*smoothstep(.1,.16,cy)*smoothstep(.62,.54,abs(cx+.05))*mix(.35,1.,smoothstep(.0,.03,abs(abs(cx+.05)-.2)));float on=step(.22,h1(floor(p.z/1.8)*2.+sign(p.x)));c+=pod*on*mix(vec3(.16,.62,.55),vec3(.7,.12,.06),A)*(.75+.12*sin(T*1.2+floor(p.z/1.8)));}
if(is(7.)){float id=floor(p.z/3.),sx=sign(p.x),k=h1(id*2.+sx);vec3 q=vec3(abs(p.x)-W+1.25,p.y+HH-.7-.7*k,mod(p.z,3.)-1.5);vec3 b=vec3(1.15,.7+.7*k,1.05+.25*k);if(bx(q,b)<.03){vec3 e=b-abs(q);float ed=min(min(max(e.x,e.y),max(e.y,e.z)),max(e.x,e.z));base*=mix(vec3(.75,.8,.76),vec3(1.5,.95,.42),step(.6,h1(id*3.+sx*5.)));base*=mix(1.5,.8,smoothstep(.05,.09,ed));base*=mix(.7,1.,smoothstep(.0,.05,abs(fract(q.z*2.2+q.x*2.2)-.5)));}}
float ii=floor(p.z/G);for(int j=-1;j<2;j++){float i=ii+float(j);vec3 L=vec3(0.,is(1.)?-HH-.1:HH-.1,(i+.5)*G);float f=lamp(i);vec3 l=L-p;float q=dot(l,l);l/=sqrt(q);float df=max(dot(n,l),0.)*.9+.1;c+=base*cool*f*df*(is(7.)?34.:is(1.)?.75:3.2)/(.5+q);}
for(int j=0;j<5;j++){float i=floor(z0/G)+float(j);vec3 L=vec3(0.,is(1.)?-HH:HH-.08,(i+.5)*G);vec3 l=L-o;float k=dot(l,d);if(k>0.){float q=length(l-d*k);float f=lamp(i)*smoothstep(-.4,.6,t-k+.4);c+=cool*f*(.013/(q*q+.012)+.05*exp(-q*2.2))*exp(-k*.07)*(is(1.)?.35:.55);}}
if(is(6.)){vec2 a=vec2(.34*sin(T*.31)+.1*sin(T*.83),.1*sin(T*.43)-.03);float b=exp(-dot(u-a,u-a)*17.);c+=base*vec3(1.,.95,.82)*b*7.*max(dot(n,-d),0.)/(1.+t*t*.09);c+=vec3(1.,.95,.82)*b*.05*(.6+.8*ns(u*9.+T*.3));}
if(A>.5){float a=T*2.1;vec3 b=vec3(cos(a),.1,sin(a));c+=base*vec3(1.,.1,.04)*pow(max(dot(normalize(p-o),b),0.),3.)*1.2;}
c=mix(c,(is(6.)?vec3(.004,.007,.008):mix(vec3(.018,.034,.034),vec3(.05,.008,.006),A)),1.-exp(-t*t*(is(7.)?.0028:is(1.)?.05:.011)));return c;}
vec3 stars(vec2 u){vec3 c=vec3(0);for(int i=0;i<3;i++){float f=26.+float(i)*22.;vec2 q=u*f+float(i)*17.,g=floor(q);float k=h2(g);vec2 o=fract(q)-.5-(vec2(h2(g+3.),h2(g+9.))-.5)*.7;c+=step(.9,k)*smoothstep(.09,0.,length(o))*(.25+.9*h2(g+5.))*mix(vec3(.7,.85,1.),vec3(1.,.86,.7),h2(g+1.));}return c+vec3(.012,.022,.026)*fb(u*2.+3.)*1.4;}
vec3 space(vec2 u){vec2 w=u+vec2(T*.0025,0.);vec3 c=stars(w);vec2 q=u-vec2(.62,-1.02);float R=1.16,l=length(q);if(l<R){vec3 n=vec3(q/R,sqrt(max(0.,1.-l*l/R/R)));vec3 L=normalize(vec3(.75,.62,-.18));float d=max(dot(n,L),0.);vec2 m=n.xy/(.6+n.z)+vec2(T*.004,0.);float f=fb(m*vec2(3.,7.)+fb(m*3.)*1.7);c=mix(vec3(.05,.075,.07),vec3(.55,.50,.40),f)*pow(d,.75)*1.5;c+=vec3(.3,.75,.7)*pow(1.-n.z,3.)*d*1.1;}else c+=vec3(.25,.7,.65)*exp(-(l-R)*26.)*.4*max(0.,dot(normalize(q),normalize(vec2(.75,.62))));
vec2 s=u-vec2(-.75+T*.004,.17);c*=1.-smoothstep(.0035,.002,max(abs(s.x)*.13,abs(s.y)));c+=vec3(1.,.35,.2)*step(.82,fract(T*.5))*.00006/(dot(s-vec2(.024,.003),s-vec2(.024,.003))+.00002);return c;}
vec3 bridge(vec2 u){vec2 q=u-vec2(.02*sin(T*.1),.06);vec3 c=space(q*.82+vec2(.05,.12))*1.1;float a=abs(q.x);float win=min(min(.36-q.y,q.y+.13+.05*a),(1.08-a)-.35*abs(q.y));float mull=min(abs(a-.36-.12*q.y),1.)-.018;float k=min(win,mull);vec3 hull=vec3(.016,.024,.024)*(1.+ns(u*30.)*.4);hull+=vec3(.08,.2,.18)*smoothstep(.02,0.,abs(k))*.5;c=mix(hull,c,smoothstep(0.,.004,k));
if(u.y<-.07){vec2 g=vec2(u.x*26.,(u.y+.1+.03*a)*34.);vec2 id=floor(g),f=fract(g)-.5;float on=step(.74,h2(id))*step(.25,ns(vec2(T*.8+h2(id+2.)*20.,id.x)));vec3 col=h2(id+7.)>.78?vec3(1.,.5,.12):vec3(.3,.95,.8);col=mix(col,vec3(1.,.16,.08),A);float edge=smoothstep(-.15,-.2,u.y+.0*a)*smoothstep(-.6,-.3,u.y);c+=col*on*smoothstep(.34,.14,max(abs(f.x)*.9,abs(f.y)))*edge*.5;}
float hd=length((u-vec2(-.0,-.33))*vec2(1.,.72))-.17;c*=mix(.03,1.,smoothstep(0.,.012,min(hd,max(abs(u.x)-.23,u.y+.30))));return c;}
vec3 ground(vec2 u){vec3 c=mix(vec3(.10,.12,.115),vec3(.018,.026,.03),smoothstep(-.12,.5,u.y));c*=.55+.9*fb(u*vec2(1.6,3.)+vec2(T*.05,0.));for(int i=0;i<4;i++){float f=float(i),y=-.02-f*.085+(fb(vec2(u.x*(1.6+f*.7)+f*9.+S,f))-.5)*(.34-f*.05);float m=smoothstep(.004,-.004,u.y-y);c=mix(c,vec3(.052,.064,.062)*(1.-f*.26),m);if(i==1){for(int j=0;j<5;j++){float x=.18+float(j)*.055;vec2 s=u-vec2(x,y+.012+.02*h1(float(j)));s=u-vec2(x,-.075+.03*h1(float(j)));float b=j==3?step(.6,fract(T*.45)):1.;c+=(j==3?vec3(1.,.2,.08):vec3(1.,.78,.45))*b*.000035/(dot(s,s)+.000025);}}}
vec2 q=u*vec2(1.,1.)+vec2(T*.55,T*.09);q=mat2(.97,.24,-.24,.97)*q;float d=pow(ns(q*vec2(7.,90.)),6.)*.16+fb(q*vec2(1.4,4.))*.05;c+=vec3(.55,.62,.58)*d;return c;}
void main(){vec2 u=(gl_FragCoord.xy-.5*r)/r.y;vec3 c=is(3.)?space(u):is(4.)?ground(u):is(5.)?bridge(u):inside(u);if(A>.5&&M>2.5&&M<5.5)c*=mix(vec3(1),vec3(1.5,.6,.5),.6+.4*sin(T*2.1));
vec2 q=gl_FragCoord.xy/r;c*=.35+.65*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.28);c*=mix(.45,1.,smoothstep(-.1,.55,q.y+q.x*.35));c=c/(1.+c*.55)*1.35;c=pow(c,vec3(.80));c+=(h2(gl_FragCoord.xy+fract(T)*91.)-.5)*.045;gl_FragColor=vec4(c,1);}`;
window.AlienScene=function(DATA,mount){
const lettering=fonts(['https://cdn.jsdelivr.net/npm/@fontsource/jost@5/300.css', 'https://cdn.jsdelivr.net/npm/@fontsource/jost@5/400.css']);
const root=attach(mount),host=root.host,$=i=>root.getElementById(i);
DATA=DATA||{};/* the layout (title, where and when, one line of mood, rising in that order) comes from dice-roller, scenes.js, VTMScene. The picture and everything else is ours. No sound */
const LOOKS={corridor:0,vent:1,sleep:2,space:3,ground:4,bridge:5,dark:6,hold:7},text=(q,v)=>root.querySelector(q).textContent=v||'';text('h2',DATA.title);text('#w',[DATA.place,DATA.time].filter(Boolean).join(', '));text('#m',DATA.mood);$('s').setAttribute('aria-label','Scene: '+(DATA.title||''));
const cv=$('c'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,seed=(''+(DATA.title||'')).split('').reduce((n,c)=>(n*31+c.charCodeAt(0))%97,7)/97+.1;
(function(){let gl;try{gl=cv.getContext('webgl',{antialias:false,alpha:false});}catch(e){}if(!gl||!(DATA.look in LOOKS))return;const mk=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.log(gl.getShaderInfoLog(x));return x;},p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return;gl.useProgram(p);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(p,0,'a');const at=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);const U={};'rTMAS'.split('').forEach(k=>U[k]=gl.getUniformLocation(p,k));
let seen=true,last=0,ran=0,k=1,slow=0;const size=()=>{const b=$('v'),w=Math.min(960,Math.round(b.clientWidth*Math.min(1.5,devicePixelRatio||1)*k)),h=Math.round(w*b.clientHeight/Math.max(1,b.clientWidth));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}};
const paint=()=>{size();gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(U.r,cv.width,cv.height);gl.uniform1f(U.T,6+ran);gl.uniform1f(U.M,LOOKS[DATA.look]);gl.uniform1f(U.A,DATA.alert?1:0);gl.uniform1f(U.S,seed);gl.drawArrays(gl.TRIANGLES,0,3);};
/* it plays for 40 seconds while it is on screen, then keeps its last frame and lets go of the graphics card, so a long chat full of scenes stays light */
const rest=()=>{paint();const s=document.createElement('canvas');s.width=cv.width;s.height=cv.height;s.getContext('2d').drawImage(cv,0,0);s.className='on';s.style.transition='none';cv.replaceWith(s);const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();};
paint();cv.classList.add('on');if(calm)return rest();new IntersectionObserver(e=>seen=e[0].isIntersecting).observe($('v'));
(function f(n){if(!host.isConnected)return;if(ran>40)return rest();requestAnimationFrame(f);n=n||0;const d=n-last;if(!seen||d<38){if(!seen)last=n;return;}if(d>90&&d<900&&++slow>5&&k>.45){k*=.75;slow=0;}ran+=Math.min(.06,d/1000);last=n;paint();})();})();
};
})();
