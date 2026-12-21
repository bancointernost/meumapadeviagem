// Rotas por rodovia (malha Natural Earth), cidades no caminho e estados cruzados.
const Rotas=(()=>{
const RAD=Math.PI/180,Q=200;let nos=null,viz,arestas,VX,VY,VA,VI,estados=[],cidades=[];const memo=new Map;
const dkm=(x1,y1,x2,y2)=>{const a=Math.sin((y2-y1)*RAD/2)**2+Math.cos(y1*RAD)*Math.cos(y2*RAD)*Math.sin((x2-x1)*RAD/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(a)))};
function estradas(j){const id=new Map,N=[];viz=[];arestas=[];const no=(x,y)=>{const k=x*1e6+y;let i=id.get(k);if(i==null){i=N.length;id.set(k,i);N.push([x/Q,y/Q]);viz.push([])}return i};let tot=0;for(const r of j)tot+=(r.length-1)/2;VX=new Float32Array(tot);VY=new Float32Array(tot);VA=new Int32Array(tot);VI=new Int32Array(tot);let k=0;
 for(const r of j){let x=0,y=0,km=0,px,py;const P=[],S=[];for(let i=1;i<r.length;i+=2){x+=r[i];y+=r[i+1];const a=x/Q,b=y/Q;if(P.length)km+=dkm(px,py,a,b);px=a;py=b;P.push([a,b]);S.push(km);VX[k]=a;VY[k]=b;VA[k]=arestas.length;VI[k++]=P.length-1}
  const a=no(Math.round(P[0][0]*Q),Math.round(P[0][1]*Q)),b=no(x,y),e={a,b,P,S,km,w:r[0]/100};viz[a].push(arestas.length);viz[b].push(arestas.length);arestas.push(e)}nos=N;memo.clear()}
function encosta(lo,la){const c=Math.cos(la*RAD)**2;let m=1e9,k=-1;for(let i=0;i<VX.length;i++){const y=VY[i]-la;if(y>1.3||y<-1.3)continue;const x=VX[i]-lo,d=x*x*c+y*y;if(d<m){m=d;k=i}}return m<1.7?{e:VA[k],i:VI[k],d:Math.sqrt(m)*111}:null}
function calcula(A,B){const reta=dkm(A.lon,A.lat,B.lon,B.lat);if(reta<12)return null;const a=encosta(A.lon,A.lat),b=encosta(B.lon,B.lat);if(!a||!b||a.d>reta*.5||b.d>reta*.5)return null;
 const ea=arestas[a.e],eb=arestas[b.e];if(a.e==b.e){const s=a.i<b.i?ea.P.slice(a.i,b.i+1):ea.P.slice(b.i,a.i+1).reverse();if(Math.abs(ea.S[a.i]-ea.S[b.i])<reta*1.5)return s}
 const g=new Map,ve=new Map,H=[],em=(n,c,de)=>{if(c<(g.get(n)??1e12)){g.set(n,c);ve.set(n,de);const f=c+dkm(...nos[n],B.lon,B.lat)*.98;H.push([f,n,c]);let i=H.length-1;while(i){const p=i-1>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}}};
 const tira=()=>{const t=H[0],u=H.pop();if(H.length){H[0]=u;let i=0;for(;;){let l=2*i+1;if(l>=H.length)break;if(l+1<H.length&&H[l+1][0]<H[l][0])l++;if(H[i][0]<=H[l][0])break;[H[l],H[i]]=[H[i],H[l]];i=l}}return t};
 em(ea.a,ea.S[a.i]*ea.w,-1);em(ea.b,(ea.km-ea.S[a.i])*ea.w,-2);let best=1e12,fim=null;
 while(H.length){const[f,n,c]=tira();if(f>=best)break;if(c>g.get(n))continue;if(n==eb.a&&c+eb.S[b.i]*eb.w<best){best=c+eb.S[b.i]*eb.w;fim=[n,0]}if(n==eb.b&&c+(eb.km-eb.S[b.i])*eb.w<best){best=c+(eb.km-eb.S[b.i])*eb.w;fim=[n,1]}for(const k of viz[n]){const e=arestas[k];em(e.a==n?e.b:e.a,c+e.km*e.w,k)}}
 if(!fim||best>reta*3.2+150)return null;
 const T=[];let n=fim[0];T.push(fim[1]?eb.P.slice(b.i):eb.P.slice(0,b.i+1).reverse());for(;;){const k=ve.get(n);if(k<0){T.push(k==-1?ea.P.slice(0,a.i+1):ea.P.slice(a.i).reverse());break}const e=arestas[k];if(e.b==n){T.push([...e.P].reverse());n=e.a}else{T.push(e.P);n=e.b}}
 return T.flat().reverse()}
// divisas
function guardaEstados(j){const arcos=[],L=[];for(const r of j)if(r.d){const p=new Float32Array(r.d.length);let x=0,y=0;for(let i=0;i<p.length;i+=2){x+=r.d[i];y+=r.d[i+1];p[i]=x/Q;p[i+1]=y/Q}arcos.push(p)}else L.push(r);
 for(const s of L){s.bb=[1e9,1e9,-1e9,-1e9];for(const r of s.r)for(const a of r){const p=arcos[a<0?~a:a];for(let i=0;i<p.length;i+=2){s.bb[0]=Math.min(s.bb[0],p[i]);s.bb[1]=Math.min(s.bb[1],p[i+1]);s.bb[2]=Math.max(s.bb[2],p[i]);s.bb[3]=Math.max(s.bb[3],p[i+1])}}}
 L.arcos=arcos;estados=L;memo.clear()}
function estadoDe(x,y){for(const s of estados){const b=s.bb;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])continue;let k=false;for(const r of s.r)for(const a of r){const p=estados.arcos[a<0?~a:a];for(let i=2;i<p.length;i+=2)if(p[i+1]>y!=p[i-1]>y&&x<(p[i-2]-p[i])*(y-p[i+1])/(p[i-1]-p[i+1])+p[i])k=!k}if(k)return s}return null}
function trecho(A,B){const chave=[A.lat,A.lon,B.lat,B.lon].join();let r=memo.get(chave);if(r!==undefined)return r;r=null;const c=nos&&calcula(A,B);
 if(c){const P=[[A.lon,A.lat],...c,[B.lon,B.lat]].filter((p,i,a)=>!i||p[0]!=a[i-1][0]||p[1]!=a[i-1][1]);const S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+dkm(...P[i-1],...P[i]));const km=S.at(-1);
  r={P,S:S.map(s=>s/km),km,cidades:[],estados:[]};const em=s=>{let i=1;while(i<P.length-1&&r.S[i]<s)i++;const t=(s-r.S[i-1])/((r.S[i]-r.S[i-1])||1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*t,P[i-1][1]+(P[i][1]-P[i-1][1])*t]};
  const n=Math.min(500,Math.max(60,Math.round(km/6))),M=[];for(let i=0;i<=n;i++)M.push(em(i/n));
  let u=null;for(let i=0;i<=n;i++){const e=estadoDe(...M[i]);if(e&&e!==u){r.estados.push({s:i/n,n:e.n,c:e.c,u:e.u,p:e.p});u=e}}
  // descarta passagens de menos de 1,5% do trajeto (a estrada só encosta na divisa)
  r.estados=r.estados.filter((e,i,a)=>!i||(a[i+1]?.s??1)-e.s>.015).filter((e,i,a)=>!i||a[i-1].n!=e.n)
  const pa=new Set([A.cc,B.cc,...r.estados.map(e=>e.c)]);
  // cidades a menos de ~13 km da estrada, as maiores primeiro, bem espaçadas
  const x0=Math.min(...M.map(p=>p[0]))-.15,x1=Math.max(...M.map(p=>p[0]))+.15,y0=Math.min(...M.map(p=>p[1]))-.15,y1=Math.max(...M.map(p=>p[1]))+.15,K=Math.min(9,Math.max(2,Math.round(km/85))),esp=Math.min(.3,.72/(K+1)),bor=Math.max(.06,Math.min(.2,28/km)),ok=[];
  for(const q of cidades){if(ok.length>=K)break;if(!pa.has(q.cc))continue;if(q.lon<x0||q.lon>x1||q.lat<y0||q.lat>y1)continue;let m=1e9,j=0;const cc=Math.cos(q.lat*RAD);for(let i=0;i<=n;i++){const d=Math.hypot((M[i][0]-q.lon)*cc,M[i][1]-q.lat);if(d<m){m=d;j=i}}const s=j/n;if(m>.12||s<bor||s>1-bor||q.n==A.n||q.n==B.n||ok.some(o=>Math.abs(o.s-s)<esp))continue;ok.push({n:q.n,s,lat:q.lat,lon:q.lon})}
  r.cidades=ok.sort((a,b)=>a.s-b.s)}
 memo.set(chave,r);return r}
return{estadoDe,estradas,estados:guardaEstados,cidades:c=>{cidades=c;memo.clear()},trecho,pronto:()=>!!nos}})();
