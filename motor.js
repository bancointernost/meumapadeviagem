// Motor do vídeo: globo ortográfico (WebGL para a foto, canvas 2D para contornos, rota e textos).
const Motor=(()=>{
const RAD=Math.PI/180,KM=6371,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},ease=x=>x<.5?4*x*x*x:1-((-2*x+2)**3)/2;
const vec=(la,lo)=>{la*=RAD;lo*=RAD;return[Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ang=(a,b)=>Math.atan2(Math.hypot(...cross(a,b)),dot(a,b));
const slerp=(a,b,t)=>{const d=ang(a,b);if(d<1e-6)return a;const s=Math.sin(d);if(s<1e-4){const m=norm(cross(a,[.3,.5,.8]));return t<.5?slerp(a,m,t*2):slerp(m,b,t*2-1)}const p=Math.sin((1-t)*d)/s,q=Math.sin(t*d)/s;return[0,1,2].map(i=>a[i]*p+b[i]*q)};
const dist=(a,b)=>ang(vec(a.lat,a.lon),vec(b.lat,b.lon))*KM;
const ESTILO={
 satelite:{img:0,dia:'d',mar:'11,42,78',marA:.9,costa:'255,255,255',ink:'#fff',veu:'4,9,20',rota:'#ff3d9a',casca:'#fff',fundo:'#05070f'},
 noite:{img:1,dia:'n',mar:'5,12,28',marA:.85,costa:'150,190,230',ink:'#fff',veu:'2,4,12',rota:'#ff5aa9',casca:'#fff',fundo:'#03040a'},
 ilustrado:{img:-1,mar:'168,217,232',marA:1,costa:'168,85,27',ink:'#13242e',veu:'214,238,245',rota:'#d6127e',casca:'#fff',fundo:'#7fc0d6',terra:'#fbfbf2'}};
let nomesEst=[],mapa=[],gl,prog,U,glc,tex=[];
const EST={carro:1,onibus:1,moto:1},via=(a,b,m)=>EST[m]&&typeof Rotas!="undefined"?Rotas.trecho(a,b):null;
function carregaMapa(j){mapa=mapa.concat(j.map(({t,d})=>{const n=d.length/2,p=new Float32Array(n*3),g=new Float32Array(n*2);let x=0,y=0,c=[0,0,0];for(let i=0;i<n;i++){x+=d[i*2];y+=d[i*2+1];{let k=x/100;if(i&&y>-8000){while(k-g[i*2-2]>180)k-=360;while(k-g[i*2-2]<-180)k+=360}g[i*2]=k};g[i*2+1]=y/100;const v=vec(y/100,x/100);p.set(v,i*3);c[0]+=v[0];c[1]+=v[1];c[2]+=v[2]}c=norm(c);let r=0;for(let i=0;i<n;i++)r=Math.max(r,Math.hypot(p[i*3]-c[0],p[i*3+1]-c[1],p[i*3+2]-c[2]));return{t,p,n,c,r,g,bb:[0,1].map(k=>{let a=1e9,b=-1e9;for(let i=k;i<n*2;i+=2){a=Math.min(a,g[i]);b=Math.max(b,g[i])}return[a,b]})}}))}
const contem=(q,x,y)=>dentro(q,x,y)||dentro(q,x+360,y)||dentro(q,x-360,y);
const dentro=(q,x,y)=>{const[[a,b],[c,d]]=q.bb;if(x<a||x>b||y<c||y>d)return false;const g=q.g;let k=false;for(let i=0,j=q.n-1;i<q.n;j=i++){const yi=g[i*2+1],yj=g[j*2+1];if(yi>y!=yj>y&&x<(g[j*2]-g[i*2])*(y-yi)/(yj-yi)+g[i*2])k=!k}return k};
function iniciaGL(){glc=document.createElement('canvas');gl=glc.getContext('webgl2',{alpha:false,antialias:false});if(!gl)return false;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 prog=gl.createProgram();
 gl.attachShader(prog,sh(gl.VERTEX_SHADER,`#version 300 es
 void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`));
 gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;uniform sampler2D T;uniform vec2 C;uniform float R,N,E;uniform mat3 M;out vec4 o;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 vec4 cub(vec2 uv,float l){vec2 s=vec2(textureSize(T,0));vec2 p=uv*s-.5,f=fract(p);p-=f;vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,d=f*f*f/6.;
  vec2 g=a+b,k=c+d,q=(p-.5+b/g)/s+0./s,r=(p+1.5+d/k)/s;
  return (textureLod(T,vec2(q.x,q.y),l)*g.x+textureLod(T,vec2(r.x,q.y),l)*k.x)*g.y+(textureLod(T,vec2(q.x,r.y),l)*g.x+textureLod(T,vec2(r.x,r.y),l)*k.x)*k.y;}
 void main(){vec2 q=(gl_FragCoord.xy-C)/R;float r=length(q),px=1./R;
  vec2 g=floor(gl_FragCoord.xy/E/3.);float s=h(g);vec3 sky=vec3(.018,.026,.058)+vec3(.8)*step(.9985,s)*h(g+7.);
  sky+=vec3(.25,.5,.95)*exp(-max(r-1.,0.)*13.)*.75;
  vec3 c=sky;if(r<1.){float z=sqrt(1.-r*r);vec3 w=M*vec3(q,z);vec2 uv=vec2(atan(w.y,w.x)/6.2831853+.5,.5-asin(clamp(w.z,-1.,1.))/3.14159265);
   float l=max(0.,log2(4096./(6.2831853*R)));vec3 t=l>0.?textureLod(T,uv,l).rgb:cub(uv,0.).rgb;
   t=N>.5?pow(t,vec3(.85))*1.35:pow(t,vec3(.78))*1.22;
   float f=pow(1.-z,2.6);t=mix(t,vec3(.35,.62,1.),f*.7)*mix(.78,1.,z);c=mix(sky,t,smoothstep(1.,1.-1.5*px,r));}
  o=vec4(c,1);}`));
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));pt=gl.createProgram();gl.attachShader(pt,gl.getAttachedShaders(prog)[0]);gl.attachShader(pt,sh(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;uniform sampler2D S;uniform vec2 C;uniform float R,E;uniform mat3 M;uniform vec3 T;out vec4 o;
 const float P=6.2831853;
 vec3 am(vec2 p){return textureLod(S,(p*1024.+4.)/1032.,0.).rgb;}
 vec3 cub(vec2 p){vec2 s=p*1024.+3.5,f=fract(s);s-=f;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,q=w2/w;
  vec2 a=(s-.5)/1032.,b=(s+.5+q)/1032.,c=(s+2.5)/1032.;
  vec3 r=textureLod(S,b,0.).rgb*w.x*w.y+textureLod(S,vec2(a.x,b.y),0.).rgb*w0.x*w.y+textureLod(S,vec2(c.x,b.y),0.).rgb*w3.x*w.y+textureLod(S,vec2(b.x,a.y),0.).rgb*w.x*w0.y+textureLod(S,vec2(b.x,c.y),0.).rgb*w.x*w3.y;
  return max(r/(w.x*w.y+(w0.x+w3.x)*w.y+w.x*(w0.y+w3.y)),0.);}
 void main(){vec2 q=(gl_FragCoord.xy-C)/R;float r=length(q);if(r>=1.)discard;float z=sqrt(1.-r*r);vec3 w=M*vec3(q,z);if(abs(w.z)>.99627)discard;
  vec2 m=vec2(atan(w.y,w.x)/P+.5,.5-atanh(w.z)/P)*T.z-T.xy;if(m.x<0.||m.y<0.||m.x>=1.||m.y>=1.)discard;
  vec3 t=cub(m);
  if(E>.5){t=pow(t,vec3(.82))*1.4;}
  else{float az=smoothstep(.02,.16,t.b-max(t.r,t.g*.95));vec3 terra=pow(t,vec3(.74))*1.2;float l=dot(terra,vec3(.3,.59,.11));terra=mix(vec3(l),terra,1.1);vec3 mar=pow(t,vec3(1.05))*vec3(.72,.86,.82);t=mix(terra,mar,az);}
  float f=pow(1.-z,2.6);t=mix(t,vec3(.35,.62,1.),f*.7)*mix(.78,1.,z);float al=smoothstep(1.,1.-1.5/R,r)*(1.-smoothstep(.9945,.9962,abs(w.z)));o=vec4(t,al);}`));
 gl.linkProgram(pt);if(!gl.getProgramParameter(pt,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pt));PU={};for(const n of['C','R','M','T','E'])PU[n]=gl.getUniformLocation(pt,n);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.useProgram(prog);U={};for(const n of['C','R','M','N','E'])U[n]=gl.getUniformLocation(prog,n);gl.bindVertexArray(gl.createVertexArray());return true}
function textura(i,bmp){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);gl.generateMipmap(gl.TEXTURE_2D);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);tex[i]=t}

// ---------- blocos em alta (Web Mercator, 1024 px + 4 de borda), agrupados 4x4 em arquivos ----------
let indice=null,busca=null,pt,PU,quadroN=0,maxB=44;const pacotes=new Map,blocos=new Map;
const NIV=[3,4,5,6];
function indiceBlocos(j){indice=j}
// cada bloco é um pedaço de um arquivo mapa-N.bin; se o servidor não aceitar pedidos parciais, baixa o arquivo inteiro uma vez
async function pedaco([f,o,n]){const u=`mapa-${f}.bin`,i=pacotes.get(u);if(i)return(await i).slice(o,o+n);const r=await fetch(u,{headers:{Range:`bytes=${o}-${o+n-1}`}});if(r.status==206)return r.arrayBuffer();if(!r.ok)throw Error(u);const p=r.arrayBuffer();pacotes.set(u,p);return(await p).slice(o,o+n)}
async function bloco(a,n,x,y){const id=a+n+'/'+x+'-'+y;let b=blocos.get(id);if(b){b.q=quadroN;return b.ok}
 const e=indice[a][n]?.[x+'-'+y];if(!e){blocos.set(id,{q:1e15,vazio:true,ok:Promise.resolve()});return}
 b={q:quadroN,tex:null};blocos.set(id,b);b.ok=(async()=>{const im=await createImageBitmap(new Blob([await pedaco(e)],{type:'image/webp'}));const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);im.close();
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);b.tex=t;b.novo=1;
  const V=[...blocos].filter(([,o])=>o.tex);if(V.length>maxB){V.sort((a,b)=>a[1].q-b[1].q);for(const[k,o]of V.slice(0,V.length-maxB)){if(o.q>=quadroN-1)break;gl.deleteTexture(o.tex);blocos.delete(k)}}})().catch(()=>{blocos.delete(id)});return b.ok}
// blocos visíveis: amostra a tela numa malha e converte em blocos
function visiveis(v,n){const N=1<<n,S=new Map,{W,H,cx,cy,R,X,Y,Z}=v,px=[];const G=n>4?26:20;for(let i=0;i<=G;i++)for(let j=0;j<=G;j++){const a=(W*i/G-cx)/R,b=(cy-H*j/G)/R,q=a*a+b*b;if(q>=.9995)continue;px.push([a,b,Math.sqrt(1-q),i,j])}
 for(const[a,b,c,i,j]of px){const x=a*X[0]+b*Y[0]+c*Z[0],y=a*X[1]+b*Y[1]+c*Z[1],z=b*Y[2]+c*Z[2];const tx=Math.floor((Math.atan2(y,x)/(2*Math.PI)+.5)*N),my=.5-Math.atanh(clamp(z,-.99627,.99627))/(2*Math.PI),ty=Math.floor(clamp(my,0,.999999)*N);const k=Math.min(N-1,Math.max(0,tx))+'-'+ty,e=S.get(k);if(e){e[0]=Math.min(e[0],i);e[1]=Math.max(e[1],i);e[2]=Math.min(e[2],j);e[3]=Math.max(e[3],j)}else S.set(k,[i,i,j,j])}
 return[...S].map(([k,e])=>[...k.split('-').map(Number),[Math.floor(W*(e[0]-1.2)/G),Math.floor(H-H*(e[3]+1.2)/G),Math.ceil(W*(e[1]-e[0]+2.4)/G)+1,Math.ceil(H*(e[3]-e[2]+2.4)/G)+1]])}
function nivel(v,a){const max=a=='n'?4:6;for(const n of NIV)if(n>=max||(1024<<n)/(2*Math.PI)>=v.R*.8)return n;return max}
function precisa(v,a){const n=nivel(v,a),L=[];for(const k of NIV)if(k<=n&&(k==3||k>=n-1))L.push([k,visiveis(v,k)]);return L}
function pintaBlocos(v,a){if(!indice)return;quadroN++;const L=precisa(v,a),alvo=L.at(-1);let falta=false;for(const[x,y]of alvo[1]){bloco(a,alvo[0],x,y);if(!blocos.get(a+alvo[0]+'/'+x+'-'+y)?.tex)falta=true}
 gl.useProgram(pt);gl.enable(gl.SCISSOR_TEST);gl.uniform2f(PU.C,v.cx,v.H-v.cy);gl.uniform1f(PU.R,v.R);gl.uniform1f(PU.E,a=='n'?1:0);gl.uniformMatrix3fv(PU.M,false,[...v.X,...v.Y,...v.Z]);
 for(const[n,T]of L){if(n!=alvo[0]&&!falta)continue;for(const[x,y,q]of T){if(n!=alvo[0])bloco(a,n,x,y);const b=blocos.get(a+n+'/'+x+'-'+y);if(!b?.tex)continue;b.q=quadroN;gl.bindTexture(gl.TEXTURE_2D,b.tex);gl.uniform3f(PU.T,x,y,1<<n);gl.scissor(...q);gl.drawArrays(gl.TRIANGLES,0,3)}}
 gl.disable(gl.SCISSOR_TEST);gl.useProgram(prog)}
async function prepara(W,H,t,ro,op){const v=visao(W,H,t,ro),a=ESTILO[op.estilo]?.dia;if(!a||!indice||!v)return;quadroN++;const f=()=>precisa(v,a).flatMap(([n,T])=>T.map(([x,y])=>bloco(a,n,x,y)));await Promise.all(f())}

// ---------- roteiro ----------
function roteiro(S,ritmo){const k={calmo:1.4,normal:1,rapido:.68}[ritmo]||1,P=S.map(s=>vec(s.lat,s.lon)),L=[],seg=[];let t=0;const add=(tipo,d,x={})=>{seg.push({tipo,a:t,b:t+=d*k,...x})};
 for(let i=1;i<S.length;i++){const d=ang(P[i-1],P[i]),m=S[i].m||'aviao',v=via(S[i-1],S[i],m);if(v&&!v.V)v.V=v.P.map(p=>vec(p[1],p[0]));L.push({i,d,km:v?v.km:d*KM,m,v})}
 const Rs=P.map((_,i)=>{const d=Math.min(L[i-1]?.d??9,L[i]?.d??9);return clamp(.55/Math.max(d,.001),4.2,13)});
 const TP=P.concat(...L.filter(l=>l.v).map(l=>l.v.V.filter((_,i)=>i%Math.ceil(l.v.V.length/24)==0)));let par=[P[0],P[0]],md=0;for(const a of TP)for(const b of TP){const d=ang(a,b);if(d>md){md=d;par=[a,b]}}const c=slerp(par[0],par[1],.5),mx=Math.max(.02,...TP.map(p=>ang(c,p)));const Rf=mx>1.35?.42:clamp(.36/Math.sin(mx),.42,9);
 add('abre',2.6);add('para',1.1,{i:0});L.forEach(l=>{add('vai',l.v?clamp(Math.max(2+l.d*2.4,1.8+.66*l.v.cidades.length),2.4,8):clamp(1.9+l.d*2.4,2.1,5.2),{l});add('para',l.i==S.length-1?1.3:1.15,{i:l.i})});if(S.length>1)add('fim',4.4);
 return{S,P,L,Rs,seg,dur:t,c,Rf,km:L.reduce((a,l)=>a+l.km,0)}}
function naVia(v,p){p=clamp(p);const S=v.S;let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=p?a=m:b=m}const t=(p-S[a])/((S[b]-S[a])||1);return norm(v.V[a].map((x,i)=>x+(v.V[b][i]-x)*t))}
const suave=(v,p,w)=>norm([-1,-.6,-.2,.2,.6,1].map(k=>naVia(v,p+k*w)).reduce((a,q)=>a.map((x,i)=>x+q[i]),[0,0,0]));
function ponto(ro,l,p){if(l.v)return naVia(l.v,p);const a=ro.P[l.i-1],b=ro.P[l.i],v=slerp(a,b,p);if(l.m=='aviao'){const h=1+Math.min(.16,l.d*.2)*Math.sin(Math.PI*p);return v.map(x=>x*h)}
 const n=norm(cross(a,b)),o=l.d*(.018*Math.sin(p*Math.PI*2)+.012*Math.sin(p*Math.PI*5));return norm(v.map((x,i)=>x+n[i]*o))}
function camera(ro,s,x){const{P,Rs}=ro;if(s.tipo=='abre'){const e=ease(clamp(x*1.05)),a=ro.S[0],v=vec(a.lat*mix(.25,1,e),a.lon-mix(75,0,e));return{v,R:Math.exp(mix(Math.log(.42),Math.log(Rs[0]),ease(clamp((x-.12)/.88))))}}
 if(s.tipo=='para')return{v:P[s.i],R:Rs[s.i]*(1+.05*x*(1-x)*4)};
 if(s.tipo=='vai'){const l=s.l,p=ease2(x),A=Math.log(Rs[l.i-1]),B=Math.log(Rs[l.i]),mid=Math.log(Math.max(.46,.95/(2*Math.sin(l.d/2)+1e-6))),b=mix(A,B,p),q=Math.sin(Math.PI*clamp(x))**1.3;return{v:l.v?suave(l.v,p,.07*Math.min(1,8*p,8*(1-p))):slerp(P[l.i-1],P[l.i],p),R:Math.exp(b-Math.max(0,b-mid)*q)}}
 const e=ease(clamp(x/.42)),n=P.length-1;return{v:slerp(P[n],ro.c,e),R:Math.exp(mix(Math.log(Rs[n]),Math.log(ro.Rf),e))*(1-.03*x)}}
const ease2=x=>{x=clamp(x);return x<.5?2*x*x:1-((-2*x+2)**2)/2};

// ---------- veículos, vistos de cima, apontando para +x ----------
function veiculo(g,m,s,cor){g.save();g.scale(s,s);g.lineJoin='round';g.fillStyle='#fff';g.strokeStyle=cor;g.lineWidth=5;g.beginPath();const F=()=>{g.stroke();g.fill()};
 if(m=='aviao'){g.moveTo(50,0);g.bezierCurveTo(48,-7,36,-8,28,-8);g.lineTo(12,-8);g.lineTo(-14,-46);g.lineTo(-25,-46);g.lineTo(-10,-8);g.lineTo(-32,-7);g.lineTo(-43,-20);g.lineTo(-51,-20);g.lineTo(-44,0);g.lineTo(-51,20);g.lineTo(-43,20);g.lineTo(-32,7);g.lineTo(-10,8);g.lineTo(-25,46);g.lineTo(-14,46);g.lineTo(12,8);g.lineTo(28,8);g.bezierCurveTo(36,8,48,7,50,0);g.closePath();F()}
 else if(m=='barco'){g.moveTo(50,0);g.quadraticCurveTo(26,-22,-10,-20);g.lineTo(-42,-16);g.lineTo(-42,16);g.lineTo(-10,20);g.quadraticCurveTo(26,22,50,0);g.closePath();F();g.fillStyle=cor;g.fillRect(-30,-9,34,18)}
 else if(m=='moto'){g.roundRect(-34,-5,68,10,5);F();g.beginPath();g.roundRect(14,-20,7,40,3);F();g.beginPath();g.arc(-6,0,13,0,7);F();g.fillStyle=cor;g.fillRect(0,-8,5,16)}
 else{const W=m=='carro'?40:m=='onibus'?46:52,h=m=='carro'?20:m=='onibus'?16:13;g.roundRect(-W,-h,W*2,h*2,m=='trem'?12:9);F();g.fillStyle=cor;if(m=='carro'){g.beginPath();g.roundRect(8,-15,11,30,4);g.roundRect(-27,-14,8,28,3);g.fill()}else if(m=='onibus'){g.fillRect(34,-12,6,24);for(const x of[-32,-8,14])g.fillRect(x,-5,10,10)}else{g.fillRect(34,-8,7,16);g.fillRect(-18,-13,4,26);g.fillRect(14,-13,4,26)}}
 g.restore()}

// folhas 3D: 64 ângulos de tela em grade 8x8 de 320 px; o ângulo restante é girado no canvas
const folhas={},LADO={aviao:300,carro:180,onibus:215,trem:290,moto:165,barco:280},som=document.createElement('canvas');som.width=som.height=72;const sg=som.getContext('2d');
function sprite(g,m,x,y,an,esc,u,chao){const f=folhas[m],P=f.width/8,N=64,a=(an/(2*Math.PI)*N%N+N)%N,i=Math.round(a)%N,res=(a-Math.round(a))/N*2*Math.PI,sx=i%8*P,sy=(i>>3)*P,L=LADO[m]*u*esc;
 sg.globalCompositeOperation='source-over';sg.clearRect(0,0,72,72);sg.drawImage(f,sx,sy,P,P,4,4,64,64);sg.globalCompositeOperation='source-in';sg.fillStyle='#000';sg.fillRect(0,0,72,72);
 const poe=(im,q,X,Y,l,al)=>{g.save();g.globalAlpha=al;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.translate(X,Y);g.rotate(res);g.drawImage(im,...q,-l/2,-l/2,l,l);g.restore()};
 const s=[0,0,72,72];if(chao)poe(som,s,chao.x+10*u,chao.y+16*u,L*.9,.34);else{poe(som,s,x+9*u*esc,y+13*u*esc,L*72/64,.42)}
 if(m=='barco'){g.save();g.translate(x,y);g.rotate(an);const k=g.createLinearGradient(L*.1,0,-L*1.05,0);k.addColorStop(0,'rgba(255,255,255,.75)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.beginPath();g.moveTo(L*.36,0);g.quadraticCurveTo(-L*.1,-L*.13,-L*1.05,-L*.27);g.quadraticCurveTo(-L*.5,0,-L*1.05,L*.27);g.quadraticCurveTo(-L*.1,L*.13,L*.36,0);g.fill();g.restore()}
 poe(f,[sx,sy,P,P],x,y,L,1)}

let LOC='pt-BR',T=k=>k,DN=null;const nomeP=()=>{try{DN=new Intl.DisplayNames([LOC],{type:'region'})}catch{}};nomeP();
const paisDe=c=>{try{return c?DN.of(c):''}catch{return c}};
function idioma(l,t){LOC=l;T=t;nomeP()}
function nomesEstados(L){for(const e of nomesEst){e.n=e.r.n;e.N=e.n.toLocaleUpperCase(LOC);e.mw=undefined}}
const num=n=>Math.round(n).toLocaleString(LOC);

function visao(W,H,t,ro){const m=Math.min(W,H),emPe=H>W*1.2;
 let s=ro?.seg.find(s=>t<s.b)||ro?.seg.at(-1);const x=s?clamp((t-s.a)/(s.b-s.a)):0,cam=s?camera(ro,s,x):{v:vec(-12,-55+t*6),R:.42};
 const R=cam.R*m*(s?.tipo=='abre'||s?.tipo=='fim'||!s?1:1),lat0=Math.asin(clamp(cam.v[2],-1,1)),lon=Math.atan2(cam.v[1],cam.v[0]),pit=(s?.tipo=='fim'?1-ease(clamp(x/.42)):1)*.48*sm(-.3,1.3,Math.log(cam.R));
 const lat=Math.max(lat0-pit,Math.min(lat0,-1.4)),sf=Math.sin(lat),cf=Math.cos(lat),sl=Math.sin(lon),cl=Math.cos(lon);
 const X=[-sl,cl,0],Y=[-sf*cl,-sf*sl,cf],Z=[cf*cl,cf*sl,sf],cx=W/2-R*dot(X,cam.v),ancY=s?.tipo=='fim'?mix(.48,emPe?.41:.42,ease(clamp(x/.42))):.48,cy=H*ancY+R*dot(Y,cam.v);
 return{W,H,s,x,cam,R,lat,lon,X,Y,Z,cx,cy,ancY}}
function desenha(g,W,H,t,ro,op){const E=ESTILO[op.estilo]&&(ESTILO[op.estilo].img<0||tex[ESTILO[op.estilo].img])?ESTILO[op.estilo]:ESTILO.ilustrado,m=Math.min(W,H),u=m/1080,emPe=H>W*1.2;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
 const V=visao(W,H,t,ro),{s,x,cam,R,lat,lon,X,Y,Z,cx,cy,ancY}=V;
 const pj=p=>{const a=dot(X,p),b=dot(Y,p),c=dot(Z,p);return{x:cx+R*a,y:cy-R*b,v:c>0||a*a+b*b>1}};
 // foto
 if(E.img>=0){if(glc.width!=W||glc.height!=H){glc.width=W;glc.height=H}gl.viewport(0,0,W,H);gl.bindTexture(gl.TEXTURE_2D,tex[E.img]);gl.uniform2f(U.C,cx,H-cy);gl.uniform1f(U.R,R);gl.uniform1f(U.N,E.img);gl.uniform1f(U.E,u);gl.uniformMatrix3fv(U.M,false,[...X,...Y,...Z]);gl.drawArrays(gl.TRIANGLES,0,3);if(E.dia)pintaBlocos(V,E.dia);g.drawImage(glc,0,0)}
 else{g.fillStyle=E.fundo;g.fillRect(0,0,W,H);g.fillStyle='#ffffff40';g.beginPath();g.arc(cx,cy,R*1.03,0,7);g.fill();g.fillStyle=E.terra;g.beginPath();g.arc(cx,cy,R,0,7);g.fill()}
 // contornos
 const mA=E.img<0?1:indice?0:E.marA*sm(.3,1.5,Math.log(cam.R)),tol=1.1*Math.max(u,.6),fora=60;
 const traca=(q,fecha)=>{const p=q.p;let lx=1e9,ly=1e9,pen=false,hA=null;for(let i=0;i<q.n;i++){const j=i*3,a=X[0]*p[j]+X[1]*p[j+1],b=Y[0]*p[j]+Y[1]*p[j+1]+Y[2]*p[j+2],c=Z[0]*p[j]+Z[1]*p[j+1]+Z[2]*p[j+2];let A=a,B=b;
   if(c<0){if(!fecha){pen=false;continue}const l=Math.hypot(a,b)||1e-6;A=3*a/l;B=3*b/l;if(hA&&hA[0]*A+hA[1]*B<0){const s=hA[0]*B-hA[1]*A<0?-1:1;g.lineTo(cx-R*hA[1]*s,cy-R*hA[0]*s)}hA=[A,B]}else hA=null;
   const sx=cx+R*A,sy=cy-R*B,dx=Math.abs(sx-lx),dy=Math.abs(sy-ly);if(pen&&i<q.n-1){const T=(sx<-fora&&lx<-fora||sx>W+fora&&lx>W+fora||sy<-fora&&ly<-fora||sy>H+fora&&ly>H+fora)?40:tol;if(dx<T&&dy<T)continue}
   pen?g.lineTo(sx,sy):g.moveTo(sx,sy);pen=true;lx=sx;ly=sy}if(fecha)g.closePath()};
 const visto=q=>{const c=dot(Z,q.c);if(c<-q.r)return false;const a=cx+R*dot(X,q.c),b=cy-R*dot(Y,q.c),r=q.r*R;return r>1.2&&a+r>0&&a-r<W&&b+r>0&&b-r<H};
 if(mA>.01&&mapa.length){g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.clip();g.beginPath();for(const q of mapa)if(q.t=='l'&&visto(q))traca(q,true);g.lineWidth=(E.img<0?2:1.5)*u;g.strokeStyle=`rgba(${E.costa},${(E.img<0?.55:.5)*mA})`;g.stroke();g.moveTo(cx+R,cy);g.arc(cx,cy,R,0,2*Math.PI);g.closePath();
  // um continente que contém o ponto oposto do globo inverte o preenchimento: um segundo círculo desfaz isso
  let ao=lon/RAD+180;if(ao>180)ao-=360;for(const q of mapa)if(q.t=='l'&&visto(q)&&contem(q,ao,-lat/RAD)){g.moveTo(cx+R,cy);g.arc(cx,cy,R,0,2*Math.PI);g.closePath()}
  g.fillStyle=`rgba(${E.mar},${mA})`;g.fill('evenodd');g.restore()}
 g.beginPath();for(const q of mapa)if(q.t=='b'&&visto(q))traca(q,false);g.lineWidth=1.6*u;g.strokeStyle=`rgba(${E.costa},${E.img<0?.5:.42})`;g.stroke();
 const dA=op.divisas===false?0:sm(.45,1.3,Math.log(cam.R));
 if(dA>.01){g.beginPath();for(const q of mapa)if(q.t=='e'&&visto(q))traca(q,false);g.lineJoin='round';if(E.img>=0){g.lineWidth=4.5*u;g.strokeStyle=`rgba(0,0,0,${.28*dA})`;g.stroke()}g.setLineDash([12*u,7*u]);g.lineWidth=2.2*u;g.strokeStyle=`rgba(${E.costa},${(E.img<0?.75:.72)*dA})`;g.stroke();g.setLineDash([])}
 // véus para leitura
 const veu=(y0,y1,a)=>{const k=g.createLinearGradient(0,y0,0,y1);k.addColorStop(0,`rgba(${E.veu},0)`);k.addColorStop(1,`rgba(${E.veu},${a})`);g.fillStyle=k;g.fillRect(0,Math.min(y0,y1),W,Math.abs(y1-y0))};veu(H*.55,H,.88);veu(H*.27,0,.75);
 const txt=(s,x,y,tam,peso,al='left',cor=E.ink,max=W-140*u)=>{g.font=`${peso} ${tam*u}px Overpass, sans-serif`;let w=g.measureText(s).width;if(w>max){tam*=max/w;g.font=`${peso} ${tam*u}px Overpass, sans-serif`}g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=cor;g.fillText(s,x,y);return tam*u};
 const topo=emPe?H*.145:88*u,base=emPe?H*.755:H*.85;
 if(!s){txt(T('Adicione o primeiro destino'),W/2,base,54,800,'center');return}
 const{S,P,L}=ro,fim=s.tipo=='fim',cur=s.tipo=='vai'?s.l.i-1:s.tipo=='para'?s.i:s.tipo=='fim'?S.length-1:-1;
 const nA=sm(.75,1.15,cam.R);if(op.divisas!==false&&nomesEst.length&&nA>.02){const vi=new Set;for(const l of L)if(l.v)for(const e of l.v.estados)vi.add(e.n+e.c);const F=33,ja=[];g.textAlign='center';g.lineJoin='round';g.fillStyle=E.ink;
  for(const e of nomesEst){const v=e.v,z=Z[0]*v[0]+Z[1]*v[1]+Z[2]*v[2];if(z<.25)continue;let qx=cx+R*(X[0]*v[0]+X[1]*v[1]);let qy=cy-R*(Y[0]*v[0]+Y[1]*v[1]+Y[2]*v[2]);const yb=base-(fim?160:125)*u,yt=topo+130*u,fo=.32*R*e.h;if(qy>yb&&qy-yb<fo)qy=yb;if(qy<yt&&yt-qy<fo)qy=yt;if(qx<0||qx>W||qy<topo+130*u||qy>base-(fim?160:125)*u)continue;
   const lw=R*e.w/u,lh=R*e.h*(.35+.65*z)/u;if(lh<34||lw<34)continue;const na=vi.has(e.n+e.c);let nm=e.N,mw=e.mw??=(g.font='600 33px Overpass, sans-serif',g.measureText(e.N).width+4*e.N.length),al=na?1:sm(.72,.95,lw/mw);if(al<.05){if(!e.u)continue;nm=e.u;mw=48;al=sm(.9,1.2,lw/mw)}if(al<.05)continue;
   const w=mw*u/2;if(qx<w*.35||qx>W-w*.35)continue;qx=clamp(qx,w+14*u,W-w-14*u);const c={x:qx-w,y:qy-F*u,w:2*w,h:F*1.3*u};if(ja.some(o=>c.x<o.x+o.w&&c.x+c.w>o.x&&c.y<o.y+o.h&&c.y+c.h>o.y))continue;ja.push(c);
   g.font=`600 ${F*u}px Overpass, sans-serif`;try{g.letterSpacing=4*u+'px'}catch{}g.globalAlpha=al*.9*nA;if(E.img>=0){g.lineWidth=5*u;g.strokeStyle='rgba(0,0,0,.45)';g.strokeText(nm,qx,qy)}g.fillText(nm,qx,qy)}
  g.globalAlpha=1;try{g.letterSpacing='0px'}catch{}}
 // rota
 const pv=s.tipo=='vai'?ease2(x):1;
 for(const l of L){const at=l.i-1;if(at>cur||(l.i>cur&&s.tipo!='vai'))continue;const f=l.i<=cur?1:pv,n=Math.max(2,Math.ceil((l.v?320:90)*f)),pts=[];for(let i=0;i<=n;i++)pts.push(ponto(ro,l,f*i/n));
  const linha=(arr,cor,lw,dash=[])=>{g.beginPath();let pen=false;for(const p of arr){const q=pj(p);if(!q.v){pen=false;continue}pen?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);pen=true}g.setLineDash(dash);g.strokeStyle=cor;g.lineWidth=lw*u;g.lineCap='round';g.lineJoin='round';g.stroke();g.setLineDash([])};
  if(l.m=='aviao'){linha(pts.map(norm),'rgba(0,0,0,.28)',6);linha(pts,E.casca,13);linha(pts,E.rota,8)}else{linha(pts,E.casca,14);linha(pts,E.rota,8,l.m=='barco'?[2*u,18*u]:[26*u,16*u])}}
 // paradas
 const feitos=new Set(),caixas=[];S.forEach((p,i)=>{if(i>cur&&!(s.tipo=='abre'&&i==0&&x>.7))return;const k=p.lat+','+p.lon;if(feitos.has(k))return;feitos.add(k);const q=pj(P[i]);if(!q.v)return;
  if(s.tipo=='para'&&S[s.i].lat==p.lat&&S[s.i].lon==p.lon){for(const o of[0,.5]){const z=(x+o)%1;g.globalAlpha=(1-z)*.7;g.strokeStyle=E.rota;g.lineWidth=5*u;g.beginPath();g.arc(q.x,q.y,(18+z*80)*u,0,7);g.stroke()}g.globalAlpha=1}
  g.beginPath();g.arc(q.x,q.y,17*u,0,7);g.fillStyle='#fff';g.fill();g.beginPath();g.arc(q.x,q.y,10*u,0,7);g.fillStyle=E.rota;g.fill();
  const ativo=s.tipo=='para'&&S[s.i].lat==p.lat&&S[s.i].lon==p.lon;if(ativo||s.tipo=='abre'||!fim&&q.y>base-50*u)return;g.font=`800 ${34*u}px Overpass, sans-serif`;const w=g.measureText(p.n).width+30*u,h=52*u;let ok;for(const[a,b]of[[26*u,-h/2],[-26*u-w,-h/2],[-w/2,-h-26*u],[-w/2,26*u]]){const c={x:q.x+a,y:q.y+b,w,h};if(c.x<16*u||c.x+w>W-16*u||caixas.some(o=>c.x<o.x+o.w&&c.x+w>o.x&&c.y<o.y+o.h&&c.y+h>o.y))continue;ok=c;break}
  if(ok){caixas.push(ok);g.globalAlpha=fim?sm(.25,.42,x):1;g.fillStyle='rgba(255,255,255,.94)';g.beginPath();g.roundRect(ok.x,ok.y,w,h,12*u);g.fill();txt(p.n,ok.x+15*u,ok.y+38*u,34,800,'left','#13242e');g.globalAlpha=1}});
 // cidades no caminho: surgem pouco antes de o veículo chegar
 if(op.caminho!==false){const l=s.tipo=='vai'?s.l:s.tipo=='para'?L[s.i-1]:null;if(l?.v)for(const c of l.v.cidades){const al=s.tipo=='vai'?sm(c.s-.13,c.s-.07,pv):1-sm(.55,.95,x);if(al<.01)continue;const q=pj(vec(c.lat,c.lon));if(!q.v||q.y<topo+110*u||q.y>base-120*u)continue;g.globalAlpha=al;g.beginPath();g.arc(q.x,q.y,9*u,0,7);g.fillStyle='#13242e';g.fill();g.beginPath();g.arc(q.x,q.y,6*u,0,7);g.fillStyle='#fff';g.fill();
  g.font=`600 ${32*u}px Overpass, sans-serif`;const w=g.measureText(c.n).width+24*u,h=46*u;let k;for(const a of c.lado==-1?[-1,1]:[1,-1]){const b={x:a>0?q.x+18*u:q.x-18*u-w,y:q.y-h/2,w,h};if(b.x<12*u||b.x+w>W-12*u||caixas.some(o=>b.x<o.x+o.w&&b.x+w>o.x&&b.y<o.y+o.h&&b.y+h>o.y))continue;k=b;c.lado=a;break}
  if(k){caixas.push(k);g.fillStyle='rgba(19,36,46,.82)';g.beginPath();g.roundRect(k.x,k.y,w,h,10*u);g.fill();txt(c.n,k.x+12*u,k.y+33*u,32,600,'left','#fff')}g.globalAlpha=1}}
 // veículo
 if(s.tipo=='vai'){const l=s.l,a=pj(ponto(ro,l,pv)),e=l.v?.014:.004,b=pj(ponto(ro,l,Math.min(1,pv+e))),c=pj(ponto(ro,l,Math.max(0,pv-e))),an=Math.atan2(b.y-c.y,b.x-c.x),z=u*1.35*Math.min(1,.25+sm(0,.1,x)*.75)*Math.min(1,.25+sm(1,.92,x)*.75);
  if(folhas[l.m]){const k=Math.min(1,.45+R*l.d/(900*u))*Math.min(1,.25+sm(0,.1,x)*.75)*Math.min(1,.25+sm(1,.92,x)*.75);sprite(g,l.m,a.x,a.y,an,k,u,l.m=='aviao'?pj(norm(ponto(ro,l,pv))):null)}else{
  if(l.m=='aviao'){const d=pj(norm(ponto(ro,l,pv)));g.save();g.globalAlpha=.28;g.translate(d.x+8*u,d.y+14*u);g.rotate(an);g.scale(z*.9,z*.9);g.beginPath();g.ellipse(0,0,46,9,0,0,7);g.ellipse(-6,0,10,40,0,0,7);g.fillStyle='#000';g.fill();g.restore()}
  g.save();g.translate(a.x,a.y);g.rotate(an);veiculo(g,l.m,z,E.rota);g.restore()}}
 // textos
 const km=L.reduce((a,l)=>a+(l.i<=cur?l.km:s.tipo=='vai'&&l.i==cur+1?l.km*pv:0),0),mg=70*u;
 if(op.km&&!fim&&s.tipo!='abre'){txt(num(km)+' km',mg,topo+50*u,72,800);txt(T('percorridos'),mg,topo+94*u,34,600)}
 if(op.assina&&!fim)txt(op.assina,W-mg,topo+36*u,34,600,'right',E.ink,W*.42);
 if(s.tipo=='abre'){const a=1-sm(.62,.8,x),d=S.length>1?S.reduce((b,p)=>dist(S[0],p)>dist(S[0],b)?p:b,S[0]):S[0];g.globalAlpha=a;const tt=op.titulo||(S.length>1&&d!==S[0]?`${S[0].n} → ${d.n}`:S[0].n);const b=emPe?H*.8:H*.88;txt(tt,W/2,b,96,800,'center');if(op.pais&&!op.titulo&&d.cc&&d.cc!=S[0].cc)txt(paisDe(d.cc),W/2,b+58*u,42,600,'center');g.globalAlpha=1}
 const nome=(p,a,dy)=>{g.globalAlpha=a;txt(p.n,W/2,base+dy,112,800,'center');if(op.pais&&p.cc)txt([p.uf,paisDe(p.cc)].filter(Boolean).join(', '),W/2,base+dy+66*u,46,600,'center');g.globalAlpha=1};
 if(s.tipo=='para'){const e=sm(0,.28,x);nome(S[s.i],e,(1-e)*50*u)}
 else if(s.tipo=='vai'&&x<.16)nome(S[s.l.i-1],1-sm(0,.16,x),-30*u*x/.16);
 else if(s.tipo=='vai'){const a=sm(.16,.3,x)*(1-sm(.88,1,x));g.globalAlpha=a;txt(`${S[s.l.i-1].n} → ${S[s.l.i].n}`,W/2,base+30*u,56,800,'center');
  const ev=op.divisas!==false&&s.l.v?.estados;if(ev?.length){let k=0;while(k<ev.length-1&&ev[k+1].s<=pv)k++;const e=ev[k],n=k?sm(0,.045,pv-e.s):1;g.globalAlpha=a*n;txt([e.n,e.c&&e.n!=paisDe(e.c)?paisDe(e.c):''].filter(Boolean).join(', '),W/2,base+(92+(1-n)*26)*u,44,600,'center')}g.globalAlpha=1}
 if(fim&&op.resumo){const e=sm(.3,.5,x),pa=new Set(S.map(p=>p.cc).filter(Boolean)).size,ci=feitos.size,b=base+(1-e)*60*u-(emPe?20*u:30*u);g.globalAlpha=e;txt(num(ro.km*sm(.3,.62,x))+' km',W/2,b,132,800,'center');
  txt([`${ci} ${T(ci==1?'cidade':'cidades')}`,pa?`${pa} ${T(pa==1?'país':'países')}`:'',`${L.length} ${T(L.length==1?'trecho':'trechos')}`].filter(Boolean).join('  ·  '),W/2,b+70*u,46,600,'center');if(op.titulo)txt(op.titulo,W/2,topo+60*u,64,800,'center');g.globalAlpha=1}
 if(fim&&op.assina){g.globalAlpha=sm(.3,.5,x);txt(op.assina,W/2,(op.resumo?base+(emPe?112:92)*u:base),36,600,'center');g.globalAlpha=1}}
return{idioma,nomesEstados,kmTrecho:(a,b,m)=>via(a,b,m)?.km??dist(a,b),naEstrada:(a,b,m)=>!!via(a,b,m),divisas:j=>{nomesEst=j.filter(r=>r.n&&r.bb&&r.bb[2]-r.bb[0]<120).map(r=>({r,n:r.n,c:r.c,u:r.u,N:r.n.toLocaleUpperCase('pt-BR'),v:vec(r.p[1],r.p[0]),w:(r.u=='ES'?3:r.bb[2]-r.bb[0])*RAD*Math.cos(r.p[1]*RAD),h:(r.bb[3]-r.bb[1])*RAD})).sort((a,b)=>b.w*b.h-a.w*a.h);carregaMapa(j.filter(r=>r.b).map(r=>({t:'e',d:r.d.map(v=>v/2)})))},indiceBlocos,prepara,limiteBlocos:n=>maxB=n,folha:(m,b)=>folhas[m]=b,folhaDe:m=>folhas[m],carregaMapa,iniciaGL,textura,roteiro,desenha,dist,paisDe,num,temTextura:i=>!!tex[i],ESTILO}})();
