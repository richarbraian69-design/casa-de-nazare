/* Casa de Nazaré · mapa 3D da casa (Three.js)
   Planta aproximada montada a partir das fotos. 1 unidade = 1 metro.
   No plano: x = esquerda→direita da fachada, y = fundos→rua. No 3D: x = x, z = y, y = altura. */
(function(){
'use strict';
const URL_THREE='/vendor/three.module.min.js';
const LOTE_W=15, LOTE_D=28;
const H_BAIXA=0.85, H_ALTA=1.6, ESP=0.14;   // altura das paredes cortadas e espessura
const RES=0.25, RAIO=0.22;                  // grade de caminhada
const ACENTO='#C9433F';
const COR={
  parede:'#F6F4F0', topo:'#34302D',
  piso:{cla:'#ECE9E4',esc:'#DCD6CE',cer:'#E7E3DD',tij:'#CBB8AB',ped:'#D3CEC6',gra:'#B5BEA2'},
  branco:'#F3F1ED', madeira:'#B39778', madeiraClara:'#D6C6B1', madeiraEsc:'#5D4E43', tecido:'#C8C3BB',
  tecidoEsc:'#6A7077', escuro:'#3A3734', aco:'#A9ACAF', vidro:'#DCE6EA', vidroEsc:'#4E5862', tijolo:'#AE9686',
  planta:'#8E9B7E', tronco:'#6F5E50', carro:'#55595E', calcada:'#DAD7D2', tapete:'#D2CBC1', pedra:'#BDB5AA',
  chao:'#EFEDE9', pele:'#E3CFBE', roupa:ACENTO, cabelo:'#3A3029'
};
let T=null, carregando=null, falhou=false, M=null;

function carregar(){
  if(T) return Promise.resolve(T);
  if(!carregando) carregando=import(URL_THREE).then(m=>(T=m)).catch(e=>{falhou=true;throw e});
  return carregando;
}

/* ---------- geometria da planta ---------- */
function edificios(){
  const b={};
  PLANTA.filter(r=>r.b).forEach(r=>{const e=b[r.b]=b[r.b]||{x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
    e.x0=Math.min(e.x0,r.x);e.y0=Math.min(e.y0,r.y);e.x1=Math.max(e.x1,r.x+r.w);e.y1=Math.max(e.y1,r.y+r.d)});
  return b;
}
function segmentosParede(){
  const bl=edificios(), segs=new Map();
  const porta=(o,fix,m)=>PORTAS.some(([px,py,po])=>po===o&&(o==='x'?Math.abs(py-fix)<.01&&Math.abs(px-m)<.51:Math.abs(px-fix)<.01&&Math.abs(py-m)<.51));
  PLANTA.filter(r=>r.b).forEach(r=>{const bd=bl[r.b];
    const add=(o,fix,a,b)=>{for(let p=a;p<b-1e-6;p+=0.5){const key=o+fix+':'+p;if(segs.has(key))continue;
      if(porta(o,fix,p+0.25)){segs.set(key,null);continue}
      let h=H_BAIXA; if(o==='x'&&Math.abs(fix-bd.y0)<.01)h=H_ALTA; if(o==='y'&&Math.abs(fix-bd.x0)<.01)h=H_ALTA;
      segs.set(key,{o,fix,a:p,b:Math.min(b,p+0.5),h});}};
    add('x',r.y,r.x,r.x+r.w);add('x',r.y+r.d,r.x,r.x+r.w);add('y',r.x,r.y,r.y+r.d);add('y',r.x+r.w,r.y,r.y+r.d);
  });
  const lista=[...segs.values()].filter(Boolean).sort((A,B)=>A.o.localeCompare(B.o)||A.fix-B.fix||A.a-B.a);
  const out=[];
  for(const s of lista){const l=out[out.length-1];
    if(l&&l.o===s.o&&l.fix===s.fix&&Math.abs(l.b-s.a)<1e-6&&l.h===s.h)l.b=s.b;else out.push({...s});}
  out.push({o:'x',fix:18,a:0,b:4,h:1.2,mat:'pedra'}); // muro de pedra no fundo da garagem
  return out;
}

/* ---------- cena ---------- */
function criar(){
  const root=document.createElement('div'); root.className='m3-root';
  const canvas=document.createElement('canvas'); canvas.className='m3-canvas';
  const pinos=document.createElement('div'); pinos.className='m3-pinos';
  root.append(canvas,pinos);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
  const scene=new T.Scene(); scene.background=new T.Color(COR.chao);
  const cam=new T.OrthographicCamera(-1,1,1,-1,-200,400);

  scene.add(new T.HemisphereLight('#FFFFFF','#CFC8BE',1.35));
  const sol=new T.DirectionalLight('#FFF4E8',2.1);
  sol.position.set(LOTE_W/2-9,22,LOTE_D/2-12); sol.target.position.set(LOTE_W/2,0,LOTE_D/2);
  sol.castShadow=true; sol.shadow.mapSize.set(2048,2048);
  Object.assign(sol.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:70});
  sol.shadow.bias=-0.0004; sol.shadow.normalBias=0.03; sol.shadow.radius=3;
  scene.add(sol,sol.target);

  const mats={}; const mat=(k)=>{if(mats[k])return mats[k];
    let m;
    if(k==='vidro')m=new T.MeshStandardMaterial({color:COR.vidro,transparent:true,opacity:.28,roughness:.05,metalness:0});
    else if(k==='vidroEsc')m=new T.MeshStandardMaterial({color:COR.vidroEsc,roughness:.15,metalness:.2});
    else if(k==='aco'||k==='carro')m=new T.MeshStandardMaterial({color:COR[k],roughness:.35,metalness:.35});
    else if(k==='planta')m=new T.MeshStandardMaterial({color:COR.planta,roughness:.9,flatShading:true});
    else if(k==='acento')m=new T.MeshStandardMaterial({color:ACENTO,roughness:.6,emissive:ACENTO,emissiveIntensity:.25});
    else if(k.startsWith('piso:'))m=new T.MeshStandardMaterial({color:COR.piso[k.slice(5)],roughness:.85});
    else m=new T.MeshStandardMaterial({color:COR[k]||k,roughness:.78});
    return mats[k]=m;};

  const chao=new T.Mesh(new T.PlaneGeometry(260,260),new T.MeshStandardMaterial({color:COR.chao,roughness:1}));
  chao.rotation.x=-Math.PI/2; chao.position.set(LOTE_W/2,-0.01,LOTE_D/2); chao.receiveShadow=true; scene.add(chao);

  const casa=new T.Group(); scene.add(casa);
  const solidos=[], pisos=[];
  const caixa=(x,y,w,d,h,k,z=0,o={})=>{
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),Array.isArray(k)?k.map(mat):mat(k));
    m.position.set(x+w/2,z+h/2,y+d/2); m.castShadow=o.sombra!==false; m.receiveShadow=true; casa.add(m);
    if(o.solido!==false&&h>0.08&&z<0.6)solidos.push({x,y,w,d});
    return m;};
  const cil=(x,y,r,h,k,z=0,o={})=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,h,24),mat(k));m.position.set(x,z+h/2,y);
    m.castShadow=true;m.receiveShadow=true;casa.add(m);if(o.solido!==false)solidos.push({x:x-r,y:y-r,w:2*r,d:2*r});return m;};
  const bola=(x,y,r,k,z=0,det=1,o={})=>{const m=new T.Mesh(k==='planta'?new T.IcosahedronGeometry(r,det):new T.SphereGeometry(r,24,16),mat(k));
    m.position.set(x,z+r,y);m.castShadow=true;m.receiveShadow=true;casa.add(m);if(o.solido!==false)solidos.push({x:x-r*.8,y:y-r*.8,w:r*1.6,d:r*1.6});return m;};

  // pisos
  PLANTA.forEach(r=>{const m=new T.Mesh(new T.BoxGeometry(r.w,0.06,r.d),mat('piso:'+r.piso));
    m.position.set(r.x+r.w/2,0.03,r.y+r.d/2);m.receiveShadow=true;m.userData.comodo=r.id;casa.add(m);pisos.push(m)});
  // paredes (topo escuro, como corte de planta)
  const paredes=segmentosParede();
  paredes.forEach(s=>{const len=s.b-s.a, face=s.mat||'parede', mm=[face,face,s.mat?s.mat:'topo',face,face,face];
    if(s.o==='x')caixa(s.a,s.fix-ESP/2,len,ESP,s.h,mm,0,{solido:false});
    else caixa(s.fix-ESP/2,s.a,ESP,len,s.h,mm,0,{solido:false});});

  /* mobília (o que aparece nas fotos), em tons neutros */
  const sofa=(x,y,w,d,lado,k='tecido')=>{caixa(x,y,w,d,.42,k);
    const e=.2; if(lado==='n')caixa(x,y,w,e,.85,k,0,{solido:false});if(lado==='s')caixa(x,y+d-e,w,e,.85,k,0,{solido:false});
    if(lado==='w')caixa(x,y,e,d,.85,k,0,{solido:false});if(lado==='e')caixa(x+w-e,y,e,d,.85,k,0,{solido:false});};
  const cama=(x,y,w,d,cab='n',colcha='tecido')=>{caixa(x,y,w,d,.32,'branco');
    caixa(x+.03,y+.03,w-.06,d-.06,.16,'branco',.32,{solido:false});
    const cy=cab==='n'?y+d*.32:y; caixa(x+.02,cy,w-.04,d*.68,.05,colcha,.48,{solido:false});
    const py=cab==='n'?y+.08:y+d-.38; const n=w>1.3?2:1; for(let i=0;i<n;i++)caixa(x+.1+i*(w-.2)/n,py,(w-.2)/n-.06,.3,.1,'branco',.48,{solido:false});
    caixa(x,cab==='n'?y-.06:y+d,w,.06,.95,'madeira',0,{solido:false});};
  const mesa=(x,y,w,d,h,k)=>{caixa(x,y,w,d,.05,k,h-.05,{solido:false});
    [[x+.05,y+.05],[x+w-.1,y+.05],[x+.05,y+d-.1],[x+w-.1,y+d-.1]].forEach(([a,b])=>caixa(a,b,.05,.05,h-.05,k,0,{solido:false}));solidos.push({x,y,w,d});};
  const cadeira=(x,y,lado,k='madeira')=>{caixa(x,y,.42,.42,.45,k);
    if(lado==='n')caixa(x,y,.42,.05,.9,k,0,{solido:false});if(lado==='s')caixa(x,y+.37,.42,.05,.9,k,0,{solido:false});
    if(lado==='w')caixa(x,y,.05,.42,.9,k,0,{solido:false});if(lado==='e')caixa(x+.37,y,.05,.42,.9,k,0,{solido:false});};
  const vaso=(x,y)=>{cil(x,y+.12,.19,.4,'branco');caixa(x-.2,y-.12,.4,.16,.7,'branco',0,{solido:false});};
  const arvore=(x,y,s=1)=>{cil(x,y,.08*s,.9*s,'tronco');bola(x,y,.75*s,'planta',.7*s,1,{solido:false});};

  // salão dos fundos: churrasqueira, máquina, geladeira com micro-ondas, varal, sofás, banco de treino
  caixa(.15,.15,1.7,.75,1.5,'tijolo'); caixa(.45,.86,1.1,.04,.55,'escuro',.55,{solido:false});
  caixa(2.3,.2,.62,.62,.88,'branco'); caixa(3.15,.2,.7,.7,1.45,'branco'); caixa(3.25,.25,.5,.4,.3,'escuro',1.45,{solido:false});
  caixa(2,2.3,1.4,.5,.95,'tecido'); sofa(4.9,2.9,2.7,.85,'s','tecidoEsc'); caixa(6.1,.35,1.2,.36,.45,'escuro');
  // banheiro dos fundos
  vaso(8.55,.35); caixa(9.35,.25,.45,.4,.85,'branco');
  // escritório
  mesa(10.3,.25,2.6,.7,.76,'madeiraEsc'); cadeira(11.3,1.05,'s','escuro'); caixa(14.3,.45,.5,2.7,1.45,'escuro');
  sofa(10.25,2.35,.85,1.5,'w','tecidoEsc');
  // pátio: canteiro, tanque, arbustos
  caixa(5,4.3,4,.6,.28,'tijolo'); [[5.6,4.6,.33],[6.7,4.6,.4],[8.2,4.6,.34]].forEach(([x,y,r])=>bola(x,y,r,'planta',.25,1,{solido:false}));
  caixa(.3,4.2,.75,.55,.88,'branco');
  caixa(.6,8,.8,5,.02,'planta',0,{solido:false,sombra:false});
  arvore(1.8,15.5,.9); bola(14,8.2,.4,'planta'); bola(14,13,.35,'planta');
  // cozinha
  caixa(4.1,6.6,2.9,.6,.9,['madeiraClara','madeiraClara','branco','madeiraClara','madeiraClara','madeiraClara']);
  caixa(7.05,6.6,.7,.6,.9,'aco'); caixa(7.8,6.6,1.8,.6,.9,['madeiraClara','madeiraClara','branco','madeiraClara','madeiraClara','madeiraClara']);
  caixa(10.2,6.6,.75,.7,1.75,'aco'); mesa(5.2,8.5,2.2,1.05,.76,'madeira');
  [[5.4,8.0,'n'],[6.6,8.0,'n'],[5.4,9.6,'s'],[6.6,9.6,'s']].forEach(([x,y,l])=>cadeira(x,y,l));
  // despensa
  caixa(11.1,6.6,1.8,.5,1.6,'madeira');
  // quarto do bebê
  caixa(6.4,10.65,1.4,.75,.9,'branco'); cadeira(4.3,10.7,'n');
  // banheiro social
  caixa(4.2,13.6,.55,.45,.85,'branco'); vaso(5.4,13.65); caixa(6.9,13.6,1.05,1.0,1.9,'vidro',0,{sombra:false});
  // quarto das crianças
  cama(4.15,15.9,1.0,2.0,'n','tecidoEsc'); caixa(6,15.6,1.2,.5,.85,'madeira'); caixa(4.35,18.0,.6,.4,.35,'tecido');
  caixa(7.0,17.6,.62,.62,.42,'tecidoEsc');
  // suíte
  vaso(9.95,10.7); caixa(10.55,10.6,.55,.4,.85,'branco'); caixa(12,10.6,.9,1.4,1.9,'vidro',0,{sombra:false});
  // quarto do casal
  caixa(9.55,13.15,.6,3.0,1.2,'madeira'); cama(10.6,14.7,1.9,2.1,'n','tecido');
  caixa(10.3,14.75,.35,.35,.5,'madeira'); caixa(12.55,14.75,.35,.35,.5,'madeira');
  // sala
  caixa(6.2,20.3,3.6,2.6,.012,'tapete',0,{solido:false,sombra:false});
  sofa(11.95,20.4,.95,3.4,'e'); sofa(10.7,23.85,.9,.9,'s');
  caixa(4.15,19.3,1.3,.55,.95,'madeiraEsc'); caixa(7.4,18.65,1.4,.75,.9,'branco'); cadeira(6.3,18.75,'n','escuro');
  bola(9.4,21.2,.2,'tecido'); bola(4.45,24.4,.32,'planta');
  // garagem: carro
  caixa(.85,19.3,2.3,4.3,.62,'carro',.2); caixa(1.0,20.3,2.0,2.3,.45,'vidroEsc',.82,{solido:false});
  [[.85,20.1],[3.15,20.1],[.85,22.8],[3.15,22.8]].forEach(([x,y])=>{const r=new T.Mesh(new T.CylinderGeometry(.3,.3,.22,24),mat('escuro'));
    r.rotation.z=Math.PI/2;r.position.set(x,.3,y);r.castShadow=true;casa.add(r)});
  cadeira(3.35,18.4,'n','escuro');
  // frente: calçada, cerca, lixeira, árvores
  caixa(0,27.3,LOTE_W,.7,.04,'calcada',0,{solido:false,sombra:false});
  for(let x=.1;x<LOTE_W;x+=1.5)caixa(x,27.2,.1,.1,.95,'madeiraEsc',0,{solido:false});
  caixa(0,27.22,LOTE_W,.06,.06,'madeiraEsc',.85,{solido:false}); caixa(0,27.22,LOTE_W,.06,.06,'madeiraEsc',.4,{solido:false});
  solidos.push({x:0,y:27.1,w:LOTE_W,d:.4});
  caixa(.2,26.5,.6,.6,.95,'aco'); arvore(13.8,26,1.1); arvore(6,26.1,.8); bola(11.2,26.3,.4,'planta');

  /* destaque do cômodo selecionado */
  const destaque=new T.Group(); destaque.visible=false; scene.add(destaque);
  const desenhaDestaque=(r)=>{destaque.clear();if(!r){destaque.visible=false;return}
    const e=.06,y=.065,m=mat('acento');
    [[r.x,r.y,r.w,e],[r.x,r.y+r.d-e,r.w,e],[r.x,r.y,e,r.d],[r.x+r.w-e,r.y,e,r.d]].forEach(([x,z,w,d])=>{
      const b=new T.Mesh(new T.BoxGeometry(w,.01,d),m);b.position.set(x+w/2,y,z+d/2);destaque.add(b)});
    destaque.visible=true;};

  /* personagem */
  const boneco=new T.Group(); scene.add(boneco);
  const parte=(geo,k,x,y,z)=>{const m=new T.Mesh(geo,mat(k));m.position.set(x,y,z);m.castShadow=true;boneco.add(m);return m};
  const pernaE=new T.Group(),pernaD=new T.Group(); pernaE.position.set(-.09,.52,0); pernaD.position.set(.09,.52,0); boneco.add(pernaE,pernaD);
  [pernaE,pernaD].forEach(g=>{const p=new T.Mesh(new T.CapsuleGeometry(.065,.36,4,10),mat('escuro'));p.position.y=-.26;p.castShadow=true;g.add(p)});
  const corpo=parte(new T.CapsuleGeometry(.17,.36,6,14),'roupa',0,.86,0);
  const bracoE=new T.Group(),bracoD=new T.Group(); bracoE.position.set(-.23,1.08,0); bracoD.position.set(.23,1.08,0); boneco.add(bracoE,bracoD);
  [bracoE,bracoD].forEach(g=>{const p=new T.Mesh(new T.CapsuleGeometry(.05,.3,4,10),mat('roupa'));p.position.y=-.2;p.castShadow=true;g.add(p)});
  const cabeca=parte(new T.SphereGeometry(.14,24,16),'pele',0,1.32,0);
  parte(new T.SphereGeometry(.145,24,12,0,Math.PI*2,0,Math.PI*.5),'cabelo',0,1.34,-.01);
  const anel=new T.Mesh(new T.RingGeometry(.28,.34,40),new T.MeshBasicMaterial({color:ACENTO,transparent:true,opacity:.0}));
  anel.rotation.x=-Math.PI/2; anel.position.y=.07; boneco.add(anel);
  boneco.scale.setScalar(1.1);

  /* grade de caminhada */
  const cols=Math.round(LOTE_W/RES), rows=Math.round(LOTE_D/RES), grade=new Uint8Array(cols*rows);
  const dentroLote=(x,y)=>PLANTA.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.d);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=(i+.5)*RES,y=(j+.5)*RES;let ok=dentroLote(x,y);
    if(ok)for(const s of paredes){const lim=ESP/2+RAIO;
      if(s.o==='x'){if(Math.abs(y-s.fix)<lim&&x>s.a-RAIO*.5&&x<s.b+RAIO*.5){ok=false;break}}
      else{if(Math.abs(x-s.fix)<lim&&y>s.a-RAIO*.5&&y<s.b+RAIO*.5){ok=false;break}}}
    if(ok)for(const b of solidos){const p=RAIO*.6;if(x>b.x-p&&x<b.x+b.w+p&&y>b.y-p&&y<b.y+b.d+p){ok=false;break}}
    grade[j*cols+i]=ok?1:0;}
  const celula=(x,y)=>[Math.floor(x/RES),Math.floor(y/RES)];
  const livre=(x,y)=>{const [i,j]=celula(x,y);return i>=0&&j>=0&&i<cols&&j<rows&&grade[j*cols+i]===1};
  const maisPerto=(x,y)=>{const [i0,j0]=celula(x,y);let best=null,bd=1e9;
    for(let r=0;r<20&&!best;r++)for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){
      if(i<0||j<0||i>=cols||j>=rows||!grade[j*cols+i])continue;const d=(i-i0)**2+(j-j0)**2;if(d<bd){bd=d;best=[i,j]}}
    return best?[(best[0]+.5)*RES,(best[1]+.5)*RES]:null;};
  const visivel=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dy)/(RES*.4));
    for(let k=1;k<n;k++)if(!livre(a[0]+dx*k/n,a[1]+dy*k/n))return false;return true;};
  function caminho(de,para){
    const [si,sj]=celula(...de), alvo=maisPerto(...para); if(!alvo)return null; const [ti,tj]=celula(...alvo);
    const N=cols*rows, g=new Float32Array(N).fill(Infinity), veio=new Int32Array(N).fill(-1), fechado=new Uint8Array(N);
    const s=sj*cols+si, t=tj*cols+ti; if(!grade[s]){const p=maisPerto(...de);if(!p)return null;return caminho(p,para)}
    const heap=[]; const push=(k,f)=>{heap.push([f,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;
      if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
    const h=(k)=>{const i=k%cols,j=(k/cols)|0;return Math.hypot(i-ti,j-tj)};
    g[s]=0;push(s,h(s));
    while(heap.length){const [,k]=pop();if(fechado[k])continue;fechado[k]=1;if(k===t)break;
      const i=k%cols,j=(k/cols)|0;
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;
        if(ni<0||nj<0||ni>=cols||nj>=rows)continue;const n=nj*cols+ni;if(!grade[n]||fechado[n])continue;
        if(di&&dj&&(!grade[j*cols+ni]||!grade[nj*cols+i]))continue;
        const ng=g[k]+(di&&dj?1.4142:1);if(ng<g[n]){g[n]=ng;veio[n]=k;push(n,ng+h(n))}}}
    if(veio[t]<0&&t!==s)return null;
    const pts=[];for(let k=t;k!==-1&&k!==s;k=veio[k])pts.push([(k%cols+.5)*RES,(((k/cols)|0)+.5)*RES]);
    pts.reverse(); const lisos=[]; let a=de;
    for(let q=0;q<pts.length;q++){if(q===pts.length-1||!visivel(a,pts[q+1])){lisos.push(pts[q]);a=pts[q]}}
    return lisos;
  }

  M={root,canvas,pinos,renderer,scene,cam,casa,pisos,boneco,pernaE,pernaD,bracoE,bracoD,corpo,cabeca,anel,desenhaDestaque,
     livre,maisPerto,caminho,alvo:new T.Vector3(LOTE_W/2,0,LOTE_D/2),zoom:1,seguir:false,pos:[9.7,23.9],rot:0,rota:[],
     teclas:{},t:0,ultimo:0,rodando:false,sujo:true,cheio:false,sel:null,atual:null,pinEls:{},painelScroll:0};
  const p0=maisPerto(...M.pos); if(p0)M.pos=p0;
  M.boneco.position.set(M.pos[0],.06,M.pos[1]);
  M.ray=new T.Raycaster(); M.plano=new T.Plane(new T.Vector3(0,1,0),-0.06);
  criarPinos(); ligarEventos();
  new ResizeObserver(()=>{ajustar();M.sujo=true;iniciar()}).observe(root);
}

/* ---------- câmera ---------- */
const DIR=[1,1.12,1]; // direção da câmera (vista isométrica, ~38° de inclinação)
function posCam(){const c=M.cam,n=Math.hypot(...DIR);
  c.position.set(M.alvo.x+DIR[0]/n*80,M.alvo.y+DIR[1]/n*80,M.alvo.z+DIR[2]/n*80);c.lookAt(M.alvo);c.zoom=M.zoom;c.updateProjectionMatrix();M.sujo=true;}
function ajustar(){
  const w=M.root.clientWidth||1,h=M.root.clientHeight||1; M.renderer.setSize(w,h,false);
  // enquadra o lote inteiro com zoom 1
  const c=M.cam, alvo0=new T.Vector3(LOTE_W/2,0,LOTE_D/2), n=Math.hypot(...DIR);
  c.position.set(alvo0.x+DIR[0]/n*80,DIR[1]/n*80,alvo0.z+DIR[2]/n*80);c.lookAt(alvo0);c.updateMatrixWorld();
  const inv=c.matrixWorldInverse;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(const x of [0,LOTE_W])for(const z of [0,LOTE_D])for(const y of [0,1.6]){const v=new T.Vector3(x,y,z).applyMatrix4(inv);
    x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)}
  const pad=M.cheio?1.08:1.02, aw=(x1-x0)*pad, ah=(y1-y0)*pad, asp=w/h;
  let hw,hh; if(aw/ah>asp){hw=aw/2;hh=hw/asp}else{hh=ah/2;hw=hh*asp}
  M.base={cx:(x0+x1)/2,cy:(y0+y1)/2};
  c.left=-hw;c.right=hw;c.top=hh;c.bottom=-hh; posCam();
}
function pontoChao(cx,cy){const r=M.canvas.getBoundingClientRect();
  const ndc=new T.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);
  M.ray.setFromCamera(ndc,M.cam);const p=new T.Vector3();return M.ray.ray.intersectPlane(M.plano,p)?p:null;}
function zoomEm(f,cx,cy){
  const antes=cx!=null?pontoChao(cx,cy):null;
  M.zoom=Math.max(.8,Math.min(6,M.zoom*f));posCam();
  if(antes){const depois=pontoChao(cx,cy);if(depois){M.alvo.x+=antes.x-depois.x;M.alvo.z+=antes.z-depois.z;posCam()}}
  limitarAlvo();iniciar();
}
function deslocamento(){ // onde o boneco deve aparecer, fora do painel
  const w=M.root.clientWidth,h=M.root.clientHeight,r=M.canvas.getBoundingClientRect();
  const o=document.getElementById('m3-full');let qx=w/2,qy=h/2;
  if(M.cheio&&innerWidth>=900)qx=(w-386)/2;else if(M.cheio&&o&&o.classList.contains('m3-aberto'))qy=h*.27;
  if(qx===w/2&&qy===h/2)return [0,0];
  const c=pontoChao(r.left+w/2,r.top+h/2),q=pontoChao(r.left+qx,r.top+qy);return c&&q?[c.x-q.x,c.z-q.z]:[0,0];}
function limitarAlvo(){M.alvo.x=Math.max(-2,Math.min(LOTE_W+2,M.alvo.x));M.alvo.z=Math.max(-2,Math.min(LOTE_D+2,M.alvo.z));posCam()}

/* ---------- pinos (notificações) ---------- */
function criarPinos(){
  PLANTA.filter(r=>!r.sub).forEach(r=>{const el=document.createElement('button');el.className='m3-pin';el.type='button';
    el.innerHTML='<span class="m3-b"></span><span class="m3-n"></span>';
    el.addEventListener('click',e=>{e.stopPropagation();if(M.arrastou)return;
      if(!M.cheio){Mapa3D.abrir(r.id);return}irPara(r.id)});
    M.pinos.appendChild(el);M.pinEls[r.id]={el,r}});
}
function atualizarPinos(){
  for(const id in M.pinEls){const {el}=M.pinEls[id],s=statsComodo(id);let cls='ok',n='';
    if(MAPA_MODO==='projetos'){if(s.proj.length){cls=s.seg.length?'hoje':'proj';n=s.proj.length}}
    else{const a=s.pend.length+s.projHoje.length;if(a){cls='hoje';n=a}else if(s.breve.length){cls='breve';n=s.breve.length}}
    el.className='m3-pin '+cls+(id===M.sel?' sel':'');el.querySelector('.m3-b').textContent=n;el.querySelector('.m3-n').textContent=(innerWidth>=900?id:(CURTO[id]||'Corredor'));
    el.setAttribute('aria-label',id+(n?': '+n:''));}
}
const _v=()=>new T.Vector3();
function posicionarPinos(){
  const w=M.root.clientWidth,h=M.root.clientHeight,v=_v();
  M.root.classList.toggle('m3-perto',M.zoom>=(innerWidth>=900?1.9:2.8));
  v.set(M.pos[0],.9,M.pos[1]).project(M.cam);const bx=(v.x+1)/2*w,by=(1-v.y)/2*h;
  for(const id in M.pinEls){const {el,r}=M.pinEls[id];v.set(r.x+r.w/2,1.25,r.y+r.d/2).project(M.cam);
    const px=(v.x+1)/2*w,py=(1-v.y)/2*h;el.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    el.classList.toggle('m3-sobre',M.cheio&&Math.abs(px-bx)<34&&py-by<46&&by-py<40);}
}

/* ---------- personagem ---------- */
function comodoEm(x,y){const r=PLANTA.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.d);return r?r.id:null}
function irPara(id){const r=PLANTA.find(p=>p.id===id&&!p.sub);if(!r)return;selecionar(id);
  const tx=Math.min(r.x+r.w-.4,r.x+r.w/2+Math.min(.9,r.w*.3)),ty=Math.min(r.y+r.d-.4,r.y+r.d/2+Math.min(.9,r.d*.3));
  const rota=M.caminho(M.pos,[tx,ty]);if(rota&&rota.length){M.rota=rota;M.destino=id;M.seguir=true;atualizarBotoes()}else M.destino=null;iniciar();}
function irAoPonto(p){const rota=M.caminho(M.pos,[p.x,p.z]);if(rota&&rota.length){M.rota=rota;M.destino=null;iniciar()}}
function selecionar(id){M.sel=id;const r=id&&PLANTA.find(p=>p.id===id&&!p.sub);M.desenhaDestaque(r||null);atualizarPinos();montarPainel();M.sujo=true;}
function passo(dt){
  let dx=0,dy=0;const k=M.teclas;
  if(k.w||k.arrowup){dx-=1;dy-=1}if(k.s||k.arrowdown){dx+=1;dy+=1}if(k.a||k.arrowleft){dx-=1;dy+=1}if(k.d||k.arrowright){dx+=1;dy-=1}
  let andando=false;const vel=2.6;
  if(dx||dy){M.rota=[];M.destino=null;const n=Math.hypot(dx,dy);dx/=n;dy/=n;andando=true;
    const nx=M.pos[0]+dx*vel*dt,ny=M.pos[1]+dy*vel*dt;
    if(M.livre(nx,ny))M.pos=[nx,ny];else if(M.livre(nx,M.pos[1]))M.pos=[nx,M.pos[1]];else if(M.livre(M.pos[0],ny))M.pos=[M.pos[0],ny];
    M.rot=Math.atan2(dx,dy);}
  else if(M.rota.length){const [tx,ty]=M.rota[0],ex=tx-M.pos[0],ey=ty-M.pos[1],d=Math.hypot(ex,ey),st=vel*dt;
    if(d<=st){M.pos=[tx,ty];M.rota.shift();if(!M.rota.length&&M.destino){selecionar(M.destino);M.destino=null;const o=document.getElementById('m3-full');if(o&&innerWidth<900)o.classList.add('m3-aberto')}}else{M.pos=[M.pos[0]+ex/d*st,M.pos[1]+ey/d*st]}
    if(d>1e-3)M.rot=Math.atan2(ex,ey);andando=true;}
  const b=M.boneco;b.position.set(M.pos[0],.06,M.pos[1]);
  let dr=M.rot-b.rotation.y;while(dr>Math.PI)dr-=2*Math.PI;while(dr<-Math.PI)dr+=2*Math.PI;b.rotation.y+=dr*Math.min(1,dt*12);
  M.fase=(M.fase||0)+(andando?dt*9:0);const sw=andando?Math.sin(M.fase)*.6:0;
  M.pernaE.rotation.x=sw;M.pernaD.rotation.x=-sw;M.bracoE.rotation.x=-sw*.8;M.bracoD.rotation.x=sw*.8;
  M.corpo.position.y=.86+(andando?Math.abs(Math.sin(M.fase))*.035:Math.sin(M.t*2)*.008);
  M.anel.material.opacity=M.cheio?.55+Math.sin(M.t*3)*.25:0;
  if(M.seguir&&M.cheio){const [ox,oz]=deslocamento(),f=1-Math.exp(-dt*3.5),ax=M.pos[0]+ox-M.alvo.x,az=M.pos[1]+oz-M.alvo.z;
    if(Math.abs(ax)+Math.abs(az)>.01){M.alvo.x+=ax*f;M.alvo.z+=az*f;posCam()}}
  const c=comodoEm(...M.pos);if(c!==M.atual){M.atual=c;if(M.cheio&&c&&!M.destino)selecionar(c)}
  return andando;
}

/* ---------- laço ---------- */
function precisa(){return M&&M.root.isConnected&&!document.hidden&&(M.cheio||(typeof TAB!=='undefined'&&TAB==='casa'))}
function iniciar(){if(!M||M.rodando)return;M.rodando=true;M.ultimo=performance.now();requestAnimationFrame(quadro)}
function quadro(now){
  if(!precisa()){M.rodando=false;return}
  const dt=Math.min(.12,(now-M.ultimo)/1000);M.ultimo=now;M.t+=dt;
  const andou=passo(dt);
  if(M.cheio||andou||M.sujo){M.renderer.render(M.scene,M.cam);posicionarPinos();M.sujo=false}
  if(!M.cheio&&!andou&&!M.sujo){M.rodando=false;return} // no cartão, só redesenha quando precisa
  requestAnimationFrame(quadro);
}

/* ---------- eventos ---------- */
function ligarEventos(){
  const el=M.root, ptrs=new Map(); let ini=null, pinca=null;
  el.addEventListener('pointerdown',e=>{if(!M.cheio||e.target.closest('.m3-pin'))return;el.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});M.arrastou=false;
    if(ptrs.size===1){ini={x:e.clientX,y:e.clientY,p:pontoChao(e.clientX,e.clientY)}}
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinca={d:Math.hypot(a.x-b.x,a.y-b.y),z:M.zoom};ini=null}});
  el.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinca&&ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
      zoomEm((pinca.z*d/pinca.d)/M.zoom,(a.x+b.x)/2,(a.y+b.y)/2);M.arrastou=true;return}
    if(ini&&ini.p){if(Math.hypot(e.clientX-ini.x,e.clientY-ini.y)>6){M.arrastou=true;M.seguir=false;atualizarBotoes()}
      if(M.arrastou){const q=pontoChao(e.clientX,e.clientY);if(q){M.alvo.x+=ini.p.x-q.x;M.alvo.z+=ini.p.z-q.z;limitarAlvo();iniciar()}}}});
  const fim=e=>{if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);
    if(e.type==='pointerup'&&ini&&!M.arrastou&&ptrs.size===0){const p=pontoChao(e.clientX,e.clientY);if(p)irAoPonto(p)}
    if(ptrs.size<2)pinca=null;if(!ptrs.size)ini=null;};
  el.addEventListener('pointerup',fim);el.addEventListener('pointercancel',fim);
  el.addEventListener('wheel',e=>{if(!M.cheio)return;e.preventDefault();zoomEm(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
  el.addEventListener('click',e=>{if(!M.cheio&&!e.target.closest('.m3-pin'))Mapa3D.abrir()});
  el.addEventListener('dblclick',e=>{if(!M.cheio)return;zoomEm(1.6,e.clientX,e.clientY)});
  window.addEventListener('keydown',e=>{if(!M||!M.cheio)return;const t=e.target;if(t&&/input|select|textarea/i.test(t.tagName))return;
    if(document.getElementById('sheet')?.classList.contains('on'))return;
    const k=e.key.toLowerCase();
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){M.teclas[k]=true;if(!M.seguirManual){M.seguir=true;atualizarBotoes()}e.preventDefault();iniciar()}
    else if(k==='escape')Mapa3D.fechar();else if(k==='+'||k==='=')zoomEm(1.25);else if(k==='-')zoomEm(1/1.25);else if(k==='f'){M.seguir=!M.seguir;atualizarBotoes()}});
  window.addEventListener('keyup',e=>{if(M)M.teclas[e.key.toLowerCase()]=false});
  window.addEventListener('blur',()=>{if(M)M.teclas={}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)iniciar()});
  window.addEventListener('popstate',()=>{if(M&&M.cheio)Mapa3D.fechar(true)});
}

/* ---------- tela cheia e painel ---------- */
function overlay(){
  let o=document.getElementById('m3-full');if(o)return o;
  o=document.createElement('div');o.id='m3-full';o.className='m3-full';
  o.innerHTML=`<div class="m3-palco"></div>
    <div class="m3-top">
      <button class="m3-ic" onclick="Mapa3D.fechar()" aria-label="Voltar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
      <div class="m3-tit"><b>Mapa da casa</b><span class="m3-dica"></span></div>
      <div class="m3-seg"><button data-m="tarefas">Tarefas</button><button data-m="projetos">Projetos</button></div>
    </div>
    <div class="m3-ctl">
      <button class="m3-ic" data-a="mais" aria-label="Aproximar">+</button>
      <button class="m3-ic" data-a="menos" aria-label="Afastar">−</button>
      <button class="m3-ic" data-a="seguir" aria-label="Seguir o personagem"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="6" r="3"/><path d="M12 10v6M8 21l4-5 4 5M7 13h10"/></svg></button>
      <button class="m3-ic" data-a="tudo" aria-label="Ver a casa inteira"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
    </div>
    <aside class="m3-painel"><button class="m3-alca" aria-label="Expandir painel"></button><div class="m3-pc"></div></aside>`;
  document.body.appendChild(o);
  o.querySelectorAll('.m3-seg button').forEach(b=>b.addEventListener('click',()=>{MAPA_MODO=b.dataset.m;render()}));
  o.querySelector('.m3-ctl').addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
    if(a==='mais')zoomEm(1.35);if(a==='menos')zoomEm(1/1.35);
    if(a==='seguir'){M.seguir=!M.seguir;M.seguirManual=!M.seguir;if(M.seguir){M.alvo.set(M.pos[0],0,M.pos[1]);posCam()}atualizarBotoes();iniciar()}
    if(a==='tudo'){M.zoom=1;M.alvo.set(LOTE_W/2,0,LOTE_D/2);M.seguir=false;posCam();atualizarBotoes();iniciar()}});
  o.querySelector('.m3-alca').addEventListener('click',()=>o.classList.toggle('m3-aberto'));
  const toque=matchMedia('(pointer:coarse)').matches;
  o.querySelector('.m3-dica').textContent=toque?'Toque no chão para andar · pinça para zoom · arraste para mover':'WASD ou setas para andar · clique para ir · role para zoom · arraste para mover';
  return o;
}
function atualizarBotoes(){const o=document.getElementById('m3-full');if(!o)return;
  o.querySelector('[data-a="seguir"]').classList.toggle('on',!!M.seguir);
  o.querySelectorAll('.m3-seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===MAPA_MODO));}
function montarPainel(){
  const o=document.getElementById('m3-full');if(!o||!M.cheio)return;const pc=o.querySelector('.m3-pc');const sc=pc.scrollTop;
  const id=M.sel;
  if(id){const s=statsComodo(id),h=HOJE();
    const prox=s.tar.filter(t=>!s.pend.includes(t)).sort((a,b)=>status(a).d-status(b).d).slice(0,5);
    const n=s.pend.length+s.projHoje.length;
    pc.innerHTML=`<div class="m3-ph"><div><div class="m3-k">Cômodo</div><h3>${esc(id)}</h3></div><button class="m3-x" onclick="Mapa3D.selecionar(null)" aria-label="Voltar à lista">×</button></div>
      <div class="m3-res"><span><b>${n}</b> para hoje</span><span><b>${s.breve.length}</b> em breve</span><span><b>${s.proj.length}</b> projetos</span></div>
      <div class="m3-sec">Para fazer agora</div>
      <div class="m3-lista">${s.projHoje.map(p=>itemProjeto(p)).join('')}${s.pend.map(t=>itemTarefa(t)).join('')}${n?'':'<div class="m3-vazio">Nada pendente aqui hoje.</div>'}</div>
      ${prox.length?`<div class="m3-sec">Próximas</div><div class="m3-lista">${prox.map(t=>itemTarefa(t,{bar:true})).join('')}</div>`:''}
      ${s.proj.length?`<div class="m3-sec">Projetos deste cômodo</div><div class="m3-lista">${s.proj.filter(p=>!s.projHoje.includes(p)).map(p=>itemProjeto(p,{semana:true,semComodo:true})).join('')||'<div class="m3-vazio">Todos já marcados para hoje.</div>'}</div>`:''}`;
    o.querySelector('.m3-alca').textContent=`${id}${n?' · '+n+' para hoje':''}`;
  } else {
    const lista=COMODOS_MAPA.map(c=>({c,s:statsComodo(c)}));
    const at=MAPA_MODO==='projetos'
      ?lista.filter(x=>x.s.proj.length).sort((a,b)=>b.s.seg.length-a.s.seg.length||b.s.proj.length-a.s.proj.length)
      :lista.filter(x=>x.s.pend.length+x.s.projHoje.length+x.s.breve.length).sort((a,b)=>(b.s.pend.length+b.s.projHoje.length)-(a.s.pend.length+a.s.projHoje.length)||b.s.breve.length-a.s.breve.length);
    const toda=statsComodo('Casa toda');
    pc.innerHTML=`<div class="m3-ph"><div><div class="m3-k">${MAPA_MODO==='projetos'?'Projetos':'Hoje'}</div><h3>${MAPA_MODO==='projetos'?'Projetos por cômodo':'Onde há o que fazer'}</h3></div></div>
      <div class="m3-lista">${at.map(({c,s})=>{const n=MAPA_MODO==='projetos'?s.proj.length:s.pend.length+s.projHoje.length;
        const sub=MAPA_MODO==='projetos'?(s.seg.length?`${s.seg.length} de segurança`:'projetos em aberto'):(n?`${n} para hoje`:'')+(s.breve.length?`${n?' · ':''}${s.breve.length} em breve`:'');
        return `<button class="m3-row" onclick="Mapa3D.ir('${c.replace(/'/g,"\\'")}')"><span class="m3-dot ${MAPA_MODO==='projetos'?(s.seg.length?'hoje':'proj'):(n?'hoje':'breve')}">${n||s.breve.length}</span><span class="m3-rt"><b>${esc(c)}</b><small>${sub}</small></span><span class="m3-go">›</span></button>`}).join('')||'<div class="m3-vazio">Tudo em dia na casa.</div>'}</div>
      ${MAPA_MODO==='tarefas'&&toda.pend.length?`<div class="m3-sec">Casa toda</div><div class="m3-lista">${toda.pend.map(t=>itemTarefa(t)).join('')}</div>`:''}`;
    o.querySelector('.m3-alca').textContent=at.length?`${at.length} cômodo${at.length>1?'s':''} com pendências`:'Tudo em dia';
  }
  pc.scrollTop=sc;
}

/* ---------- API usada pelo app ---------- */
window.Mapa3D={
  atualizar(){
    const card=document.getElementById('m3card');
    if(!T){if(card&&!falhou)card.innerHTML='<div class="m3-load">Carregando a casa…</div>';
      if(falhou){if(card)card.innerHTML='<div class="m3-load">Não foi possível abrir o mapa 3D neste aparelho.</div>';return}
      carregar().then(()=>{try{criar()}catch(e){falhou=true;console.error(e)}Mapa3D.atualizar()}).catch(()=>Mapa3D.atualizar());return}
    if(!M)return;
    if(M.cheio){const palco=document.querySelector('#m3-full .m3-palco');if(palco&&M.root.parentNode!==palco)palco.appendChild(M.root)}
    else if(card&&M.root.parentNode!==card){card.innerHTML='';card.appendChild(M.root)}
    atualizarPinos();atualizarBotoes();montarPainel();M.sujo=true;iniciar();
  },
  abrir(id){if(!M)return;const o=overlay();M.cheio=true;o.classList.add('on');document.body.classList.add('m3-trava');
    if(!history.state||!history.state.mapa)history.pushState({mapa:1},'');
    o.querySelector('.m3-palco').appendChild(M.root);
    requestAnimationFrame(()=>{ajustar();M.zoom=innerWidth>=900?1.25:1.5;M.seguir=true;M.alvo.set(M.pos[0],0,M.pos[1]);posCam();
      if(id)irPara(id);else selecionar(comodoEm(...M.pos)==='Pátio e laterais'?null:M.sel);atualizarBotoes();montarPainel();iniciar()});
  },
  fechar(doHistorico){if(!M||!M.cheio)return;M.cheio=false;M.teclas={};M.rota=[];
    const o=document.getElementById('m3-full');o.classList.remove('on','m3-aberto');document.body.classList.remove('m3-trava');
    M.desenhaDestaque(null);M.sel=null;M.zoom=1;M.alvo.set(LOTE_W/2,0,LOTE_D/2);M.seguir=false;
    if(!doHistorico&&history.state&&history.state.mapa)history.back();
    Mapa3D.atualizar();requestAnimationFrame(()=>{ajustar();M.sujo=true;iniciar()});
  },
  ir(id){const o=document.getElementById('m3-full');if(o)o.classList.remove('m3-aberto');irPara(id)},
  _estado(){return M&&{pos:M.pos,rota:M.rota.length,sel:M.sel,destino:M.destino,zoom:M.zoom}},
  selecionar(id){selecionar(id)},
};
})();
