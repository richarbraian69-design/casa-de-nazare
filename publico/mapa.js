/* Casa de Nazaré · mapa da casa em planta antiga (nanquim e aquarela)
   Planta aproximada montada a partir das fotos. 1 unidade = 1 metro.
   No plano: x = esquerda→direita da fachada, y = fundos→rua.
   No computador a folha fica deitada (rua à direita); no celular, em pé (rua embaixo). */
(function(){
'use strict';
const S=40, LW=15, LD=28, RES=.25, RAIO=.2, ESP=.16;
const TINTA='#3B2A20', VERMELHO='#B5362B', GRAFITE='#5E5850';

/* ---------- mobília (o que aparece nas fotos) ---------- */
// [tipo, x, y, w, d, opções]
const MOVEIS=[
  ['churrasqueira',.15,.15,1.7,.75],['armario',2.3,.2,.62,.62],['armario',3.15,.2,.7,.7],['sofa',4.9,2.9,2.7,.85,'s'],['ret',6.1,.35,1.2,.36],
  ['vaso',8.55,.3],['pia',9.35,.25,.45,.4],
  ['mesa',10.3,.25,2.6,.7,0],['cadeira',11.5,1.35],['estante',14.3,.45,.5,2.7],['sofa',10.25,2.35,.85,1.5,'w'],
  ['canteiro',5,4.3,4,.6],['pia',.3,4.2,.75,.55],
  ['armario',4.1,6.6,2.9,.6],['fogao',7.05,6.6],['pia',7.8,6.6,1.8,.6],['armario',10.2,6.6,.75,.7],['mesa',5.2,8.5,2.2,1.05,2],
  ['armario',11.1,6.6,1.8,.5],
  ['berco',6.4,10.65,1.4,.75],['cadeira',4.55,10.95],
  ['pia',4.2,13.6,.55,.45],['vaso',5.4,13.55],['box',6.9,13.6,1.05,1.0],
  ['cama',4.15,15.9,1.0,2.0],['armario',6,15.6,1.2,.5],['ret',4.35,18.0,.6,.4],
  ['vaso',9.95,10.6],['pia',10.55,10.6,.55,.4],['box',12,10.6,.9,1.4],
  ['armario',9.55,13.15,.6,3.0],['cama',10.6,14.7,1.9,2.1],
  ['tapete',6.2,20.3,3.6,2.6],['sofa',11.95,20.4,.95,3.4,'e'],['sofa',10.7,23.85,.9,.9,'s'],['oratorio',4.15,19.3,1.3,.55],['berco',7.4,18.65,1.4,.75],
  ['carro',.85,19.3,2.3,4.3],
];
const ARVORES=[[1.8,15.5,.9],[13.8,26,1.1],[6,26.1,.8],[11.2,26.3,.5]];
const JANELAS=[[5.5,25],[10.5,25],[7,6.5],[2,0],[12.5,0]];
const NOMES={'Salão dos fundos':'SALÃO','Banheiro dos fundos':'W.C.','Escritório':'ESCRITÓRIO','Pátio e laterais':'PÁTIO','Cozinha':'COZINHA','Despensa':'DESP.','Quarto do bebê':'Q. BEBÊ','Banheiro social':'BANHO','Quarto das crianças':'Q. CRIANÇAS','Corredor interno':'','Banheiro da suíte':'SUÍTE','Quarto do casal':'Q. CASAL','Sala':'SALA DE ESTAR','Garagem e entrada':'GARAGEM','Frente e calçada':'JARDIM'};
const AQUARELA={'Cozinha':'#D2A44E','Sala':'#C38763','Quarto do casal':'#C9A3A0','Quarto das crianças':'#A8B38D','Quarto do bebê':'#B8C3C9','Banheiro social':'#A0B2B4','Banheiro da suíte':'#A0B2B4','Banheiro dos fundos':'#A0B2B4','Escritório':'#B79A7A','Despensa':'#BFA982','Corredor interno':'#C9A27E','Salão dos fundos':'#D7C08E','Pátio e laterais':'#D49A80','Garagem e entrada':'#B9AE98','Frente e calçada':'#9FAA70'};
const PADRAO={'Cozinha':'ladrilho','Pátio e laterais':'lajota','Quarto do casal':'taco','Quarto das crianças':'taco','Quarto do bebê':'taco','Frente e calçada':'grama','Sala':'taco','Garagem e entrada':'pedra'};

/* ---------- geometria ---------- */
function edificios(){const b={};PLANTA.filter(r=>r.b).forEach(r=>{const e=b[r.b]=b[r.b]||{x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
  e.x0=Math.min(e.x0,r.x);e.y0=Math.min(e.y0,r.y);e.x1=Math.max(e.x1,r.x+r.w);e.y1=Math.max(e.y1,r.y+r.d)});return b}
function paredes(){
  const bl=edificios(),segs=new Map();
  const porta=(o,fix,m)=>PORTAS.some(([px,py,po])=>po===o&&(o==='x'?Math.abs(py-fix)<.01&&Math.abs(px-m)<.51:Math.abs(px-fix)<.01&&Math.abs(py-m)<.51));
  PLANTA.filter(r=>r.b).forEach(r=>{const bd=bl[r.b];
    const add=(o,fix,a,b)=>{for(let p=a;p<b-1e-6;p+=.5){const k=o+fix+':'+p;if(segs.has(k))continue;if(porta(o,fix,p+.25)){segs.set(k,null);continue}
      const ext=(o==='x'&&(Math.abs(fix-bd.y0)<.01||Math.abs(fix-bd.y1)<.01))||(o==='y'&&(Math.abs(fix-bd.x0)<.01||Math.abs(fix-bd.x1)<.01));
      segs.set(k,{o,fix,a:p,b:Math.min(b,p+.5),ext})}};
    add('x',r.y,r.x,r.x+r.w);add('x',r.y+r.d,r.x,r.x+r.w);add('y',r.x,r.y,r.y+r.d);add('y',r.x+r.w,r.y,r.y+r.d)});
  const L=[...segs.values()].filter(Boolean).sort((A,B)=>A.o.localeCompare(B.o)||A.fix-B.fix||A.a-B.a),out=[];
  for(const s of L){const l=out[out.length-1];if(l&&l.o===s.o&&l.fix===s.fix&&Math.abs(l.b-s.a)<1e-6&&l.ext===s.ext)l.b=s.b;else out.push({...s})}
  return out;
}
function solidos(){
  const out=[];MOVEIS.forEach(([t,x,y,w,d])=>{if(t==='tapete')return;
    if(t==='vaso')out.push({x:x-.22,y,w:.44,d:.62});else if(t==='cadeira')out.push({x:x-.2,y:y-.2,w:.4,d:.4});
    else if(t==='fogao')out.push({x,y,w:.7,d:.6});else out.push({x,y,w,d})});
  ARVORES.forEach(([x,y])=>out.push({x:x-.15,y:y-.15,w:.3,d:.3}));
  out.push({x:0,y:27.1,w:LW,d:.4});return out;
}

/* ---------- grade de caminhada (A*) ---------- */
let GRADE=null;
function criarGrade(){
  const cols=Math.round(LW/RES),rows=Math.round(LD/RES),g=new Uint8Array(cols*rows),ws=paredes(),sol=solidos();
  const dentro=(x,y)=>PLANTA.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.d);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=(i+.5)*RES,y=(j+.5)*RES;let ok=dentro(x,y);
    if(ok)for(const s of ws){const lim=ESP/2+RAIO;if(s.o==='x'){if(Math.abs(y-s.fix)<lim&&x>s.a-RAIO*.5&&x<s.b+RAIO*.5){ok=false;break}}
      else if(Math.abs(x-s.fix)<lim&&y>s.a-RAIO*.5&&y<s.b+RAIO*.5){ok=false;break}}
    if(ok)for(const b of sol){const p=RAIO*.6;if(x>b.x-p&&x<b.x+b.w+p&&y>b.y-p&&y<b.y+b.d+p){ok=false;break}}
    g[j*cols+i]=ok?1:0}
  const cel=(x,y)=>[Math.floor(x/RES),Math.floor(y/RES)];
  const livre=(x,y)=>{const [i,j]=cel(x,y);return i>=0&&j>=0&&i<cols&&j<rows&&g[j*cols+i]===1};
  const perto=(x,y)=>{const [i0,j0]=cel(x,y);let best=null,bd=1e9;for(let r=0;r<24&&!best;r++)for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){
      if(i<0||j<0||i>=cols||j>=rows||!g[j*cols+i])continue;const d=(i-i0)**2+(j-j0)**2;if(d<bd){bd=d;best=[i,j]}}
    return best?[(best[0]+.5)*RES,(best[1]+.5)*RES]:null};
  const visivel=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dy)/(RES*.4));for(let k=1;k<n;k++)if(!livre(a[0]+dx*k/n,a[1]+dy*k/n))return false;return true};
  function caminho(de,para){
    if(!livre(...de)){const p=perto(...de);if(!p)return null;de=p}
    const alvo=perto(...para);if(!alvo)return null;const [si,sj]=cel(...de),[ti,tj]=cel(...alvo);
    const N=cols*rows,G=new Float32Array(N).fill(Infinity),veio=new Int32Array(N).fill(-1),fech=new Uint8Array(N),s=sj*cols+si,t=tj*cols+ti;
    const heap=[];const push=(k,f)=>{heap.push([f,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
    const h=k=>Math.hypot(k%cols-ti,((k/cols)|0)-tj);G[s]=0;push(s,h(s));
    while(heap.length){const [,k]=pop();if(fech[k])continue;fech[k]=1;if(k===t)break;const i=k%cols,j=(k/cols)|0;
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=cols||nj>=rows)continue;
        const n=nj*cols+ni;if(!g[n]||fech[n])continue;if(di&&dj&&(!g[j*cols+ni]||!g[nj*cols+i]))continue;
        const ng=G[k]+(di&&dj?1.4142:1);if(ng<G[n]){G[n]=ng;veio[n]=k;push(n,ng+h(n))}}}
    if(veio[t]<0&&t!==s)return null;
    const pts=[];for(let k=t;k!==-1&&k!==s;k=veio[k])pts.push([(k%cols+.5)*RES,(((k/cols)|0)+.5)*RES]);pts.reverse();
    const out=[];let a=de;for(let q=0;q<pts.length;q++)if(q===pts.length-1||!visivel(a,pts[q+1])){out.push(pts[q]);a=pts[q]}
    return out;
  }
  GRADE={livre,perto,caminho};
}

/* ---------- folha (desenho estático) ---------- */
function layout(orient){
  if(orient==='p'){const ox=110,oy=110;return{orient,sw:1400,sh:900,ox,oy,to:(x,y)=>[ox+y*S,oy+(LW-x)*S],from:(sx,sy)=>[LW-(sy-oy)/S,(sx-ox)/S],titulo:[1046,728],rosa:[1300,160]}}
  const ox=100,oy=150;return{orient,sw:800,sh:1500,ox,oy,to:(x,y)=>[ox+x*S,oy+y*S],from:(sx,sy)=>[(sx-ox)/S,(sy-oy)/S],titulo:[430,1336],rosa:[150,1392]};
}
const R=n=>Math.round(n*10)/10;
function hashStr(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function circuloLapis(cx,cy,r,seed){let p='',s=seed;const rnd=()=>((s=(s*16807)%2147483647)/2147483647);
  const a0=rnd()*6,n=26;for(let i=0;i<=n;i++){const a=a0+i/(n-2)*Math.PI*2,rr=r*(1+.07*Math.sin(i*1.9+s%7))+(i>n-3?3:0);p+=(i?'L':'M')+R(cx+Math.cos(a)*rr*1.12)+' '+R(cy+Math.sin(a)*rr)}return p}
function construir(L,pf){
  const P=L.to, rs=(x,y,w,d)=>{const a=P(x,y),b=P(x+w,y+d);return{x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])}};
  const rect=(x,y,w,d,ex='')=>{const r=rs(x,y,w,d);return `<rect x="${R(r.x)}" y="${R(r.y)}" width="${R(r.w)}" height="${R(r.h)}" ${ex}/>`};
  const ln=(x1,y1,x2,y2,ex='')=>{const a=P(x1,y1),b=P(x2,y2);return `<line x1="${R(a[0])}" y1="${R(a[1])}" x2="${R(b[0])}" y2="${R(b[1])}" ${ex}/>`};
  const ell=(cx,cy,rx,ry,ex='')=>{const c=P(cx,cy),a=P(cx+rx,cy),b=P(cx,cy+ry);const sx=Math.max(Math.abs(a[0]-c[0]),Math.abs(b[0]-c[0])),sy=Math.max(Math.abs(a[1]-c[1]),Math.abs(b[1]-c[1]));
    return `<ellipse cx="${R(c[0])}" cy="${R(c[1])}" rx="${R(sx)}" ry="${R(sy)}" ${ex}/>`};
  const circ=(x,y,r,ex='')=>{const c=P(x,y);return `<circle cx="${R(c[0])}" cy="${R(c[1])}" r="${r}" ${ex}/>`};
  const id=k=>pf+k, u=k=>`url(#${pf+k})`;
  let h=`<defs>
<filter id="${id('papel')}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .15  0 0 0 .09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="${id('fibras')}"><feTurbulence type="fractalNoise" baseFrequency=".012 .04" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .42  0 0 0 0 .25  0 0 0 .10 0"/></filter>
<filter id="${id('aq')}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="2" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="7" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="2" seed="7" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 1.25" result="ga"/><feComposite in="d" in2="ga" operator="in"/></filter>
<filter id="${id('trem')}"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="5" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2"/></filter>
<filter id="${id('lapis')}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="1.6"/></filter>
<pattern id="${id('hach')}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#E6D6B7"/><line x1="0" y1="0" x2="0" y2="5" stroke="${TINTA}" stroke-width="1.3"/></pattern>
<pattern id="${id('ladrilho')}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M8 0L16 8L8 16L0 8Z" fill="none" stroke="#8C5A2B" stroke-width=".7" opacity=".45"/><circle cx="8" cy="8" r="2" fill="#8C5A2B" opacity=".25"/></pattern>
<pattern id="${id('lajota')}" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="none" stroke="#7A3B26" stroke-width=".6" opacity=".35"/></pattern>
<pattern id="${id('taco')}" width="24" height="12" patternUnits="userSpaceOnUse"><path d="M0 0h12v6H0zM12 6h12v6H12z" fill="none" stroke="#7A5A3A" stroke-width=".5" opacity=".35"/></pattern>
<pattern id="${id('grama')}" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M3 9l1-3 1 3M9 4l1-3 1 3" stroke="#5F6B3A" stroke-width=".8" fill="none" opacity=".45"/></pattern>
<pattern id="${id('pedra')}" width="26" height="22" patternUnits="userSpaceOnUse"><path d="M2 4l9-2 6 5-3 8-10 1zM16 13l8-3 1 9-8 2z" fill="none" stroke="#6E6555" stroke-width=".6" opacity=".4"/></pattern>
<radialGradient id="${id('vinh')}" cx="50%" cy="50%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#5A3A18" stop-opacity=".26"/></radialGradient>
</defs>`;
  const {sw,sh}=L;
  // papel
  h+=`<g class="mp-papel"><rect width="${sw}" height="${sh}" fill="#EFE3C7"/><rect class="fx" width="${sw}" height="${sh}" filter="${u('fibras')}"/><rect class="fx" width="${sw}" height="${sh}" fill="#fff" filter="${u('papel')}"/>
    <circle cx="${sw*.86}" cy="${sh*.16}" r="70" fill="#C9A66B" opacity=".08"/><circle cx="${sw*.2}" cy="${sh*.86}" r="90" fill="#B08850" opacity=".06"/>
    <rect x="40" y="40" width="${sw-80}" height="${sh-80}" fill="none" stroke="${TINTA}" stroke-width="2"/><rect x="48" y="48" width="${sw-96}" height="${sh-96}" fill="none" stroke="${TINTA}" stroke-width=".7"/></g>`;
  // aquarela e padrões de piso
  h+=`<g class="fx-aq">`;
  PLANTA.forEach(r=>{const q=rs(r.x,r.y,r.w,r.d);h+=`<rect class="fx" x="${R(q.x+3)}" y="${R(q.y+3)}" width="${R(q.w-6)}" height="${R(q.h-6)}" fill="${AQUARELA[r.id]||'#C9A27E'}" opacity=".42" filter="${u('aq')}"/>`});
  h+=rect(0,27.4,LW,.6,`fill="#CFC6B4" opacity=".5"`)+'</g>';
  PLANTA.forEach(r=>{if(PADRAO[r.id])h+=rect(r.x,r.y,r.w,r.d,`fill="${u(PADRAO[r.id])}"`)});
  // paredes hachuradas, portas e janelas
  h+=`<g class="fx" filter="${u('trem')}">`;
  paredes().forEach(s=>{const t=s.ext?ESP*1.5:ESP;
    h+=s.o==='x'?rect(s.a,s.fix-t/2,s.b-s.a,t,`fill="${u('hach')}" stroke="#2E1F16" stroke-width="1.4"`):rect(s.fix-t/2,s.a,t,s.b-s.a,`fill="${u('hach')}" stroke="#2E1F16" stroke-width="1.4"`)});
  h+=rect(0,17.9,4,.2,`fill="${u('hach')}" stroke="#2E1F16" stroke-width="1.2"`);
  const arco=(H,E,F)=>{const a=P(...H),b=P(...E),c=P(...F),r=Math.hypot(b[0]-a[0],b[1]-a[1]);const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    return `<path d="M${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}A${R(r)} ${R(r)} 0 0 ${cr>0?1:0} ${R(c[0])} ${R(c[1])}" fill="none" stroke="${TINTA}" stroke-width=".9"/>`};
  PORTAS.forEach(([px,py,o])=>{h+=o==='x'?arco([px-.45,py],[px-.45,py-.85],[px+.4,py]):arco([px,py-.45],[px-.85,py-.45],[px,py+.4])});
  JANELAS.forEach(([x,y])=>{h+=rect(x-.8,y-.09,1.6,.18,`fill="#EFE3C7" stroke="#2E1F16" stroke-width="1"`)+ln(x-.8,y,x+.8,y,`stroke="#2E1F16" stroke-width="1"`)});
  h+='</g>';
  // mobília em convenção de planta
  let m=`<g class="fx" fill="#F3E9D2" fill-opacity=".85" stroke="${TINTA}" stroke-width="1.1" filter="${u('trem')}">`;
  for(const [t,x,y,w,d,o] of MOVEIS){
    if(t==='ret')m+=rect(x,y,w,d,'rx="2"');
    else if(t==='armario')m+=rect(x,y,w,d)+ln(x,y,x+w,y+d,'fill="none"');
    else if(t==='estante'){m+=rect(x,y,w,d);for(let k=1;k<6;k++)m+=ln(x,y+d*k/6,x+w,y+d*k/6)}
    else if(t==='churrasqueira')m+=rect(x,y,w,d,`fill="${u('hach')}" fill-opacity="1"`)+rect(x+.3,y+.35,w-.6,.35,'fill="#3B2A20" fill-opacity=".6"');
    else if(t==='pia')m+=rect(x,y,w,d,'rx="3"')+ell(x+w/2,y+d/2,w*.32,d*.3);
    else if(t==='vaso')m+=rect(x-.2,y,.4,.18,'rx="2"')+ell(x,y+.4,.18,.22);
    else if(t==='fogao'){m+=rect(x,y,.7,.6);[[.2,.18],[.5,.18],[.2,.42],[.5,.42]].forEach(([a,b])=>m+=circ(x+a,y+b,4.5))}
    else if(t==='box')m+=rect(x,y,w,d,'fill="none"')+ln(x,y,x+w,y+d,'stroke-dasharray="3 3"')+ln(x+w,y,x,y+d,'stroke-dasharray="3 3"');
    else if(t==='berco'){m+=rect(x,y,w,d);for(let k=1;k<6;k++)m+=ln(x+w*k/6,y,x+w*k/6,y+d)}
    else if(t==='cama'){m+=rect(x,y,w,d,'rx="3"')+rect(x+.1,y+.08,w-.2,.35,'rx="4"')+ln(x,y+d*.45,x+w,y+d*.45,'fill="none"')+ln(x,y+d*.45,x+w*.35,y+d*.6,'fill="none"')}
    else if(t==='sofa'){m+=rect(x,y,w,d,'rx="4"');const e=.2;m+=o==='s'?rect(x+e,y,w-2*e,d-e,'rx="3" fill="#E8D9BC"'):o==='n'?rect(x+e,y+e,w-2*e,d-e,'rx="3" fill="#E8D9BC"'):o==='e'?rect(x,y+e,w-e,d-2*e,'rx="3" fill="#E8D9BC"'):rect(x+e,y+e,w-e,d-2*e,'rx="3" fill="#E8D9BC"')}
    else if(t==='mesa'){m+=rect(x,y,w,d,'rx="2"');for(let i=0;i<o;i++){const cx=x+.3+i*(w-.6)/Math.max(1,o-1);m+=circ(cx,y-.25,7)+circ(cx,y+d+.25,7)}}
    else if(t==='cadeira')m+=circ(x,y,8);
    else if(t==='oratorio'){m+=rect(x,y,w,d);const c=P(x+w/2,y+d/2);m+=`<path d="M${R(c[0]-5)} ${R(c[1])}h10M${R(c[0])} ${R(c[1]-7)}v14" stroke-width="1.6" fill="none"/>`}
    else if(t==='tapete')m+=rect(x,y,w,d,'fill="none" stroke-dasharray="1 4" rx="10"');
    else if(t==='canteiro')m+=rect(x,y,w,d,`fill="#C77F62" fill-opacity=".4"`)+[.6,1.7,3.2].map(k=>circ(x+k,y+d/2,9,`fill="#9FAA70" fill-opacity=".6"`)).join('');
    else if(t==='carro'){const q=rs(x,y,w,d),i=rs(x+.2,y+1.1,w-.4,1.9);m+=`<rect x="${R(q.x)}" y="${R(q.y)}" width="${R(q.w)}" height="${R(q.h)}" rx="22" fill="#E6D8BC"/><rect x="${R(i.x)}" y="${R(i.y)}" width="${R(i.w)}" height="${R(i.h)}" rx="10" fill="none"/>`}
  }
  ARVORES.forEach(([x,y,r])=>{let p='';for(let i=0;i<=14;i++){const a=i/14*Math.PI*2,rr=r*(1+.13*Math.sin(i*2.7)),q=P(x+Math.cos(a)*rr,y+Math.sin(a)*rr);p+=(i?'L':'M')+R(q[0])+' '+R(q[1])}
    m+=`<path d="${p}Z" fill="#9FAA70" fill-opacity=".55"/>`+circ(x,y,2.5,`fill="${TINTA}"`)});
  m+='</g>';h+=m;
  // cerca
  h+=`<g stroke="${TINTA}" stroke-width="1">`+ln(0,27.25,LW,27.25);for(let x=.1;x<LW;x+=1.5){const c=P(x,27.25);h+=`<rect x="${R(c[0]-2)}" y="${R(c[1]-2)}" width="4" height="4" fill="${TINTA}"/>`}h+='</g>';
  // nomes e áreas
  PLANTA.filter(r=>!r.sub&&NOMES[r.id]).forEach(r=>{const q=rs(r.x,r.y,r.w,r.d),cx=q.x+q.w/2,cy=q.y+q.h/2+4,peq=r.w*r.d<=12;
    h+=`<text class="mp-nome" x="${R(cx)}" y="${R(cy)}" ${peq?'font-size="13"':''}>${NOMES[r.id]}</text>`;
    if(r.b&&r.w*r.d>12)h+=`<text class="mp-area" x="${R(cx)}" y="${R(cy+15)}">${(r.w*r.d).toFixed(2).replace('.',',')} m²</text>`});
  // cotas
  const c0=P(0,0),c1=P(LW,LD),xa=Math.min(c0[0],c1[0]),xb=Math.max(c0[0],c1[0]),ya=Math.min(c0[1],c1[1]),yb=Math.max(c0[1],c1[1]);
  const largura=L.orient==='p'?'28,00':'15,00',altura=L.orient==='p'?'15,00':'28,00';
  h+=`<g stroke="${TINTA}" stroke-width=".7" fill="none"><line x1="${xa}" y1="${ya-32}" x2="${xb}" y2="${ya-32}"/><line x1="${xa}" y1="${ya-38}" x2="${xa}" y2="${ya-26}"/><line x1="${xb}" y1="${ya-38}" x2="${xb}" y2="${ya-26}"/>
    <line x1="${xa-32}" y1="${ya}" x2="${xa-32}" y2="${yb}"/><line x1="${xa-38}" y1="${ya}" x2="${xa-26}" y2="${ya}"/><line x1="${xa-38}" y1="${yb}" x2="${xa-26}" y2="${yb}"/></g>
    <text class="mp-area" x="${(xa+xb)/2}" y="${ya-38}">${largura}</text><text class="mp-area" x="${xa-38}" y="${(ya+yb)/2}" transform="rotate(-90 ${xa-38} ${(ya+yb)/2})">${altura}</text>`;
  const ru=P(LW/2,LD+.75);
  h+=L.orient==='p'?`<text class="mp-nome" x="${R(ru[0])}" y="${R(ru[1])}" transform="rotate(90 ${R(ru[0])} ${R(ru[1])})" font-size="13">— R U A —</text>`:`<text class="mp-nome" x="${R(ru[0])}" y="${R(ru[1]+6)}" font-size="13">— R U A —</text>`;
  // rosa dos ventos e carimbo
  h+=`<g transform="translate(${L.rosa[0]},${L.rosa[1]})" stroke="${TINTA}" fill="none"><circle r="34" stroke-width=".8"/><circle r="28" stroke-width=".5"/><path d="M0-42L7 0L0 42L-7 0Z" fill="${TINTA}" fill-opacity=".15"/><path d="M0-42L7 0L-7 0Z" fill="${TINTA}"/><path d="M-42 0L0-6L42 0L0 6Z" stroke-width=".7"/><text class="mp-nome" y="-48" font-size="14" stroke="none" fill="${TINTA}">N</text></g>`;
  h+=`<g transform="translate(${L.titulo[0]},${L.titulo[1]})"><rect width="290" height="112" fill="#F2E8D2" stroke="${TINTA}" stroke-width="1.4"/><line x1="0" y1="44" x2="290" y2="44" stroke="${TINTA}"/><line x1="0" y1="78" x2="290" y2="78" stroke="${TINTA}" stroke-width=".7"/><line x1="160" y1="78" x2="160" y2="112" stroke="${TINTA}" stroke-width=".7"/>
    <text class="mp-tipo" x="14" y="30" font-size="20">CASA DE NAZARÉ</text><text class="mp-tipo" x="14" y="66" font-size="13">Planta baixa · térreo · Xangri-lá/RS</text><text class="mp-tipo" x="14" y="100" font-size="12">ESC. 1:100</text><text class="mp-tipo mp-data" x="174" y="100" font-size="12"></text></g>`;
  // camadas que mudam
  h+=`<g class="mp-pegadas"></g><g class="mp-sel"></g><g class="mp-nots"></g><g class="mp-boneco"></g>`;
  h+=`<rect width="${sw}" height="${sh}" fill="${u('vinh')}" pointer-events="none"/>`;
  return `<svg class="mp-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" preserveAspectRatio="xMidYMid meet">${h}</svg>`;
}

/* ---------- figura de escala (o personagem) ---------- */
function figura(fase,andando,olha){
  const sw=andando?Math.sin(fase):0,bob=andando?-Math.abs(Math.sin(fase))*1.4:0,a=sw*4;
  return `<ellipse cx="0" cy="0" rx="11" ry="3.4" fill="${TINTA}" opacity=".22"/>
  <g transform="translate(0,${bob.toFixed(2)}) scale(${olha},1)">
    <path d="M-1.5 -14L${(-3+a).toFixed(1)} -.5M1.5 -14L${(3-a).toFixed(1)} -.5" stroke="${TINTA}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M-5 -28L-6.8 -12H6.8L5 -28Z" fill="${TINTA}"/>
    <path d="M1 -26L${(3+sw*3).toFixed(1)} -15" stroke="#5A4030" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="0" cy="-33" r="4.8" fill="#E7D3B5" stroke="${TINTA}" stroke-width="1"/>
    <path d="M-7.5 -36.3H7.5" stroke="${TINTA}" stroke-width="2" stroke-linecap="round"/><path d="M-4.4 -36.5Q-4 -43 0 -43T4.4 -36.5Z" fill="${TINTA}"/>
  </g>`;
}

/* ---------- estado ---------- */
const E={pos:[9.7,23.9],rota:[],destino:null,olha:1,fase:0,andando:false,pegadas:[],sel:null,atual:'Sala',seguir:false,teclas:{},cheio:false,rodando:false,ultimo:0};
let CARD=null, FULL=null; // instâncias {el, svg, L, vb, base}

function instancia(container,orient,pf){
  const L=layout(orient);container.innerHTML=construir(L,pf);
  const svg=container.querySelector('svg');const inst={el:container,svg,L,z:1,cx:L.sw/2,cy:L.sh/2,pf};
  inst.g={peg:svg.querySelector('.mp-pegadas'),sel:svg.querySelector('.mp-sel'),not:svg.querySelector('.mp-nots'),bon:svg.querySelector('.mp-boneco'),data:svg.querySelector('.mp-data')};
  const d=new Date();inst.g.data.textContent=`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
  return inst;
}
function ajustarVB(inst){
  const cw=inst.el.clientWidth||1,ch=inst.el.clientHeight||1,{sw,sh}=inst.L,asp=cw/ch;
  let bw,bh;if(sw/sh>asp){bw=sw*1.04;bh=bw/asp}else{bh=sh*1.04;bw=bh*asp}
  inst.base={w:bw,h:bh};const w=bw/inst.z,h=bh/inst.z;
  inst.cx=Math.max(Math.min(inst.cx,sw-w/2+sw*.1),w/2-sw*.1);inst.cy=Math.max(Math.min(inst.cy,sh-h/2+sh*.1),h/2-sh*.1);
  if(inst.z<=1.001){inst.cx=sw/2;inst.cy=sh/2}
  inst.vb={x:inst.cx-w/2,y:inst.cy-h/2,w,h};inst.svg.setAttribute('viewBox',`${R(inst.vb.x)} ${R(inst.vb.y)} ${R(w)} ${R(h)}`);
}
function paraSVG(inst,px,py){const r=inst.svg.getBoundingClientRect();return[inst.vb.x+(px-r.left)*inst.vb.w/r.width,inst.vb.y+(py-r.top)*inst.vb.h/r.height]}
function movendo(inst){inst.svg.classList.add('mp-mov');clearTimeout(inst.tm);inst.tm=setTimeout(()=>inst.svg.classList.remove('mp-mov'),280)}

/* ---------- camadas dinâmicas ---------- */
function infoComodo(id){const s=statsComodo(id);
  if(MAPA_MODO==='projetos'){if(!s.proj.length)return{k:'ok'};return{k:s.seg.length?'hoje':'proj',n:s.proj.length}}
  const n=s.pend.length+s.projHoje.length;if(n)return{k:'hoje',n};if(s.breve.length)return{k:'breve',n:s.breve.length};return{k:'ok'}}
function posNot(L,r){const a=L.to(r.x,r.y),b=L.to(r.x+r.w,r.y+r.d),x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),w=Math.abs(b[0]-a[0]),h=Math.abs(b[1]-a[1]);
  return[x+Math.max(24,Math.min(w*.22,58)),y+Math.max(24,Math.min(h*.24,46))]}
function desenharNots(inst){
  let h='';
  PLANTA.filter(r=>!r.sub).forEach(r=>{const i=infoComodo(r.id),[cx,cy]=posNot(inst.L,r),sd=hashStr(r.id)%2147483646+1;
    const sel=r.id===E.sel?' sel':'';
    if(i.k==='ok'){h+=`<g class="mp-not ok${sel}" data-c="${esc(r.id)}"><circle cx="${R(cx)}" cy="${R(cy)}" r="16" fill="transparent"/><path d="M${R(cx-8)} ${R(cy)}l6 7 12-15" fill="none" stroke="${GRAFITE}" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>`;return}
    const cor=i.k==='hoje'?VERMELHO:i.k==='proj'?TINTA:GRAFITE;
    h+=`<g class="mp-not ${i.k}${sel}" data-c="${esc(r.id)}"><circle cx="${R(cx)}" cy="${R(cy)}" r="20" fill="#EFE3C7" fill-opacity=".55"/>
      <path class="fxl" d="${circuloLapis(cx,cy,17,sd)}" fill="none" stroke="${cor}" stroke-width="${i.k==='breve'?2:2.4}" stroke-linecap="round" ${i.k==='breve'?'stroke-dasharray="5 4"':''} filter="url(#${inst.pf}lapis)"/>
      <text class="mp-mao" x="${R(cx)}" y="${R(cy+9)}" fill="${cor}" font-size="27">${i.n}</text></g>`;});
  inst.g.not.innerHTML=h;
  // cômodo selecionado: contorno a lápis vermelho
  let s='';const r=E.sel&&PLANTA.find(p=>p.id===E.sel&&!p.sub);
  if(r){const a=inst.L.to(r.x,r.y),b=inst.L.to(r.x+r.w,r.y+r.d),x=Math.min(a[0],b[0])+7,y=Math.min(a[1],b[1])+7,w=Math.abs(b[0]-a[0])-14,hh=Math.abs(b[1]-a[1])-14;
    s=`<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(hh)}" rx="6" fill="none" stroke="${VERMELHO}" stroke-width="2.2" stroke-dasharray="11 5" opacity=".8" filter="url(#${inst.pf}lapis)"/>`}
  inst.g.sel.innerHTML=s;
}
function desenharBoneco(inst){
  const [sx,sy]=inst.L.to(...E.pos);inst.g.bon.setAttribute('transform',`translate(${R(sx)},${R(sy)}) scale(1.1)`);
  inst.g.bon.innerHTML=figura(E.fase,E.andando,E.olha);
  let h='';const n=E.pegadas.length;E.pegadas.forEach((p,i)=>{const [x,y]=inst.L.to(p[0],p[1]);h+=`<circle cx="${R(x)}" cy="${R(y)}" r="1.7" fill="${GRAFITE}" opacity="${(.12+.5*(i+1)/n).toFixed(2)}"/>`});
  inst.g.peg.innerHTML=h;
}

/* ---------- movimento ---------- */
function comodoEm(x,y){const r=PLANTA.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.d);return r?r.id:null}
function irPara(id){const r=PLANTA.find(p=>p.id===id&&!p.sub);if(!r||!GRADE)return;selecionar(id);
  const tx=Math.min(r.x+r.w-.4,r.x+r.w/2+Math.min(.9,r.w*.3)),ty=Math.min(r.y+r.d-.4,r.y+r.d/2+Math.min(.9,r.d*.3));
  const rota=GRADE.caminho(E.pos,[tx,ty]);if(rota&&rota.length){E.rota=rota;E.destino=id}else E.destino=null;iniciar()}
function irAoPonto(x,y){if(!GRADE)return;const rota=GRADE.caminho(E.pos,[x,y]);if(rota&&rota.length){E.rota=rota;E.destino=null;iniciar()}}
function selecionar(id){E.sel=id;if(FULL)desenharNots(FULL);if(CARD)desenharNots(CARD);montarPainel()}
function dirTela(inst,dx,dy){const a=inst.L.from(500,500),b=inst.L.from(500+dx,500+dy);const vx=b[0]-a[0],vy=b[1]-a[1],n=Math.hypot(vx,vy)||1;return[vx/n,vy/n]}
function passo(dt){
  const k=E.teclas;let dx=0,dy=0;if(k.w||k.arrowup)dy-=1;if(k.s||k.arrowdown)dy+=1;if(k.a||k.arrowleft)dx-=1;if(k.d||k.arrowright)dx+=1;
  const vel=2.2;let mv=null;
  if((dx||dy)&&FULL){E.rota=[];E.destino=null;const [vx,vy]=dirTela(FULL,dx,dy);const nx=E.pos[0]+vx*vel*dt,ny=E.pos[1]+vy*vel*dt;
    if(GRADE.livre(nx,ny))mv=[nx,ny];else if(GRADE.livre(nx,E.pos[1]))mv=[nx,E.pos[1]];else if(GRADE.livre(E.pos[0],ny))mv=[E.pos[0],ny]}
  else if(E.rota.length){const [tx,ty]=E.rota[0],ex=tx-E.pos[0],ey=ty-E.pos[1],d=Math.hypot(ex,ey),st=vel*dt;
    if(d<=st){mv=[tx,ty];E.rota.shift();if(!E.rota.length&&E.destino){const id=E.destino;E.destino=null;selecionar(id);abrirGaveta()}}
    else mv=[E.pos[0]+ex/d*st,E.pos[1]+ey/d*st]}
  E.andando=!!mv;
  if(mv){const inst=FULL||CARD,a=inst.L.to(...E.pos),b=inst.L.to(...mv);if(Math.abs(b[0]-a[0])>.05)E.olha=b[0]>a[0]?1:-1;
    E.pos=mv;E.fase+=dt*10;const ul=E.pegadas[E.pegadas.length-1];
    if(!ul||Math.hypot(ul[0]-mv[0],ul[1]-mv[1])>.42){const lado=E.pegadas.length%2?1:-1,dd=ul?[mv[0]-ul[0],mv[1]-ul[1]]:[0,1],n=Math.hypot(...dd)||1;
      E.pegadas.push([mv[0]-dd[1]/n*.1*lado,mv[1]+dd[0]/n*.1*lado]);if(E.pegadas.length>36)E.pegadas.shift()}
    const c=comodoEm(...E.pos);if(c!==E.atual){E.atual=c;if(E.cheio&&c&&!E.destino)selecionar(c)}}
  return E.andando;
}
function seguirCamera(dt){
  if(!FULL||!E.seguir||FULL.z<=1.01)return false;const [sx,sy]=FULL.L.to(...E.pos),f=1-Math.exp(-dt*3.5);
  // mantém o boneco na parte visível (acima da gaveta no celular)
  const gav=document.getElementById('mp-full')?.classList.contains('mp-aberto')&&innerWidth<900?FULL.vb.h*.2:0;
  const ax=sx-FULL.cx,ay=sy+gav-FULL.cy;if(Math.abs(ax)+Math.abs(ay)>.5){FULL.cx+=ax*f;FULL.cy+=ay*f;ajustarVB(FULL);movendo(FULL);return true}return false;
}
function precisa(){return E.cheio&&!document.hidden}
function iniciar(){if(E.rodando||!precisa())return;E.rodando=true;E.ultimo=performance.now();requestAnimationFrame(quadro)}
function quadro(now){
  if(!precisa()){E.rodando=false;return}
  const dt=Math.min(.12,(now-E.ultimo)/1000);E.ultimo=now;
  const andou=passo(dt),cam=seguirCamera(dt);
  if(andou||E.estavaAndando){if(FULL)desenharBoneco(FULL);E.estavaAndando=andou}
  if(!andou&&!cam&&!Object.values(E.teclas).some(Boolean)){E.rodando=false;return}
  requestAnimationFrame(quadro);
}

/* ---------- gestos e teclado ---------- */
function ligarGestos(inst){
  const el=inst.el,ptrs=new Map();let ini=null,pinca=null,arrastou=false;
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});arrastou=false;
    if(ptrs.size===1)ini={x:e.clientX,y:e.clientY,cx:inst.cx,cy:inst.cy,not:e.target.closest&&e.target.closest('.mp-not')};
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinca={d:Math.hypot(a.x-b.x,a.y-b.y),z:inst.z};ini=null}});
  el.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinca&&ptrs.size===2){const [a,b]=[...ptrs.values()];zoomEm(inst,pinca.z*Math.hypot(a.x-b.x,a.y-b.y)/pinca.d/inst.z,(a.x+b.x)/2,(a.y+b.y)/2);arrastou=true;return}
    if(ini){const dx=e.clientX-ini.x,dy=e.clientY-ini.y;if(Math.hypot(dx,dy)>6){arrastou=true;E.seguir=false;botoes()}
      if(arrastou&&inst.z>1.001){const r=inst.svg.getBoundingClientRect();inst.cx=ini.cx-dx*inst.vb.w/r.width;inst.cy=ini.cy-dy*inst.vb.h/r.height;ajustarVB(inst);movendo(inst)}}});
  const fim=e=>{if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);
    if(e.type==='pointerup'&&ini&&!arrastou&&!ptrs.size){const not=ini.not;
      if(not){irPara(not.dataset.c);E.seguir=true;botoes()}else{const [sx,sy]=paraSVG(inst,e.clientX,e.clientY),[x,y]=inst.L.from(sx,sy);if(x>=0&&y>=0&&x<=LW&&y<=LD)irAoPonto(x,y)}}
    if(ptrs.size<2)pinca=null;if(!ptrs.size)ini=null};
  el.addEventListener('pointerup',fim);el.addEventListener('pointercancel',fim);
  el.addEventListener('wheel',e=>{e.preventDefault();zoomEm(inst,Math.exp(-e.deltaY*.0016),e.clientX,e.clientY)},{passive:false});
  el.addEventListener('dblclick',e=>zoomEm(inst,1.6,e.clientX,e.clientY));
}
function zoomEm(inst,f,px,py){
  const r=inst.svg.getBoundingClientRect();if(px==null){px=r.left+r.width/2;py=r.top+r.height/2}
  const [ax,ay]=paraSVG(inst,px,py);inst.z=Math.max(1,Math.min(6,inst.z*f));
  const w=inst.base.w/inst.z,h=inst.base.h/inst.z;inst.cx=ax-(px-r.left)/r.width*w+w/2;inst.cy=ay-(py-r.top)/r.height*h+h/2;
  ajustarVB(inst);movendo(inst);iniciar();
}
let tecladoOk=false;
function ligarTeclado(){if(tecladoOk)return;tecladoOk=true;
  window.addEventListener('keydown',e=>{if(!E.cheio)return;const t=e.target;if(t&&/input|select|textarea/i.test(t.tagName))return;if(document.getElementById('sheet')?.classList.contains('on'))return;
    const k=e.key.toLowerCase();
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){E.teclas[k]=true;if(FULL&&FULL.z>1.01){E.seguir=true;botoes()}e.preventDefault();iniciar()}
    else if(k==='escape')MapaCasa.fechar();else if(k==='+'||k==='=')FULL&&zoomEm(FULL,1.3);else if(k==='-')FULL&&zoomEm(FULL,1/1.3)});
  window.addEventListener('keyup',e=>{E.teclas[e.key.toLowerCase()]=false});
  window.addEventListener('blur',()=>{E.teclas={}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)iniciar()});
  window.addEventListener('popstate',()=>{if(E.cheio)MapaCasa.fechar(true)});
  window.addEventListener('resize',()=>{clearTimeout(E.rz);E.rz=setTimeout(()=>{if(E.cheio)montarFull();if(CARD){ajustarVB(CARD)}},150)});
}

/* ---------- tela cheia ---------- */
function overlay(){
  let o=document.getElementById('mp-full');if(o)return o;
  o=document.createElement('div');o.id='mp-full';o.className='mp-full';
  o.innerHTML=`<div class="mp-palco"></div>
    <div class="mp-top"><button class="mp-ic" data-a="voltar" aria-label="Voltar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div class="mp-tit"><b>Planta da casa</b><span class="mp-dica"></span></div>
      <div class="mp-seg"><button data-m="tarefas">Tarefas</button><button data-m="projetos">Projetos</button></div></div>
    <div class="mp-ctl"><button class="mp-ic" data-a="mais" aria-label="Aproximar">+</button><button class="mp-ic" data-a="menos" aria-label="Afastar">−</button>
      <button class="mp-ic" data-a="seguir" aria-label="Seguir o personagem"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5.5" r="2.6"/><path d="M7 4.5h10M12 9v6M9 21l3-6 3 6M8.5 12.5l3.5-2 3.5 2"/></svg></button>
      <button class="mp-ic" data-a="tudo" aria-label="Ver a folha inteira"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>
    <aside class="mp-painel"><button class="mp-alca"></button><div class="mp-pc"></div></aside>`;
  document.body.appendChild(o);
  o.querySelectorAll('.mp-seg button').forEach(b=>b.addEventListener('click',()=>{MAPA_MODO=b.dataset.m;render()}));
  o.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
    if(a==='voltar')MapaCasa.fechar();if(a==='mais')zoomEm(FULL,1.4);if(a==='menos')zoomEm(FULL,1/1.4);
    if(a==='tudo'){FULL.z=1;E.seguir=false;ajustarVB(FULL);movendo(FULL);botoes()}
    if(a==='seguir'){E.seguir=!E.seguir;if(E.seguir&&FULL.z<1.6){FULL.z=2.2}if(E.seguir){const [sx,sy]=FULL.L.to(...E.pos);FULL.cx=sx;FULL.cy=sy;ajustarVB(FULL);movendo(FULL)}botoes();iniciar()}});
  o.querySelector('.mp-alca').addEventListener('click',()=>o.classList.toggle('mp-aberto'));
  o.querySelector('.mp-dica').textContent=matchMedia('(pointer:coarse)').matches?'toque no chão para andar · pinça para zoom':'WASD ou setas para andar · clique para ir · role para zoom · arraste para mover';
  return o;
}
function abrirGaveta(){const o=document.getElementById('mp-full');if(o&&innerWidth<900)o.classList.add('mp-aberto')}
function botoes(){const o=document.getElementById('mp-full');if(!o)return;o.querySelector('[data-a="seguir"]').classList.toggle('on',!!E.seguir);
  o.querySelectorAll('.mp-seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===MAPA_MODO))}
function montarFull(){
  const o=overlay(),palco=o.querySelector('.mp-palco'),orient=innerWidth<700&&innerHeight>innerWidth?'r':'p';
  if(!FULL||FULL.L.orient!==orient){const z=FULL?FULL.z:1;FULL=instancia(palco,orient,'f');FULL.z=z;ligarGestos(FULL)}
  ajustarVB(FULL);desenharNots(FULL);desenharBoneco(FULL);botoes();montarPainel();
}
function montarPainel(){
  const o=document.getElementById('mp-full');if(!o||!E.cheio)return;const pc=o.querySelector('.mp-pc'),sc=pc.scrollTop,id=E.sel;
  if(id){const s=statsComodo(id),n=s.pend.length+s.projHoje.length,prox=s.tar.filter(t=>!s.pend.includes(t)).sort((a,b)=>status(a).d-status(b).d).slice(0,5);
    pc.innerHTML=`<div class="mp-ph"><div><div class="mp-k">Cômodo</div><h3>${esc(id)}</h3></div><button class="mp-x" onclick="MapaCasa.selecionar(null)" aria-label="Voltar à lista">×</button></div>
      <div class="mp-res"><span><b>${n}</b>para hoje</span><span><b>${s.breve.length}</b>em breve</span><span><b>${s.proj.length}</b>projetos</span></div>
      <div class="mp-sec">Para fazer agora</div><div class="mp-lista">${s.projHoje.map(p=>itemProjeto(p)).join('')}${s.pend.map(t=>itemTarefa(t)).join('')}${n?'':'<div class="mp-vazio">Nada pendente aqui hoje.</div>'}</div>
      ${prox.length?`<div class="mp-sec">Próximas</div><div class="mp-lista">${prox.map(t=>itemTarefa(t,{bar:true})).join('')}</div>`:''}
      ${s.proj.length?`<div class="mp-sec">Projetos deste cômodo</div><div class="mp-lista">${s.proj.filter(p=>!s.projHoje.includes(p)).map(p=>itemProjeto(p,{semana:true,semComodo:true})).join('')||'<div class="mp-vazio">Todos já marcados para hoje.</div>'}</div>`:''}`;
    o.querySelector('.mp-alca').textContent=`${id}${n?' · '+n+' para hoje':''}`;
  }else{
    const lista=COMODOS_MAPA.map(c=>({c,s:statsComodo(c)}));
    const at=MAPA_MODO==='projetos'?lista.filter(x=>x.s.proj.length).sort((a,b)=>b.s.seg.length-a.s.seg.length||b.s.proj.length-a.s.proj.length)
      :lista.filter(x=>x.s.pend.length+x.s.projHoje.length+x.s.breve.length).sort((a,b)=>(b.s.pend.length+b.s.projHoje.length)-(a.s.pend.length+a.s.projHoje.length)||b.s.breve.length-a.s.breve.length);
    const toda=statsComodo('Casa toda');
    pc.innerHTML=`<div class="mp-ph"><div><div class="mp-k">${MAPA_MODO==='projetos'?'Projetos':'Hoje'}</div><h3>${MAPA_MODO==='projetos'?'Projetos por cômodo':'Onde há o que fazer'}</h3></div></div>
      <div class="mp-lista">${at.map(({c,s})=>{const n=MAPA_MODO==='projetos'?s.proj.length:s.pend.length+s.projHoje.length;
        const sub=MAPA_MODO==='projetos'?(s.seg.length?`${s.seg.length} de segurança`:'projetos em aberto'):(n?`${n} para hoje`:'')+(s.breve.length?`${n?' · ':''}${s.breve.length} em breve`:'');
        const k=MAPA_MODO==='projetos'?(s.seg.length?'hoje':'proj'):(n?'hoje':'breve');
        return `<button class="mp-row" onclick="MapaCasa.ir('${c.replace(/'/g,"\\'")}')"><span class="mp-dot ${k}">${n||s.breve.length}</span><span class="mp-rt"><b>${esc(c)}</b><small>${sub}</small></span><span class="mp-go">›</span></button>`}).join('')||'<div class="mp-vazio">Tudo em dia na casa.</div>'}</div>
      ${MAPA_MODO==='tarefas'&&toda.pend.length?`<div class="mp-sec">Casa toda</div><div class="mp-lista">${toda.pend.map(t=>itemTarefa(t)).join('')}</div>`:''}`;
    o.querySelector('.mp-alca').textContent=at.length?`${at.length} cômodo${at.length>1?'s':''} com pendências`:'Tudo em dia';
  }
  pc.scrollTop=sc;
}

/* ---------- API usada pelo app ---------- */
window.MapaCasa={
  atualizar(){
    if(!GRADE)criarGrade();ligarTeclado();
    const card=document.getElementById('mpcard');
    if(card){if(!CARD||CARD.el!==card||!card.firstChild){CARD=instancia(card,'p','c');card.onclick=e=>{const n=e.target.closest('.mp-not');MapaCasa.abrir(n?n.dataset.c:null)}}
      requestAnimationFrame(()=>{if(CARD){ajustarVB(CARD);desenharNots(CARD);desenharBoneco(CARD)}})}
    if(E.cheio&&FULL){desenharNots(FULL);desenharBoneco(FULL);botoes();montarPainel()}
  },
  abrir(id){if(!GRADE)criarGrade();ligarTeclado();const o=overlay();E.cheio=true;o.classList.add('on');document.body.classList.add('mp-trava');
    if(!history.state||!history.state.mapa)history.pushState({mapa:1},'');
    requestAnimationFrame(()=>{montarFull();if(id){FULL.z=Math.max(FULL.z,1.8);const [sx,sy]=FULL.L.to(...E.pos);FULL.cx=sx;FULL.cy=sy;ajustarVB(FULL);E.seguir=true;irPara(id);botoes()}else{E.sel=null;montarPainel()}iniciar()})},
  fechar(doHistorico){if(!E.cheio)return;E.cheio=false;E.teclas={};E.rota=[];E.destino=null;E.sel=null;
    const o=document.getElementById('mp-full');o.classList.remove('on','mp-aberto');document.body.classList.remove('mp-trava');
    if(!doHistorico&&history.state&&history.state.mapa)history.back();MapaCasa.atualizar()},
  ir(id){const o=document.getElementById('mp-full');if(o)o.classList.remove('mp-aberto');if(FULL&&FULL.z<1.6){FULL.z=2;}E.seguir=true;botoes();irPara(id)},
  selecionar(id){selecionar(id)},
  _estado(){return{pos:E.pos,rota:E.rota.length,sel:E.sel,z:FULL&&FULL.z,orient:FULL&&FULL.L.orient}},
};
})();
