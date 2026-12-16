const A=(()=>{
// Procedural art: smooth noise terrain + painterly cached sprites (no image assets)
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const h=(x,y,s)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)};
const vn=(x,y,s)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return(h(xi,yi,s)*(1-u)+h(xi+1,yi,s)*u)*(1-v)+(h(xi,yi+1,s)*(1-u)+h(xi+1,yi+1,s)*u)*v};
const fbm=(x,y,s,o=3)=>{let a=.5,f=1,t=0,n=0;for(let i=0;i<o;i++){t+=a*vn(x*f,y*f,s+i);n+=a;a/=2;f*=2}return t/n};
const elev=(x,y)=>{const n=C.size/2,d=Math.min(1,Math.hypot(x-n,y-n)/n);return fbm(x*.07,y*.07,C.seed,4)+.28-d*d*d};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function terrain(){
 const R=2,N=C.size,T=C.tile,W=N*T/R,mkc=()=>{const c=document.createElement('canvas');c.width=c.height=W;return c};
 const cv=mkc(),fx=mkc(),x=cv.getContext('2d'),f=fx.getContext('2d'),img=x.createImageData(W,W),fi=f.createImageData(W,W),kind=new Uint8Array(N*N);
 for(let y=0;y<N;y++)for(let X=0;X<N;X++){const e=elev(X+.5,y+.5);kind[y*N+X]=e<.34?0:e<.40?1:2}
 const deep=[16,58,104],shal=[70,170,182],sand=[225,206,152],wet=[190,168,118],g1=[92,154,64],g2=[56,116,52];
 for(let py=0;py<W;py++)for(let px=0;px<W;px++){const tx=px*R/T,ty=py*R/T,e=elev(tx,ty),i=(py*W+px)*4;let c;
  if(e<.34){const k=cl(e/.34);c=mix(deep,shal,Math.pow(k,2.2));const fo=cl(1-Math.abs(e-.33)/.014);if(fo>0)c=mix(c,[240,248,245],fo*.8);
   const l=Math.abs(vn(tx*5+time0(px),ty*5,3)-.5);if(l<.03){fi.data[i]=fi.data[i+1]=fi.data[i+2]=255;fi.data[i+3]=110}}
  else{const m=fbm(tx*.1,ty*.1,C.seed+5,2);c=mix(wet,sand,cl((e-.34)/.025));
   if(e>.395){const gm=mix(g1,g2,cl((m-.35)*2.5));c=mix(c,gm,cl((e-.395)/.035));if(e>.43)c=c.map(v=>v*(.92+vn(tx*9,ty*9,8)*.16))}}
  const n=.95+h(px,py,3)*.1;img.data[i]=c[0]*n;img.data[i+1]=c[1]*n;img.data[i+2]=c[2]*n;img.data[i+3]=255}
 x.putImageData(img,0,0);f.putImageData(fi,0,0);return{cv,fx,kind}}
const time0=()=>0;
// ---------- sprites ----------
const SS=2,mk=(w,hh,fn)=>{const c=document.createElement('canvas');c.width=w*SS;c.height=hh*SS;const g=c.getContext('2d');g.scale(SS,SS);fn(g);return c};
const sp=(w,hh,ax,ay,s,fn)=>({c:mk(w,hh,fn),w,h:hh,ax,ay,s});
const blob=(g,cx,cy,r,c0,c1,sx=1,sy=1)=>{g.save();g.translate(cx,cy);g.scale(sx,sy);const q=g.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);q.addColorStop(0,c0);q.addColorStop(1,c1);g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()};
const shadow=(g,cx,cy,rx,ry,a=.35)=>{g.save();g.translate(cx,cy);g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx);q.addColorStop(0,`rgba(0,0,0,${a})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,rx,0,7);g.fill();g.restore()};
const tree=v=>{const r=rng(v*91+3);return sp(130,150,65,125,.78,g=>{shadow(g,78,126,42,15,.4);
 const tr=g.createLinearGradient(54,0,78,0);tr.addColorStop(0,'#5a3a1e');tr.addColorStop(.5,'#94673a');tr.addColorStop(1,'#46301a');g.fillStyle=tr;g.beginPath();g.moveTo(53,128);g.quadraticCurveTo(60,110,59,84);g.lineTo(72,84);g.quadraticCurveTo(70,110,78,128);g.fill();
 const hu=105+v*12;[[65,62,40],[38,80,28],[92,80,29],[52,42,30],[80,46,28],[66,24,22]].forEach(([a,b,c])=>blob(g,a,b,c,`hsl(${hu},48%,34%)`,`hsl(${hu+8},52%,15%)`));
 [[60,56,30],[36,74,18],[90,72,18],[50,36,20],[76,40,18],[64,20,14]].forEach(([a,b,c])=>blob(g,a,b,c,`hsl(${hu-8},62%,58%)`,`hsl(${hu},52%,32%)`));
 for(let i=0;i<46;i++){const a=r()*6.28,d=r()*38;g.fillStyle=`hsla(${hu-10+r()*25},62%,${40+r()*30}%,.55)`;g.beginPath();g.arc(65+Math.cos(a)*d,58+Math.sin(a)*d*.9,1+r()*2.2,0,7);g.fill()}})};
const boulder=(v,o)=>sp(100,80,50,62,.72,g=>{shadow(g,56,62,40,12,.4);[[50,40,34,1.2,.85,'#d3d6d9','#6c727a'],[30,48,20,1,.9,'#b5b9bd','#5d636b'],[70,46,22,1,.9,'#bfc3c7','#5d636b'],[46,28,22,1.2,.8,'#e1e3e5','#82888f']].forEach(([a,b,c,sx,sy,c0,c1])=>blob(g,a,b,c,c0,c1,sx,sy));
 blob(g,38+v*20,24,9,'#8fbf5a','#4d7c34',1.6,.6);g.strokeStyle='rgba(40,44,50,.5)';g.lineWidth=1.3;g.beginPath();g.moveTo(52,26);g.lineTo(48,40);g.lineTo(56,52);g.stroke();if(o){const r=rng(4);for(let i=0;i<9;i++)blob(g,28+r()*44,26+r()*30,2.5+r()*2,'#ffbe6a','#b0561c')}});
const pebble=()=>sp(40,30,20,22,.8,g=>{shadow(g,22,22,14,5,.35);blob(g,15,18,6,'#d8d8d8','#7b7f84',1.2,.9);blob(g,26,19,5,'#c9c9c9','#70757a',1.2,.9);blob(g,21,13,4.5,'#e4e4e4','#868b90',1.2,.9)});
const grass=v=>{const r=rng(v*17+5);return sp(64,64,32,56,.62,g=>{shadow(g,32,56,18,5,.25);for(let i=0;i<16;i++){const bx=32+r()*16-8,tx=bx+r()*26-13,ty=10+r()*24,q=g.createLinearGradient(0,56,0,ty);q.addColorStop(0,'#2f6b2c');q.addColorStop(1,i%3?'#9bd05a':'#d3df72');g.strokeStyle=q;g.lineWidth=2+r()*1.2;g.lineCap='round';g.beginPath();g.moveTo(bx,56);g.quadraticCurveTo(bx+(tx-bx)*.2,(56+ty)/2,tx,ty);g.stroke()}})};
const bush=b=>sp(90,70,45,55,.7,g=>{shadow(g,50,56,36,10,.35);[[45,38,26],[26,44,18],[64,44,19],[40,26,17],[56,28,16]].forEach(([a,c,d])=>blob(g,a,c,d,'#58a548','#1f5427'));
 [[40,32,12],[58,34,10],[28,44,8]].forEach(([a,c,d])=>blob(g,a,c,d,'#9ad968','#3e8a3a'));if(b){const r=rng(9);for(let i=0;i<10;i++){const a=r()*6.28,d=r()*22;blob(g,45+Math.cos(a)*d,36+Math.sin(a)*d*.7,4,'#ff8aa6','#a5123f')}}});
const stump=()=>sp(60,50,30,38,.78,g=>{shadow(g,32,38,22,7,.35);g.fillStyle='#6a4524';g.fillRect(14,20,28,17);blob(g,28,20,14,'#d9b27a','#9b7040',1,.55);g.strokeStyle='rgba(90,55,25,.6)';[4,8,11].forEach(r=>{g.beginPath();g.ellipse(28,20,r,r*.55,0,0,7);g.stroke()})});
const plot=w=>sp(44,44,22,22,.95,g=>{g.beginPath();g.roundRect(2,6,40,34,6);const q=g.createLinearGradient(0,6,0,40);q.addColorStop(0,w?'#4a2f1d':'#8a5e3b');q.addColorStop(1,w?'#2f1d12':'#5e3d24');g.fillStyle=q;g.fill();g.strokeStyle='#3a2414';g.lineWidth=1.5;g.stroke();g.strokeStyle=w?'rgba(0,0,0,.35)':'rgba(255,220,170,.25)';for(let i=0;i<4;i++){g.beginPath();g.moveTo(6,13+i*7);g.lineTo(38,13+i*7);g.stroke()}});
const crop=(k,s)=>sp(44,56,22,40,.95,g=>{if(k=='berry'&&s>1)blob(g,22,34,8+s*3,'#58a548','#1f5427',1.4,.85);const n=1+s*2;for(let i=0;i<n;i++){const dx=(i-(n-1)/2)*(s==1?3:4.5),hh=6+s*8+(i%2)*3,tx=22+dx*1.8,ty=40-hh;g.strokeStyle=k=='wheat'&&s==3?'#d8b24a':'#3f9a3c';g.lineWidth=1.8;g.lineCap='round';g.beginPath();g.moveTo(22+dx,40);g.quadraticCurveTo(22+dx*1.4,40-hh/2,tx,ty);g.stroke();
 if(s<3&&k!='berry')blob(g,tx,ty,3+s,'#9be56f','#2f7a30',1.4,.8);else if(k=='wheat')blob(g,tx,ty-2,3,'#f7d870','#b98a1c',.8,2.2);else if(k=='flax')blob(g,tx,ty,3.4,'#a8ccff','#4a78d8');else if(s==3)blob(g,tx,ty+6,3.2,'#ff8aa6','#a3123c')}});
const shelter=()=>sp(130,110,65,92,.8,g=>{shadow(g,70,94,56,14,.4);g.fillStyle='#5a3d1f';g.fillRect(14,14,5,80);g.fillRect(111,14,5,80);
 const q=g.createLinearGradient(0,10,0,94);q.addColorStop(0,'#d9b45c');q.addColorStop(1,'#8a6a2c');g.fillStyle=q;g.beginPath();g.moveTo(65,8);g.lineTo(122,92);g.lineTo(8,92);g.closePath();g.fill();
 g.strokeStyle='rgba(90,60,20,.45)';g.lineWidth=1.4;for(let i=0;i<14;i++){g.beginPath();g.moveTo(65,8);g.lineTo(8+i*8.8,92);g.stroke()}
 const d=g.createLinearGradient(0,40,0,92);d.addColorStop(0,'#1e140a');d.addColorStop(1,'#3a2813');g.fillStyle=d;g.beginPath();g.moveTo(65,40);g.lineTo(88,92);g.lineTo(42,92);g.closePath();g.fill();
 g.strokeStyle='#4e3418';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(65,2);g.lineTo(65,14);g.stroke()});
const bed=()=>sp(64,44,32,34,.85,g=>{shadow(g,34,34,28,8,.35);g.beginPath();g.roundRect(6,10,52,24,8);const q=g.createLinearGradient(0,10,0,34);q.addColorStop(0,'#e3cf98');q.addColorStop(1,'#b9a06a');g.fillStyle=q;g.fill();g.strokeStyle='rgba(120,90,40,.5)';for(let i=0;i<7;i++){g.beginPath();g.moveTo(10+i*7,12);g.lineTo(10+i*7,32);g.stroke()}
 g.beginPath();g.roundRect(9,13,16,12,5);g.fillStyle='#f4efe0';g.fill();g.beginPath();g.roundRect(26,15,30,17,6);g.fillStyle='#5f9a6a';g.fill()});
const fire=()=>sp(60,40,30,28,.9,g=>{shadow(g,30,28,24,8,.4);for(let i=0;i<9;i++){const a=i/9*6.28;blob(g,30+Math.cos(a)*15,24+Math.sin(a)*6,4.5,'#b9bcc0','#5f656b')}g.strokeStyle='#5a3a1e';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(18,26);g.lineTo(42,20);g.moveTo(18,20);g.lineTo(42,27);g.stroke()});
const furnace=()=>sp(80,80,40,62,.85,g=>{shadow(g,44,64,34,10,.4);g.fillStyle='#4b453f';g.fillRect(34,4,12,20);blob(g,40,40,30,'#d2cbc0','#6e675f',1.15,1);g.fillStyle='#1b1410';g.beginPath();g.ellipse(40,52,12,13,0,Math.PI,0);g.rect(28,52,24,10);g.fill();blob(g,40,57,8,'#ffcf6a','#d8541b',1.3,.8)});
const well=()=>sp(80,90,40,70,.85,g=>{shadow(g,44,70,34,10,.4);blob(g,40,56,27,'#dad7d0','#7b776f',1.1,.5);blob(g,40,54,18,'#8ad0ee','#2c6c9a',1.15,.45);g.fillStyle='#6a4524';g.fillRect(14,20,5,38);g.fillRect(61,20,5,38);g.fillStyle='#a8743a';g.beginPath();g.moveTo(6,26);g.lineTo(40,6);g.lineTo(74,26);g.closePath();g.fill();g.strokeStyle='#5a3a1e';g.lineWidth=2;g.beginPath();g.moveTo(40,24);g.lineTo(40,48);g.stroke()});
const cabin=()=>sp(150,130,75,108,.85,g=>{shadow(g,80,110,64,16,.4);for(let i=0;i<6;i++){g.fillStyle=i%2?'#8d5c30':'#7a4c26';g.beginPath();g.roundRect(20,50+i*10,110,11,5);g.fill()}
 g.fillStyle='#6b6760';g.fillRect(104,14,14,30);const q=g.createLinearGradient(0,8,0,58);q.addColorStop(0,'#b5584a');q.addColorStop(1,'#6e2f26');g.fillStyle=q;g.beginPath();g.moveTo(6,60);g.lineTo(75,8);g.lineTo(144,60);g.closePath();g.fill();g.strokeStyle='rgba(40,10,8,.4)';for(let i=1;i<5;i++){g.beginPath();g.moveTo(75-i*13,8+i*10);g.lineTo(75+i*13,8+i*10);g.stroke()}
 g.beginPath();g.roundRect(62,76,26,32,4);g.fillStyle='#3a2412';g.fill();g.beginPath();g.roundRect(30,76,18,15,3);g.fillStyle='#ffdc8c';g.fill();g.strokeStyle='#5a3a1e';g.stroke()});
const lantern=()=>sp(40,80,20,70,.9,g=>{shadow(g,22,70,12,4,.35);g.fillStyle='#3b3b40';g.fillRect(18,24,4,46);blob(g,20,20,9,'#fff0b8','#e69a2e');g.strokeStyle='#2b2b30';g.lineWidth=2;g.beginPath();g.arc(20,20,9,0,7);g.stroke();g.fillStyle='#2b2b30';g.fillRect(13,8,14,3)});
const sprinkler=()=>sp(40,50,20,40,.9,g=>{shadow(g,22,40,12,4,.35);blob(g,20,36,8,'#b5bcc4','#5d646c',1.3,.6);g.fillStyle='#7b838b';g.fillRect(18,16,4,22);blob(g,20,14,5,'#d6dbe0','#69717a')});
const hive=()=>sp(60,66,30,54,.9,g=>{shadow(g,32,54,22,7,.35);g.fillStyle='#7a4c26';g.fillRect(14,42,32,9);for(let i=0;i<4;i++){const y=40-i*9,w=28-i*5;g.beginPath();g.roundRect(30-w/2,y-8,w,10,5);g.fillStyle=i%2?'#e6b650':'#c89535';g.fill()}blob(g,30,38,3,'#2a1a08','#000')});
function sprites(){const m=(n,f)=>Array.from({length:n},(_,i)=>f(i));return{tree:m(3,tree),boulder:m(2,i=>boulder(i)),ore:boulder(0,1),furnace:furnace(),well:well(),cabin:cabin(),lantern:lantern(),sprinkler:sprinkler(),hive:hive(),pebble:pebble(),grass:m(3,grass),bush:bush(0),berry:bush(1),stump:stump(),plot:plot(0),plotW:plot(1),
 crop:{berry:m(3,i=>crop('berry',i+1)),wheat:m(3,i=>crop('wheat',i+1)),flax:m(3,i=>crop('flax',i+1))},shelter:shelter(),bed:bed(),fire:fire()}}

return{rng,fbm,terrain,shadow,blob,sprites}})();
