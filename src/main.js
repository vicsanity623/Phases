(()=>{
const $=s=>document.querySelector(s),N=C.size,T=C.tile,ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],BLOCK=new Set(['tree','boulder','ore','bush','fire','shelter','furnace','well','cabin','fence','lantern','sprinkler','hive']);
const cv=$('#c'),x=cv.getContext('2d'),light=document.createElement('canvas'),lx=light.getContext('2d');
let W,H,DPR,z=C.zoom.start,S,terr,spr,objs,work=null,route=[],pend=null,build=null,hover=null,time=0,sleeping=false,lastSave=0,face=1,hudT=0,fires=[],shelters=[],panel=null,dirty=0,shake=0,cur=null,critNow=false,camp={score:0,lv:1};
const falls=[],fly=[],lanterns=[],sprinklers=[],cam={x:0,y:0},parts=[],floats=[],ripples=[],ptr=new Map();
// ---------- audio / haptics ----------
let ac=null,mute=localStorage.getItem('wc-mute')=='1';
const AC=()=>ac||(ac=new(window.AudioContext||window.webkitAudioContext)());
const buzz=v=>{if(!mute&&navigator.vibrate)try{navigator.vibrate(v)}catch(e){}};
function tone(f,d,type='sine',v=.12,sl=0,at=0){const a=AC(),o=a.createOscillator(),gn=a.createGain(),t=a.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+sl),t+d);gn.gain.setValueAtTime(v,t);gn.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(gn);gn.connect(a.destination);o.start(t);o.stop(t+d)}
function noise(d,f,v=.2,q=1){const a=AC(),n=(a.sampleRate*d)|0,b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1;const s=a.createBufferSource(),fi=a.createBiquadFilter(),gn=a.createGain();s.buffer=b;fi.type='bandpass';fi.frequency.value=f;fi.Q.value=q;gn.gain.setValueAtTime(v,a.currentTime);gn.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);s.connect(fi);fi.connect(gn);gn.connect(a.destination);s.start()}
const SFX={chop:()=>{noise(.09,900,.35,.8);tone(110,.12,'triangle',.25,-50)},clink:()=>{tone(1400+Math.random()*400,.08,'square',.04);noise(.05,3000,.15,2)},rustle:()=>noise(.14,2500,.1,.6),dig:()=>noise(.12,350,.3,.7),splash:()=>noise(.25,1200,.12,.4),crack:()=>noise(.1,1800,.08,3),
 pop:()=>tone(620+Math.random()*120,.07,'sine',.07,200),thud:()=>{tone(80,.3,'sine',.4,-40);noise(.25,200,.3,.5)},chime:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.35,'triangle',.12,0,i*.09)),crit:()=>{tone(880,.12,'square',.06,400);tone(1320,.2,'triangle',.1,0,.06)},build:()=>{tone(220,.1,'square',.06);tone(330,.14,'triangle',.1,0,.08)}};
const sfx=n=>{if(mute||!ac)return;try{SFX[n]()}catch(e){}};
// ---------- state ----------
const fresh=()=>({t:C.startHour/24,day:1,p:{x:N*T/2,y:N*T/2},st:{hp:100,food:85,water:85,warm:80},inv:{berries:3,sd_berry:2,sd_wheat:2,sd_flax:1},xp:{},seed:'sd_berry',fish:0,bucket:0,wx:{d:0,n:'Mild'},tmp:14,c:{},q:{},v:2});
function newWx(){const d=ri(-6,7);S.wx={d,n:d<=-4?'Cold snap ❄️':d>=5?'Heatwave 🔥':d>1?'Warm':d<-1?'Cool':'Mild'}}
function load(){try{const j=JSON.parse(localStorage.getItem(C.saveKey));if(j&&j.v==1){S=j.S;objs=new Map(j.o);S.c=S.c||{};S.q=S.q||{};if(!S.v){S.v=2;for(const o of objs.values())if(o.t=='boulder'&&Math.random()<.3)o.t='ore'}return true}}catch(e){}return false}
function save(){try{localStorage.setItem(C.saveKey,JSON.stringify({v:1,S,o:[...objs]}));const s=$('#save');s.textContent='💾 Saved';s.style.opacity=1;setTimeout(()=>s.style.opacity=0,1200)}catch(e){}dirty=0;lastSave=time}
const saveSoon=()=>{dirty=1.2};
function gen(){const r=A.rng(C.seed*77);objs=new Map();for(let y=0;y<N;y++)for(let X=0;X<N;X++){const k=terr.kind[y*N+X];if(!k||Math.hypot(X-N/2,y-N/2)<3)continue;const fo=A.fbm(X*.12,Y(y),C.seed+9,3),q=r(),v=ri(0,2);let t=null;
 if(k==1){if(q<.03)t='pebble'}else{const pt=.02+Math.max(0,fo-.48)*1.1;if(q<pt)t='tree';else if(q<pt+.012)t=r()<.3?'ore':'boulder';else if(q<pt+.032)t='pebble';else if(q<pt+.046)t='bush';else if(q<pt+.2)t='grass'}
 if(t){const o={t,v};if(t=='bush')o.b=true;objs.set(y*N+X,o)}}}
const Y=y=>y*.12;
function index(){fires=[];shelters=[];lanterns.length=0;sprinklers.length=0;let sc=0;for(const[i,o]of objs){const p={o,x:(i%N)*T+T/2,y:((i/N)|0)*T+T/2};sc+=C.campScore[o.t]||0;if(o.t=='lantern')lanterns.push(p);if(o.t=='sprinkler')sprinklers.push(p);if(o.t=='fire')fires.push(p);else if(o.t=='shelter'||o.t=='cabin'){p.b=o.t=='cabin'?C.warm.cabin:C.warm.shelter;p.r=o.t=='cabin'?4.5:C.warm.shelterRadius;shelters.push(p)}}
 camp.score=sc;const lvn=1+C.campLevels.filter((t,k)=>k&&sc>=t).length;if(lvn>camp.lv&&time>0){toast(`🏕️ Camp level ${lvn}!`);sfx('chime')}camp.lv=lvn}
// ---------- helpers ----------
const lv=s=>1+Math.floor(Math.sqrt((S.xp[s]||0)/15)),spd=s=>1+.14*(lv(s)-1),bn=s=>Math.floor((lv(s)-1)/3);
const prog=q=>q.c=='day'?S.day-1:q.c=='camp'?camp.lv:q.c=='lvl'?Math.max(...Object.keys(SKILLS).map(lv)):S.c[q.c]||0;
const blocked=i=>{if(!terr.kind[i])return true;const o=objs.get(i);return !!o&&BLOCK.has(o.t)};
function toast(m){const d=document.createElement('div');d.textContent=m;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),2600)}
function burst(px,py,c,n=8,sp=60){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=sp*(.3+Math.random());parts.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,l:.7,m:.7,c,r:1.5+Math.random()*2})}}
function fl(px,py,s){floats.push({x:px,y:py,s,l:1.4})}
function g(item,n){if(critNow)n*=2;S.inv[item]=(S.inv[item]||0)+n;S.c[item]=(S.c[item]||0)+n;const wp=work||cur||{x:S.p.x,y:S.p.y};fl(wp.x,wp.y-30,`+${n} ${ITEMS[item][1]}`);const r=$('#dock [data-p=bag]').getBoundingClientRect();fly.push({s:ITEMS[item][1],sx:(wp.x-cam.x)*z,sy:(wp.y-cam.y)*z-20,ex:r.left+r.width/2,ey:r.top+r.height/2,t:0});sfx('pop')}
const rare=(item,p)=>{if(Math.random()<p)g(item,1)};
function xp(sk,n){const o=lv(sk);S.xp[sk]=(S.xp[sk]||0)+n;if(lv(sk)>o){toast(`${SKILLS[sk][1]} ${SKILLS[sk][0]} reached level ${lv(sk)}!`);burst(S.p.x,S.p.y-20,'#ffe27a',22,90);sfx('chime');shake=6;buzz([20,40,20])}}
const daylight=()=>cl(.5+.75*Math.sin((S.t*24-6)/24*6.2832),0,1);
const stage=o=>{if(!o.seed)return 0;const gr=CROPS[o.seed].grow;return o.g>=gr?3:o.g>gr*.45?2:1};
// ---------- pathing ----------
function bfs(sx,sy,gx,gy){const gb=blocked(gy*N+gx),prev=new Int32Array(N*N).fill(-2),q=[sy*N+sx];prev[q[0]]=-1;
 const ok=(cx,cy)=>gb?Math.max(Math.abs(cx-gx),Math.abs(cy-gy))<=1:(cx==gx&&cy==gy);
 for(let h=0;h<q.length;h++){const c=q[h],cx=c%N,cy=(c/N)|0;if(ok(cx,cy)){const r=[];for(let k=c;prev[k]>=0;k=prev[k])r.push({x:(k%N)*T+T/2,y:((k/N)|0)*T+T/2});return r.reverse()}
  for(const[dx,dy]of D){const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=N||ny>=N)continue;const ni=ny*N+nx;if(prev[ni]!=-2||blocked(ni))continue;if(dx&&dy&&(blocked(cy*N+nx)||blocked(ny*N+cx)))continue;prev[ni]=c;q.push(ni)}}return null}
function go(tx,ty,spec){work=null;const p=bfs(Math.floor(S.p.x/T),Math.floor(S.p.y/T),tx,ty);if(!p){toast("Can't reach that spot");return}route=p;pend=spec?{...spec,tx,ty}:null;ripples.push({x:tx*T+T/2,y:ty*T+T/2,l:0});if(!p.length&&pend)arrive()}
// ---------- actions ----------
const tl=(id,s)=>S.inv['iron_'+id]?s*.45:S.inv[id]?s:s*2.6;
const ACT={
 tree:{dur:()=>tl('axe',2.4)/spd('woodcut'),fx:'#8b5a2b',done(o){g('wood',ri(3,5)+bn('woodcut')+(S.inv.iron_axe?2:0));xp('woodcut',14);falls.push({s:spr.tree[o.v],x:cur.x,y:cur.y+T*.28,d:Math.random()<.5?-1:1,t:0});shake=5;sfx('thud');o.t='stump';o.rg=C.regrow.tree;o.back='tree'}},
 stump:{chk:()=>'Just a stump — it will regrow in time.',dur:()=>1},
 boulder:{chk:()=>S.inv.pickaxe||S.inv.iron_pickaxe?0:'Needs a pickaxe — craft one in 🔨',dur:()=>tl('pickaxe',3)/spd('mining'),fx:'#9aa0a6',done(o){g('stone',ri(4,6)+bn('mining')+(S.inv.iron_pickaxe?2:0));xp('mining',16);shake=4;sfx('thud');burst(cur.x,cur.y-8,'#aeb4ba',22,120);o.t='none';o.rg=C.regrow.boulder;o.back='boulder'}},
 pebble:{dur:()=>.6,fx:'#b5b5b5',done(o){g('stone',1);xp('mining',3);o.t='none';o.rg=C.regrow.pebble;o.back='pebble'}},
 grass:{dur:()=>.9/spd('forage'),fx:'#7fc15a',done(o){g('fiber',ri(1,2)+bn('forage'));rare('sd_wheat',.25);rare('sd_flax',.12);xp('forage',6);o.t='none';o.rg=C.regrow.grass;o.back='grass'}},
 bush:{chk:o=>o.b?0:'No berries yet — check back soon.',dur:()=>1.1/spd('forage'),fx:'#d6335f',done(o){g('berries',ri(2,4)+bn('forage'));rare('sd_berry',.45);xp('forage',9);o.b=false;o.rg=C.regrow.bush}},
 fire:{chk:()=>S.inv.wood?0:'You need wood to feed the fire.',dur:()=>.6,fx:'#ffb347',done(o){S.inv.wood--;o.fuel=Math.min((o.fuel||0)+C.fireWood,C.fireMax);toast('🔥 Fire fed');rebuildHud()}},
 shelter:{chk:()=>'Stay near your shelter to keep warm.',dur:()=>1},
 bed:{chk:()=>daylight()>.4?"You're not tired — wait for evening 🌙":0,dur:()=>.8,done(){sleeping=true;$('#sleep').classList.add('on')}},
 water:{chk:()=>S.bucket&&S.inv.bucket?((S.inv.water||0)<C.bucketCap?0:`Bucket full (${C.bucketCap}/${C.bucketCap} 💧).`):(S.st.water>=97&&!(S.inv.bucket&&(S.inv.water||0)<C.bucketCap)?'Not thirsty. A 🪣 bucket lets you carry water.':0),dur:()=>1.2,fx:'#8fd3ff',done(){if((S.bucket&&S.inv.bucket)||(S.st.water>=90&&S.inv.bucket&&(S.inv.water||0)<C.bucketCap)){g('water',Math.min(5,C.bucketCap-(S.inv.water||0)))}else{S.st.water=Math.min(100,S.st.water+C.drinkAmt);toast('💧 Refreshing')}xp('survival',3)}},
 plot:{chk:o=>{const s=stage(o);if(!s)return S.inv[S.seed]>0?0:'Pick a seed in 🎒 Bag first.';if(s==3)return 0;if(o.w<=0)return S.inv.water?0:'Dry soil — fill a 🪣 bucket at the water and water it.';return `Growing… ${Math.round(o.g/CROPS[o.seed].grow*100)}%`},dur:()=>.9,fx:'#8a5e3b',
  done(o){const s=stage(o);if(!s){S.inv[S.seed]--;o.seed=S.seed;o.g=0;o.w=0;xp('farming',6)}else if(s==3){const c=CROPS[o.seed];for(const k in c.yield)g(k,ri(...c.yield[k])+bn('farming')+(S.inv.iron_shovel?1:0));g(o.seed,ri(1,2));S.c.harv=(S.c.harv||0)+1;o.seed=null;o.g=0;xp('farming',22)}else{S.inv.water--;o.w=C.waterDur;xp('farming',4);toast('💦 Watered')}}}};
Object.assign(ACT,{
 ore:{chk:()=>!(S.inv.pickaxe||S.inv.iron_pickaxe)?'Needs a pickaxe — craft one in 🔨':lv('mining')<3?`Ore needs Mining level 3 (you are ${lv('mining')}). Mine boulders and pebbles to level up.`:0,dur:()=>tl('pickaxe',4.5)/spd('mining'),fx:'#d98b3a',done(o){g('ore',ri(2,3));g('stone',ri(1,2));xp('mining',26);shake=4;sfx('thud');burst(cur.x,cur.y-8,'#d98b3a',22,120);o.t='none';o.rg=420;o.back='ore'}},
 furnace:{chk:()=>(S.inv.ore||0)>=2&&(S.inv.wood||0)>=1?0:'Furnace needs 2 iron ore + 1 wood.',dur:()=>3,fx:'#ff9a3c',done(){S.inv.ore-=2;S.inv.wood--;g('ingot',1);xp('crafting',22)}},
 fish:{dur:()=>4/spd('fishing'),fx:'#cfeaff',done(){if(Math.random()<.4+.04*lv('fishing')){g('fish',1+(lv('fishing')>=5?1:0));xp('fishing',16)}else{toast('Nothing bit…');xp('fishing',3)}}}});
ACT.well=ACT.water;ACT.cabin=ACT.bed;
Object.assign(ACT,{fence:{chk:()=>'A sturdy fence.',dur:()=>.5},lantern:{chk:()=>'It glows warmly at night 🏮',dur:()=>.5},sprinkler:{chk:()=>'Waters nearby plots automatically 💦',dur:()=>.5},
 hive:{chk:o=>o.n>0?0:'No honey yet — the bees are busy 🐝',dur:()=>.9,fx:'#ffd24a',done(o){g('honey',o.n);o.n=0;xp('forage',10)}}});
['tree','boulder','ore','grass','bush','pebble','fish'].forEach(k=>ACT[k].crit=1);
const SND={tree:'chop',stump:'chop',boulder:'clink',ore:'clink',pebble:'clink',grass:'rustle',bush:'rustle',plot:'dig',fire:'crack',furnace:'crack',hive:'rustle'};
function arrive(){if(!pend)return;const sp=pend,i=sp.ty*N+sp.tx,o=objs.get(i);pend=null;const a=!terr.kind[i]?(S.fish&&S.inv.rod&&!S.bucket?ACT.fish:ACT.water):o&&ACT[o.t];if(!a)return;const r=a.chk&&a.chk(o,i);if(r){toast(r);return}
 face=sp.tx*T+T/2<S.p.x?-1:1;work={a,o,i,t:0,dur:a.dur(o),x:sp.tx*T+T/2,y:sp.ty*T+T/2,e:0,snd:a==ACT.water||a==ACT.fish?'splash':SND[o&&o.t]}}
function tap(sx,sy){if(sleeping){sleeping=false;$('#sleep').classList.remove('on');return}
 let tx=cl(Math.floor((cam.x+sx/z)/T),0,N-1),ty=cl(Math.floor((cam.y+sy/z)/T),0,N-1);
 if(build)return place(tx,ty);
 if(!objs.get(ty*N+tx))for(const d of[1,2]){const o=objs.get((ty+d)*N+tx);if(o&&(o.t=='tree'||o.t=='shelter')&&ty+d<N){ty+=d;break}}
 const i=ty*N+tx,o=objs.get(i);go(tx,ty,!terr.kind[i]||(o&&o.t!='none')?{}:null)}
function place(tx,ty){const r=RECIPES.find(q=>q.id==build),i=ty*N+tx,k=terr.kind[i];
 if(!k||(r.id=='plot'&&k!=2)||(objs.get(i)&&objs.get(i).t!='none')||(Math.floor(S.p.x/T)==tx&&Math.floor(S.p.y/T)==ty&&r.id!='plot'&&r.id!='bed'))return toast("Can't build there");
 if(r.need&&!S.inv[r.need])return toast(`Needs a ${ITEMS[r.need][0].toLowerCase()}`);if(r.req&&lv(r.req[0])<r.req[1])return toast(`Needs ${SKILLS[r.req[0]][0]} level ${r.req[1]}`);
 for(const c in r.cost)if((S.inv[c]||0)<r.cost[c]){endBuild();return toast('Not enough materials')}
 for(const c in r.cost)S.inv[c]-=r.cost[c];const o={t:r.id,v:0};if(r.id=='plot')Object.assign(o,{seed:null,g:0,w:0});if(r.id=='fire')o.fuel=C.fireWood*1.5;if(r.id=='hive')Object.assign(o,{n:0,tm:0});
 objs.set(i,o);S.c['b_'+r.id]=(S.c['b_'+r.id]||0)+1;index();burst(tx*T+T/2,ty*T+T/2,'#d9c28b',12);sfx('build');buzz(15);xp('crafting',10);saveSoon();
 if(!Object.keys(r.cost).every(c=>(S.inv[c]||0)>=r.cost[c]))endBuild()}
function endBuild(){build=null;$('#banner').style.display='none'}
// ---------- survival sim ----------
function sim(g){const h=S.t*24,amb=C.temp.base+C.temp.amp*Math.sin((h-9)/24*6.2832)+S.wx.d,P=S.p,w=C.warm;let cf=amb;
 if(fires.some(f=>f.o.fuel>0&&Math.hypot(f.x-P.x,f.y-P.y)<w.fireRadius*T))cf+=w.fire;let sb=0;for(const s of shelters)if(Math.hypot(s.x-P.x,s.y-P.y)<s.r*T)sb=Math.max(sb,s.b);cf+=sb;if(S.inv.coat)cf+=w.coat;else if(S.inv.cloak)cf+=w.cloak;
 S.tmp=amb;const st=S.st,sl=sleeping?.5:1;st.food=Math.max(0,st.food-C.decay.food*g*sl);st.water=Math.max(0,st.water-C.decay.water*g*sl*(cf>28?1.8:1));
 st.warm=cf<w.comfortTemp?Math.max(0,st.warm-(w.comfortTemp-cf)*w.coldRate*g):Math.min(100,st.warm+w.recover*g);
 if(st.food<=0||st.water<=0||st.warm<=0)st.hp-=C.hpDrain*g;else if(st.food>40&&st.water>40&&st.warm>40)st.hp=Math.min(100,st.hp+C.hpRegen*g*(sleeping?2:1));
 if(st.hp<=0){st.hp=40;st.food=st.water=st.warm=50;S.p.x=N*T/2;S.p.y=N*T/2;route=[];work=null;sleeping=false;$('#sleep').classList.remove('on');toast('You collapsed and woke at the island centre…')}}
function update(dt){time+=dt;const g=dt*(sleeping?C.sleepSpeed:1);S.t+=g/C.dayLength;
 if(S.t>=1){S.t-=1;S.day++;newWx();xp('survival',30);saveSoon();toast(`Day ${S.day} — ${S.wx.n}`)}
 if(sleeping&&S.t>.25&&S.t<.5){sleeping=false;$('#sleep').classList.remove('on');toast('☀️ Good morning!');saveSoon()}
 const mv=route.length>0&&!sleeping;
 if(mv){const t=route[0],dx=t.x-S.p.x,dy=t.y-S.p.y,d=Math.hypot(dx,dy),s=C.walkSpeed*dt;if(d<=s){S.p.x=t.x;S.p.y=t.y;route.shift();if(!route.length)arrive()}else{S.p.x+=dx/d*s;S.p.y+=dy/d*s;if(Math.abs(dx)>1)face=dx<0?-1:1}}
 if(work){work.t+=dt*(1+.04*(camp.lv-1));work.e+=dt;if(work.e>.28){work.e=0;burst(work.x,work.y-8,work.a.fx||'#fff',3,40);if(work.snd)sfx(work.snd);buzz(6)}if(work.t>=work.dur){const w=work;work=null;cur=w;critNow=!!w.a.crit&&Math.random()<.1;if(critNow){fl(w.x,w.y-56,'✨ CRIT ×2');sfx('crit');shake=3;buzz(25)}if(w.a.done)w.a.done(w.o,w.i);critNow=false;cur=null;burst(w.x,w.y-10,w.a.fx||'#fff',14,80);saveSoon();rebuildHud()}}
 sim(g);
 for(const[i,o]of objs){if(o.rg>0){o.rg-=g;if(o.rg<=0){o.rg=0;if(o.t=='bush')o.b=true;else if(o.back)o.t=o.back}}
  if(o.t=='plot'&&o.seed&&o.w>0){o.g+=g*(S.inv.iron_shovel?1.3:1);o.w-=g}if(o.t=='fire'&&o.fuel>0)o.fuel=Math.max(0,o.fuel-g);if(o.t=='hive'&&o.n<5&&(o.tm=(o.tm||0)+g)>=90){o.tm=0;o.n++}if(o.t=='plot'&&o.seed&&o.w<30&&sprinklers.length){const px=(i%N)*T+T/2,py=((i/N)|0)*T+T/2;for(const s of sprinklers)if(Math.hypot(s.x-px,s.y-py)<=T*2.6){o.w=C.waterDur;s.o.act=time;break}}}
 const tx=S.p.x-W/2/z,ty=S.p.y-(H-100)/2/z;cam.x+=(tx-cam.x)*Math.min(1,dt*6);cam.y+=(ty-cam.y)*Math.min(1,dt*6);
 for(let i=parts.length;i--;){const p=parts[i];p.l-=dt;p.vy+=120*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0)parts.splice(i,1)}
 for(let i=floats.length;i--;){floats[i].l-=dt;floats[i].y-=22*dt;if(floats[i].l<=0)floats.splice(i,1)}
 for(let i=ripples.length;i--;){ripples[i].l+=dt;if(ripples[i].l>.6)ripples.splice(i,1)}
 for(let i=falls.length;i--;){falls[i].t+=dt;if(falls[i].t>.8)falls.splice(i,1)}
 for(let i=fly.length;i--;){fly[i].t+=dt;if(fly[i].t>.7){fly.splice(i,1);const b=$('#dock [data-p=bag]');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}}
 shake=Math.max(0,shake-dt*28);
 if(dirty>0&&(dirty-=dt)<=0)save();if(time-lastSave>C.autosaveSec)save();
 hudT-=dt;if(hudT<=0){hudT=.2;rebuildHud()}}
// ---------- render ----------
function blit(s,px,py,rot=0,al=1){x.save();x.translate(px,py);if(rot)x.rotate(rot);x.scale(s.s,s.s);x.globalAlpha=al;x.drawImage(s.c,-s.ax,-s.ay,s.w,s.h);x.restore()}
function flame(px,py){const f=1+Math.sin(time*18+px)*.09+Math.sin(time*29)*.07;x.save();x.translate(px,py-8);x.scale(1,1.7*f);x.globalCompositeOperation='lighter';
 [[14,'rgba(255,170,50,.9)','rgba(255,60,10,0)'],[8,'rgba(255,240,170,1)','rgba(255,170,40,0)']].forEach(([r,a,b],i)=>{const q=x.createRadialGradient(0,-i*3,0,0,-i*3,r);q.addColorStop(0,a);q.addColorStop(1,b);x.fillStyle=q;x.beginPath();x.arc(0,-i*3,r,0,7);x.fill()});x.restore();if(Math.random()<.04)parts.push({x:px+Math.random()*8-4,y:py-14,vx:Math.random()*14-7,vy:-60,l:.9,m:.9,c:'#ffc15a',r:1.4})}
function drawObj(o,px,py,i){const sw=Math.sin(time*1.3+i*.7);
 switch(o.t){case'tree':blit(spr.tree[o.v],px,py,sw*.02);break;case'stump':blit(spr.stump,px,py);break;case'boulder':blit(spr.boulder[o.v%2],px,py);break;case'pebble':blit(spr.pebble,px,py);break;
 case'grass':blit(spr.grass[o.v],px,py,sw*.05);break;case'bush':blit(o.b?spr.berry:spr.bush,px,py,sw*.012);break;
 case'plot':blit(o.w>0?spr.plotW:spr.plot,px,py);if(o.seed){const s=stage(o);blit(spr.crop[CROPS[o.seed].kind][s-1],px,py+4,sw*.03)}break;
 case'shelter':blit(spr.shelter,px,py+4);break;case'ore':blit(spr.ore,px,py);break;case'lantern':blit(spr.lantern,px,py);break;
 case'sprinkler':blit(spr.sprinkler,px,py);if(time-(o.act||-9)<1.2&&Math.random()<.5)parts.push({x:px+Math.random()*6-3,y:py-26,vx:(Math.random()-.5)*50,vy:-70,l:.7,m:.7,c:'#9fdcff',r:1.6});break;
 case'hive':blit(spr.hive,px,py);if(o.n>0){x.font='18px serif';x.textAlign='center';x.fillText('🍯',px,py-36+Math.sin(time*3)*2)}break;
 case'fence':{const f=j=>{const q=objs.get(j);return q&&q.t=='fence'},rr=(dx,dy)=>{x.lineCap='round';x.strokeStyle='#4a2f18';x.lineWidth=5;x.beginPath();x.moveTo(px,py-14);x.lineTo(px+dx,py-14+dy);x.stroke();x.strokeStyle='#b0793f';x.lineWidth=3;x.stroke()};if(f(i+1))rr(T,0);if(f(i+N))rr(0,T);const q=x.createLinearGradient(px-3,0,px+3,0);q.addColorStop(0,'#a06a35');q.addColorStop(1,'#5e3a1c');x.fillStyle=q;x.fillRect(px-3,py-22,6,24);A.blob(x,px,py-22,3.6,'#d9a566','#7a4d26');break}case'furnace':blit(spr.furnace,px,py);break;case'well':blit(spr.well,px,py);break;case'cabin':blit(spr.cabin,px,py+4);break;case'bed':blit(spr.bed,px,py);break;case'fire':blit(spr.fire,px,py);if(o.fuel>0)flame(px,py);break}}
function drawPlayer(){const{x:px,y:py}=S.p,m=route.length>0&&!sleeping,t=time*(m?11:2),bob=m?Math.abs(Math.sin(t))*2.5:Math.sin(t)*.6,l=m?Math.sin(t)*4:0;
 x.save();x.translate(px,py);A.shadow(x,0,9,13,5,.45);x.scale(face,1);x.fillStyle='#2d3a4a';x.fillRect(-5+l*.3,0,4,9);x.fillRect(1-l*.3,0,4,9);x.translate(0,-bob);
 x.beginPath();x.roundRect(-8,-16,16,18,5);const q=x.createLinearGradient(-8,0,8,0);const cl2=S.inv.cloak||S.inv.coat?['#a06a3c','#6b4122']:['#4a9fd2','#2a6a96'];q.addColorStop(0,cl2[0]);q.addColorStop(1,cl2[1]);x.fillStyle=q;x.fill();
 x.fillStyle='#e9b98b';x.fillRect(5,-13,3,9);A.blob(x,0,-23,7,'#ffe0bd','#d39a6a');x.fillStyle='#4a2d1b';x.beginPath();x.arc(0,-24,7.3,3.3,6.1);x.fill();
 if(work&&work.a.fx&&!work.a.fx.startsWith('#8f')){const sk=work.a==ACT.tree?'axe':work.a==ACT.boulder||work.a==ACT.pebble?'pick':null;if(sk){x.save();x.translate(7,-9);x.rotate(-1.1+Math.sin(time*14)*.9);x.strokeStyle='#6a4524';x.lineWidth=2.6;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.lineTo(0,-15);x.stroke();x.fillStyle='#c8ccd0';x.fillRect(-1,-17,sk=='axe'?7:9,4);x.restore()}}
 x.restore()}
function draw(){const d=daylight(),k=DPR*z,cx=cam.x+(shake?(Math.random()-.5)*shake/z:0),cy=cam.y+(shake?(Math.random()-.5)*shake/z:0);x.setTransform(1,0,0,1,0,0);x.fillStyle='#0a2236';x.fillRect(0,0,cv.width,cv.height);x.setTransform(k,0,0,k,-cx*k,-cy*k);x.imageSmoothingQuality='high';
 x.drawImage(terr.cv,0,0,N*T,N*T);x.globalCompositeOperation='lighter';x.globalAlpha=.4;x.drawImage(terr.fx,Math.sin(time*.8)*3,Math.cos(time*.6)*2,N*T,N*T);x.globalAlpha=.22;x.drawImage(terr.fx,-Math.cos(time*.5)*3,Math.sin(time*.7)*3,N*T,N*T);x.globalAlpha=1;x.globalCompositeOperation='source-over';
 for(const r of ripples){x.strokeStyle=`rgba(255,255,255,${.7-r.l})`;x.lineWidth=2;x.beginPath();x.ellipse(r.x,r.y+6,8+r.l*40,(8+r.l*40)*.5,0,0,7);x.stroke()}
 if(hover&&!('ontouchstart' in window)){x.strokeStyle='rgba(255,255,255,.35)';x.strokeRect(hover[0]*T+2,hover[1]*T+2,T-4,T-4)}
 const x0=Math.max(0,Math.floor(cx/T)-3),x1=Math.min(N-1,Math.ceil((cx+W/z)/T)+3),y0=Math.max(0,Math.floor(cy/T)-2),y1=Math.min(N-1,Math.ceil((cy+H/z)/T)+4),L=[];
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const i=ty*N+tx,o=objs.get(i);if(!o||o.t=='none')continue;const px=tx*T+T/2,py=ty*T+T*.78;L.push([o.t=='plot'?py-1e3:py,()=>drawObj(o,px,py,i)])}
 L.push([S.p.y+10,drawPlayer]);L.sort((a,b)=>a[0]-b[0]);L.forEach(a=>a[1]());for(const f of falls){const p=f.t/.8;blit(f.s,f.x,f.y,f.d*p*p*1.5,Math.max(0,1-p*p))}
 if(build&&hover){const r=RECIPES.find(q=>q.id==build),px=hover[0]*T+T/2,py=hover[1]*T+T*.78,s=spr[{fire:'fire',plot:'plot',bed:'bed',furnace:'furnace',well:'well',cabin:'cabin',lantern:'lantern',sprinkler:'sprinkler',hive:'hive',fence:'stump'}[build]||'shelter'];blit(s,px,py,0,.6)}
 // lighting
 const a=(1-d)*.82;lx.setTransform(1,0,0,1,0,0);lx.globalCompositeOperation='source-over';lx.clearRect(0,0,light.width,light.height);
 if(a>.02){const dusk=cl(1-Math.abs(d-.5)*2,0,1)*.7,c=[10+140*dusk,20+50*dusk,60+10*dusk].map(Math.round);lx.fillStyle=`rgba(${c},${a})`;lx.fillRect(0,0,light.width,light.height);
  lx.globalCompositeOperation='destination-out';lx.setTransform(k,0,0,k,-cx*k,-cy*k);const lamp=(px,py,r,al)=>{const q=lx.createRadialGradient(px,py,0,px,py,r);q.addColorStop(0,`rgba(0,0,0,${al})`);q.addColorStop(1,'rgba(0,0,0,0)');lx.fillStyle=q;lx.beginPath();lx.arc(px,py,r,0,7);lx.fill()};
  lamp(S.p.x,S.p.y-10,70,.55);for(const f of fires)if(f.o.fuel>0)lamp(f.x,f.y,170+Math.sin(time*20)*6,.95);for(const f of lanterns)lamp(f.x,f.y-30,130,.9)}
 x.setTransform(1,0,0,1,0,0);x.drawImage(light,0,0);x.setTransform(k,0,0,k,-cx*k,-cy*k);
 if(a>.05){x.globalCompositeOperation='lighter';for(const f of fires)if(f.o.fuel>0){const q=x.createRadialGradient(f.x,f.y,0,f.x,f.y,120);q.addColorStop(0,`rgba(255,150,60,${.22*(1-d)})`);q.addColorStop(1,'rgba(255,100,20,0)');x.fillStyle=q;x.beginPath();x.arc(f.x,f.y,120,0,7);x.fill()}for(const f of lanterns){const q=x.createRadialGradient(f.x,f.y-30,0,f.x,f.y-30,90);q.addColorStop(0,`rgba(255,200,110,${.25*(1-d)})`);q.addColorStop(1,'rgba(255,150,40,0)');x.fillStyle=q;x.beginPath();x.arc(f.x,f.y-30,90,0,7);x.fill()}x.globalCompositeOperation='source-over'}
 for(const p of parts){x.globalAlpha=Math.max(0,p.l/p.m);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}x.globalAlpha=1;
 x.font='700 15px ui-rounded,system-ui';x.textAlign='center';for(const f of floats){x.globalAlpha=Math.min(1,f.l);x.lineWidth=3;x.strokeStyle='rgba(0,0,0,.6)';x.strokeText(f.s,f.x,f.y);x.fillStyle='#fff6d8';x.fillText(f.s,f.x,f.y)}x.globalAlpha=1;
 if(work){const p=work.t/work.dur;x.lineWidth=4;x.strokeStyle='rgba(0,0,0,.45)';x.beginPath();x.arc(work.x,work.y-44,13,0,7);x.stroke();x.strokeStyle='#ffd66b';x.lineCap='round';x.beginPath();x.arc(work.x,work.y-44,13,-1.57,-1.57+p*6.283);x.stroke()}
 x.setTransform(DPR,0,0,DPR,0,0);x.textAlign='center';x.textBaseline='middle';for(const f of fly){const p=Math.min(1,f.t/.7),e=p*p*(3-2*p);x.globalAlpha=1-p*.3;x.font=`${Math.round(24-8*p)}px serif`;x.fillText(f.s,f.sx+(f.ex-f.sx)*e,f.sy+(f.ey-f.sy)*e-Math.sin(p*3.14)*46)}x.globalAlpha=1;x.textBaseline='alphabetic'}
// ---------- UI ----------
const BARS=[['hp','❤️','#ff5d6c'],['food','🍖','#f2a03d'],['water','💧','#4cb8ff'],['warm','🌡️','#ff8a4c']];
$('#bars').innerHTML=BARS.map(([k,i,c])=>`<div class="bar" id="b_${k}"><i>${i}</i><u><s style="background:${c}"></s></u></div>`).join('');
function rebuildHud(){for(const[k]of BARS){const v=S.st[k],e=$('#b_'+k);e.querySelector('s').style.width=v+'%';e.classList.toggle('low',v<20)}
 const hh=S.t*24;$('#clock').innerHTML=`<b>${daylight()>.5?'☀️':'🌙'} ${String(Math.floor(hh)).padStart(2,'0')}:${String(Math.floor(hh%1*60)).padStart(2,'0')}</b>Day ${S.day} · ${Math.round(S.tmp)}°C<br>${S.wx.n}`;const nq=QUESTS.filter(q=>!S.q[q.id]&&prog(q)>=q.t).length;$('#dock [data-p=goals] span').textContent=nq?'Goals ●'+nq:'Goals';if(panel)render()}
const rewardTxt=q=>Object.entries(q.r.items||{}).map(([k,n])=>ITEMS[k][1]+n).join(' ')+(q.r.xp?` +${q.r.xp[1]} ${SKILLS[q.r.xp[0]][1]}xp`:'');
const campHdr=()=>{const nx=C.campLevels[camp.lv];return `<p class="hint" style="margin:0 0 4px">🏕️ Camp level ${camp.lv} · +${(camp.lv-1)*4}% work speed${nx?` · next at ${nx} camp points (you have ${Math.round(camp.score)})`:' · max'}</p>`};
const chips=c=>Object.entries(c).map(([k,n])=>`<span class="chip ${(S.inv[k]||0)<n?'no':''}">${ITEMS[k][1]} ${n}</span>`).join('');
function render(){const pb=$('#pb');$('#pt').textContent={bag:'Bag',craft:'Craft',build:'Build',goals:'Goals',skills:'Skills'}[panel];let h='';
 if(panel=='bag'){const it=Object.entries(S.inv).filter(([k,v])=>v>0&&ITEMS[k]);h=it.length?`<div class="grid">${it.map(([k,v])=>`<button class="slot ${S.seed==k||(k=='rod'&&S.fish)||(k=='bucket'&&S.bucket)?'sel':''}" data-use="${k}"><b>${ITEMS[k][1]}</b><span>${ITEMS[k][0]}</span>${ITEMS[k][2]?'':`<em>${v}</em>`}</button>`).join('')}</div><p class="hint">Tap food or water to consume · tap a seed to choose what you plant · tap 🎣 rod or 🪣 bucket to equip.</p>`:'<p class="hint">Your bag is empty. Tap trees, grass and bushes to gather.</p>'}
 else if(panel=='craft'||panel=='build'){const row=r=>{const it=ITEMS[r.id]||[r.name,r.icon],own=r.kind=='tool'&&S.inv[r.id],lock=r.req&&lv(r.req[0])<r.req[1],ok=!own&&!lock&&Object.entries(r.cost).every(([k,n])=>(S.inv[k]||0)>=n)&&(!r.need||S.inv[r.need]);
  return `<div class="row"><b>${it[1]}</b><div>${it[0]}<small>${lock?`🔒 ${SKILLS[r.req[0]][0]} level ${r.req[1]}`:r.desc}${r.need?` · needs ${ITEMS[r.need][0].toLowerCase()}`:''}</small>${chips(r.cost)}</div><button data-${r.kind=='build'?'build':'craft'}="${r.id}" ${ok?'':'disabled'}>${own?'Owned':r.kind=='build'?'Place':r.kind=='cook'?'Cook':'Craft'}</button></div>`};
 h=panel=='build'?campHdr()+RECIPES.filter(r=>r.kind=='build').map(row).join(''):RECIPES.filter(r=>r.kind=='tool').map(row).join('')+'<p class="hint">🍳 Cooking — stand near a lit campfire</p>'+RECIPES.filter(r=>r.kind=='cook').map(row).join('')}
 else if(panel=='goals'){h=QUESTS.map(q=>{const p=Math.min(prog(q),q.t),done=S.q[q.id],ready=!done&&p>=q.t;return `<div class="row"><b>${done?'✅':'📜'}</b><div>${q.n}<small>${q.d} · ${p}/${q.t}</small><div class="xp"><s style="width:${p/q.t*100}%"></s></div><small>Reward: ${rewardTxt(q)}</small></div><button data-claim="${q.id}" ${ready?'':'disabled'}>${done?'Done':'Claim'}</button></div>`}).join('')}
 else h=Object.entries(SKILLS).map(([k,[n,i]])=>{const l=lv(k),a=15*(l-1)**2,b=15*l*l,p=((S.xp[k]||0)-a)/(b-a)*100;return `<div class="row"><b>${i}</b><div>${n} · Level ${l}<div class="xp"><s style="width:${p}%"></s></div></div></div>`}).join('')+`<p class="hint">Levels speed up work and boost yields. Everything you do earns XP.</p>`;
 pb.innerHTML=h}
function openPanel(p){panel=panel==p?null:p;$('#panel').classList.toggle('on',!!panel);if(panel)render()}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(!mute)AC().resume();const d=b.dataset;
 if(d.p)openPanel(d.p);else if(b.id=='px'){panel=null;$('#panel').classList.remove('on')}
 else if(d.use){const k=d.use;if(C.eat[k]){S.inv[k]--;S.st.food=Math.min(100,S.st.food+C.eat[k]);S.st.warm=Math.min(100,S.st.warm+(C.eatWarm[k]||0));toast(`${ITEMS[k][1]} Tasty`)}else if(k=='rod'){S.fish=!S.fish;if(S.fish)S.bucket=0;toast(S.fish?'🎣 Rod ready — tap water to fish':'Rod put away')}else if(k=='bucket'){S.bucket=!S.bucket;if(S.bucket)S.fish=0;toast(S.bucket?'🪣 Bucket ready — tap water to fill':'Bucket put away')}else if(k=='water'){S.inv.water--;S.st.water=Math.min(100,S.st.water+C.drinkAmt)}else if(k.startsWith('sd_'))S.seed=k;render();saveSoon()}
 else if(d.craft){const r=RECIPES.find(q=>q.id==d.craft);if(r.kind=='cook'&&!fires.some(f=>f.o.fuel>0&&Math.hypot(f.x-S.p.x,f.y-S.p.y)<C.warm.fireRadius*T))return toast('Stand near a lit campfire to cook 🔥');for(const c in r.cost)S.inv[c]-=r.cost[c];if(r.kind=='cook')S.c.cooked=(S.c.cooked||0)+1;S.inv[r.id]=r.kind=='cook'?(S.inv[r.id]||0)+1:1;xp('crafting',r.kind=='cook'?12:18);toast(`Crafted ${ITEMS[r.id][0]} ${ITEMS[r.id][1]}`);sfx('build');buzz(15);saveSoon();render()}
 else if(d.claim){const q=QUESTS.find(z=>z.id==d.claim);if(S.q[q.id]||prog(q)<q.t)return;S.q[q.id]=1;for(const k in q.r.items||{})S.inv[k]=(S.inv[k]||0)+q.r.items[k];if(q.r.xp)xp(q.r.xp[0],q.r.xp[1]);toast(`🏆 ${q.n} — reward claimed`);sfx('chime');buzz([20,40,20]);burst(S.p.x,S.p.y-20,'#ffe27a',24,100);saveSoon();render()}
 else if(d.build){build=d.build;panel=null;$('#panel').classList.remove('on');const bn2=$('#banner');bn2.textContent=`Tap to place ${RECIPES.find(q=>q.id==build).name} · ✕ cancel`;bn2.style.display='block'}});
$('#banner').onclick=endBuild;
$('#mute').textContent=mute?'🔇':'🔊';$('#mute').onclick=()=>{mute=!mute;localStorage.setItem('wc-mute',mute?'1':'0');$('#mute').textContent=mute?'🔇':'🔊';if(!mute){AC().resume();sfx('pop')}};
// ---------- input ----------
cv.addEventListener('pointerdown',e=>{if(!mute)AC().resume();ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,mv:0});cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{hover=[cl(Math.floor((cam.x+e.clientX/z)/T),0,N-1),cl(Math.floor((cam.y+e.clientY/z)/T),0,N-1)];const p=ptr.get(e.pointerId);if(!p)return;
 if(ptr.size==2){const[a,b]=[...ptr.values()],o=Math.hypot(a.x-b.x,a.y-b.y);p.x=e.clientX;p.y=e.clientY;const n=Math.hypot(a.x-b.x,a.y-b.y);z=cl(z*n/o,C.zoom.min,C.zoom.max);a.mv=b.mv=1}else{p.x=e.clientX;p.y=e.clientY;if(Math.hypot(p.x-p.sx,p.y-p.sy)>14)p.mv=1}});
cv.addEventListener('pointerup',e=>{const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(p&&!p.mv&&!ptr.size)tap(e.clientX,e.clientY)});
cv.addEventListener('pointercancel',e=>ptr.delete(e.pointerId));
cv.addEventListener('wheel',e=>{z=cl(z*(e.deltaY<0?1.1:.91),C.zoom.min,C.zoom.max)},{passive:true});
$('#sleep').addEventListener('pointerdown',()=>{sleeping=false;$('#sleep').classList.remove('on')});
addEventListener('pagehide',()=>save());document.addEventListener('visibilitychange',()=>document.hidden&&save());
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=light.width=W*DPR;cv.height=light.height=H*DPR}addEventListener('resize',resize);
let prev=0;function loop(ts){const dt=Math.min(.05,(ts-prev)/1000||0);prev=ts;update(dt);draw();requestAnimationFrame(loop)}
setTimeout(()=>{resize();terr=A.terrain();spr=A.sprites();if(!load()){S=fresh();newWx();gen()}index();cam.x=S.p.x-W/2/z;cam.y=S.p.y-(H-100)/2/z;rebuildHud();$('#load').remove();requestAnimationFrame(loop)},60);

})();
