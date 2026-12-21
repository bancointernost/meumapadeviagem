{
const T=Idiomas.T,$=i=>document.getElementById(i),CH='meu-mapa-v1',MODOS={aviao:'Avião',carro:'Carro',onibus:'Ônibus',trem:'Trem',moto:'Moto',barco:'Barco'};
const CORES={Vermelho:'#a80c1a',Branco:'#f0f1f3',Preto:'#111214',Prata:'#b3b8bd',Azul:'#1140ad',Verde:'#145a36',Amarelo:'#f2b21a',Rosa:'#c4125f'},PADRAO={aviao:'#c4125f',carro:'#a80c1a',onibus:'#1140ad',trem:'#b3b8bd',moto:'#a80c1a',barco:'#f0f1f3'};
const corDe=m=>/^#[0-9a-f]{6}$/i.test(st.cores?.[m])?st.cores[m]:PADRAO[m],usados=()=>[...new Set(st.stops.slice(1).map(p=>PADRAO[p.m]?p.m:'aviao'))];
const TAM={'9:16':[1080,1920],'4:5':[1080,1350],'1:1':[1080,1080],'16:9':[1920,1080]};
const EX={stops:[],estilo:'satelite',fmt:'9:16',ritmo:'normal',km:true,pais:true,resumo:true,caminho:true,divisas:true,titulo:'',assina:'',cores:{},ex:false};
const LUGAR=document.getElementById('busca').placeholder;
let st,ro=null,t=0,toca=true,gerando=false,antes=[],cid=[],arquivo=null,url=null,mapaOk=false;
const valido=s=>s&&Array.isArray(s.stops)&&s.stops.every(p=>p&&isFinite(p.lat)&&isFinite(p.lon)&&typeof p.n=='string');
const guarda=()=>{try{localStorage.setItem(CH,JSON.stringify(st))}catch{}};
// cada veículo tem duas folhas, com a pintura branca (1) e preta (0); a cor escolhida é a mistura das duas
const pedeV={},base={};
async function pinta3D(m,cor){const c=[1,3,5].map(i=>parseInt(cor.slice(i,i+2),16)/255),B=await(base[m]??=Promise.all([1,0].map(k=>pega(`v-${m}-${k}.webp`).then(r=>r.blob()))).catch(e=>{delete base[m];throw e})),[w,k]=await Promise.all(B.map(b=>createImageBitmap(b)));
 const N=w.width,F=N/8,o=el('canvas',{width:N,height:N}),g=o.getContext('2d'),t=el('canvas',{width:N,height:F}),x=t.getContext('2d',{willReadFrequently:true});
 for(let y=0;y<N;y+=F){x.clearRect(0,0,N,F);x.drawImage(w,0,y,N,F,0,0,N,F);const a=x.getImageData(0,0,N,F),p=a.data;x.clearRect(0,0,N,F);x.drawImage(k,0,y,N,F,0,0,N,F);const q=x.getImageData(0,0,N,F).data;for(let i=0;i<p.length;i+=4)if(p[i+3])for(let j=0;j<3;j++)p[i+j]=q[i+j]+(p[i+j]-q[i+j])*c[j];g.putImageData(a,0,y)}
 w.close();k.close();if(corDe(m)==cor)Motor.folha(m,o)}
const veics=()=>Promise.all(usados().map(m=>{const c=corDe(m);if(pedeV[m]?.c!=c){const p=pinta3D(m,c).catch(()=>{if(pedeV[m]?.p==p)delete pedeV[m]});pedeV[m]={c,p}}return pedeV[m].p}));
const mudou=(volta=true)=>{veics();ro=st.stops.length?Motor.roteiro(st.stops,st.ritmo):null;if(volta)t=0;else if(ro)t=Math.min(t,ro.dur);guarda();$('baixar').disabled=!mapaOk||st.stops.length<2;$('r-busca').textContent=T(st.stops.length?'Adicionar destino':'Origem');$('busca').placeholder=T(st.stops.length?LUGAR:'De qual cidade você sai?');$('nota').textContent=st.stops.length<2?T(st.stops.length?'Agora adicione o primeiro destino.':'Comece pela origem da viagem.'):(st.ex?T('Rota de exemplo: troque pelos seus destinos.')+' ':'')+'Total: '+Motor.num(ro.km)+' km';if(arquivo)descarta()};
const memo=()=>{antes.push(JSON.stringify(st.stops));if(antes.length>30)antes.shift();$('desfaz').disabled=false;st.ex=false};
const ic={sobe:'M12 19V5M6 11l6-6 6 6',desce:'M12 5v14M6 13l6 6 6-6',tira:'M6 6l12 12M18 6L6 18'};
const el=(tag,p={},...f)=>{const e=Object.assign(document.createElement(tag),p);e.append(...f);return e};
function lista(){if($('g-cor').dataset.u!=usados().join()+st.stops.length){$('g-cor').dataset.u=usados().join()+st.stops.length;cores()}$('lista').replaceChildren(...st.stops.map((p,i)=>{const li=el('li');if(i){const s=el('select',{id:'modo'+i,ariaLabel:T('Transporte até {n}',{n:p.n})},...Object.entries(MODOS).map(([v,r])=>el('option',{value:v,textContent:T(r)})));s.value=p.m||'aviao';s.onchange=()=>{memo();st.stops[i].m=s.value;lista();mudou();$('modo'+i)?.focus()};li.append(el('div',{className:'trecho'},s,el('small',{textContent:Motor.num(Motor.kmTrecho(st.stops[i-1],p,p.m||'aviao'))+' km'+(Motor.naEstrada(st.stops[i-1],p,p.m)?' '+T('por estrada'):'')})))}
 const n=el('input',{type:'text',id:'nome'+i,value:p.n,maxLength:40,ariaLabel:i?T('Nome do destino {n}',{n:i}):T('Origem')});n.onfocus=()=>n.dataset.a=JSON.stringify(st.stops);n.oninput=()=>{st.stops[i].n=n.value||T('Destino');mudou(false)};n.onchange=()=>{antes.push(n.dataset.a);$('desfaz').disabled=false;st.ex=false;lista();mudou(false)};
 const bt=(k,r,dis,f)=>{const b=el('button',{type:'button',ariaLabel:`${r} ${p.n}`,title:r,disabled:dis});b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[k]}"/></svg>`;b.onclick=()=>{memo();f();lista();mudou()};return b};
 const troca=(a,b)=>{const S=st.stops;[S[a],S[b]]=[S[b],S[a]];[S[a].m,S[b].m]=[S[b].m||'aviao',S[a].m||'aviao']};
 li.append(el('div',{className:'nome'},n,el('small',{textContent:(i?'':T('Origem')+' · ')+([p.uf,Motor.paisDe(p.cc)].filter(Boolean).join(', ')||`${p.lat}, ${p.lon}`)})),el('div',{className:'acoes'},bt('sobe',T('Subir'),!i,()=>troca(i,i-1)),bt('desce',T('Descer'),i==st.stops.length-1,()=>troca(i,i+1)),bt('tira',T('Remover'),false,()=>st.stops.splice(i,1))));return li}))}
// busca
const lim=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[-'’.]/g,' ').trim();
let ops=[],sel=0;
function procura(q){const c=q.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);if(c&&Math.abs(c[1])<=90&&Math.abs(c[2])<=180)return[{ponto:true,n:T('Meu ponto'),cc:'',uf:'',lat:+c[1],lon:+c[2]}];
 const[a,b='']=q.split(',').map(lim);if(a.length<2)return[];const A=[],B=[];for(const x of cid){const k=x.k,i=k.startsWith(a)?0:x.o&&x.o.startsWith(a)?0:x.q&&x.q.startsWith(a)?0:k.includes(' '+a)?1:-1;if(i<0)continue;if(b&&!lim(x.uf+' '+Motor.paisDe(x.cc)).split(' ').some(w=>w.startsWith(b)))continue;(i?B:A).push(x);if(A.length>400)break}
 return[...A.filter(x=>x.k==a||x.o==a||x.q==a).slice(0,4),...A.filter(x=>x.k!=a&&x.o!=a&&x.q!=a),...B].slice(0,8)}
let ia=true,pedindo=null;
const doIA=q=>({ia:true,q,n:T('Procurar “{q}” no mundo todo',{q})});
async function perguntaIA(q){pedindo?.abort();const ac=pedindo=new AbortController,u=$('ops');u.hidden=false;ops=[];u.replaceChildren(el('li',{textContent:T('Procurando “{q}”…',{q})}));
 try{const r=await fetch('https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q:q.slice(0,80),format:'jsonv2',limit:5,addressdetails:1,'accept-language':Idiomas.local()}),{signal:ac.signal});if(r.status==429)throw{code:'rate_limited'};if(!r.ok)throw Error('busca');
  const v={lugares:(await r.json()).map(x=>({nome:x.name||x.display_name.split(',')[0],tipo:'',regiao:x.address?.state||'',uf:(x.address?.['ISO3166-2-lvl4']||'').replace(/^BR-/,''),pais:x.address?.country_code||'',lat:x.lat,lon:x.lon}))};
  if(ac.signal.aborted)return;ops=(Array.isArray(v?.lugares)?v.lugares:[]).map(x=>({n:String(x.nome||q).slice(0,40),cc:/^[A-Za-z]{2}$/.test(x.pais)?x.pais.toUpperCase():'',uf:/^[A-Z]{2}$/.test(x.uf)?x.uf:'',lat:+x.lat,lon:+x.lon,info:[x.tipo,x.regiao].filter(Boolean).join(', ').slice(0,60)})).filter(o=>isFinite(o.lat)&&isFinite(o.lon)&&Math.abs(o.lat)<=90&&Math.abs(o.lon)<=180&&(o.lat||o.lon)).slice(0,5);
  sel=0;pinta(ops.length?null:T('Não encontrei esse lugar. Digite latitude, longitude.'))}
 catch(e){if(ac.signal.aborted||e?.code=='aborted')return;ops=[];if(e?.code=='not_granted')ia=null;pinta({rate_limited:T('Muitas buscas seguidas. Tente em um minuto.'),not_granted:T('A busca ampliada não foi autorizada. Digite latitude, longitude.')}[e?.code]||T('A busca ampliada falhou. Tente de novo.'))}}
function mostra(){pedindo?.abort();const q=$('busca').value;ops=procura(q);if(ia&&lim(q).length>2&&!(ops.length==1&&ops[0].ponto))ops.push(doIA(q.trim()));sel=0;pinta(!ops.length&&lim(q).length>1?(cid.length?T('Nada encontrado. Tente outro nome ou digite latitude, longitude.'):T('Carregando cidades…')):null)}
function pinta(msg){const u=$('ops');const vazio=!!msg;u.hidden=!ops.length&&!vazio;$('busca').setAttribute('aria-expanded',!u.hidden);u.replaceChildren(...(vazio?[el('li',{textContent:msg})]:ops.map((o,i)=>{const li=el('li',{id:'op'+i,role:'option'},el('b',{textContent:o.n}),' ',el('small',{textContent:o.ia?T('praias, parques, vilas, atrações'):[o.info||o.uf,Motor.paisDe(o.cc)].filter(Boolean).join(', ')||`${o.lat}, ${o.lon}`}));li.onpointerdown=e=>e.preventDefault();li.onclick=()=>poe(o);return li})));marca()}
function marca(){ops.forEach((_,i)=>$('op'+i)?.setAttribute('aria-selected',i==sel));ops.length?$('busca').setAttribute('aria-activedescendant','op'+sel):$('busca').removeAttribute('aria-activedescendant');$('op'+sel)?.scrollIntoView({block:'nearest'})}
function poe(o){if(o.ia)return perguntaIA(o.q);const u=st.stops.at(-1);if(u&&u.lat==o.lat&&u.lon==o.lon){$('nota').textContent=T('Esse já é o último destino da rota.');return}memo();st.stops.push({n:o.n,cc:o.cc,uf:o.uf,lat:o.lat,lon:o.lon,m:u&&Motor.dist(u,o)<350?'carro':'aviao'});$('busca').value='';mostra();lista();mudou()}
$('busca').oninput=mostra;$('busca').onblur=()=>setTimeout(()=>{$('ops').hidden=true},150);$('busca').onfocus=()=>$('busca').value&&mostra();
$('busca').onkeydown=e=>{if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();if(ops.length){sel=(sel+(e.key=='ArrowDown'?1:-1)+ops.length)%ops.length;marca()}}else if(e.key=='Enter'){e.preventDefault();ops[sel]&&poe(ops[sel])}else if(e.key=='Escape')$('ops').hidden=true};
$('desfaz').onclick=()=>{const a=antes.pop();if(a){st.stops=JSON.parse(a);paradas();lista();mudou()}$('desfaz').disabled=!antes.length};
$('limpa').onclick=()=>{if(st.stops.length){memo();st.stops=[];lista();mudou();$('busca').focus()}};
// idiomas: textos fixos da página, nomes de lugares e textos do vídeo
let divs=[],nomes=null;const fixos=[];{const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const k=n.data.trim();if(Idiomas.chaves.has(k))fixos.push([n,k,n.data.match(/^\s*/)[0],n.data.match(/\s*$/)[0]])}
 for(const e of document.querySelectorAll('main [aria-label],main [placeholder]'))for(const a of['aria-label','placeholder']){const k=e.getAttribute(a);if(k&&Idiomas.chaves.has(k))fixos.push([e,k,a])}}
const batiza=L=>{const m=nomes?.c,pt=Idiomas.atual()=='pt';for(const c of L){c.n=pt?c.pt:m?.[c.ch]||c.og;c.q=c.n==c.pt||c.n==c.og?'':lim(c.n)}};
// só traduz o nome que veio da lista; o que a pessoa escreveu fica como está
function paradas(){for(const p of st.stops){const c=cid.find(c=>c.lat==p.lat&&c.lon==p.lon);if(!c)continue;if(p.n==c.pt||p.n==c.og||p.n==p.auto)p.n=p.auto=c.n}}
function nomeia(){batiza(cid);divs.forEach((r,i)=>r.n=Idiomas.atual()=='pt'?r.pt:nomes?.e[i]||r.pt);Rotas.cidades(cid.slice(0,nCid||cid.length));Motor.nomesEstados(divs);if(cid.length)paradas()}
let nCid=0,pede=0;
async function idioma(c,inicio){const v=++pede;let n=null;if(c!='pt')n=await pega(`nomes-${c}.json`).then(r=>r.json()).catch(()=>null);if(v!=pede)return;Idiomas.usa(c);nomes=n;st.idioma=c;document.documentElement.lang=Idiomas.local();document.title=T('Meu mapa de viagem');$('idioma').value=c;
 for(const[e,k,a,b]of fixos)e.nodeType==3?e.data=a+T(k)+b:e.setAttribute(a,T(k));Motor.idioma(Idiomas.local(),T);nomeia();if(!inicio){lista();ajustes();poeToca(toca);mudou(false)}}
$('idioma').append(...Object.entries(Idiomas.lista).map(([v,n])=>el('option',{value:v,textContent:n,lang:v})));$('idioma').onchange=()=>idioma($('idioma').value);
// ajustes
function cores(){const U=usados();$('f-cor').hidden=st.stops.length<2;$('g-cor').replaceChildren(...U.map(m=>{const at=corDe(m),nome=Object.keys(CORES).find(k=>CORES[k]==at),rot=el('span',{textContent:nome?T(nome):T('Personalizada')}),muda=(c,r)=>{st.cores={...st.cores,[m]:c};rot.textContent=r;mudou(false)};let tm;
  const bola=(i,c,r)=>{const b=el('span',{className:'bola'});b.style.background=c;return el('label',{title:r},i,b)};
  const op=Object.entries(CORES).map(([r,c])=>{const i=el('input',{type:'radio',name:'cor-'+m,id:`cor-${m}-${r}`,checked:c==at,ariaLabel:`${T(MODOS[m])}: ${T(r)}`});i.onchange=()=>muda(c,T(r));return bola(i,c,T(r))});
  const pk=el('input',{type:'color',id:'cor-'+m+'-livre',value:at,ariaLabel:T('{m}: escolher outra cor',{m:T(MODOS[m])})}),lv=bola(pk,'conic-gradient(#e33,#ec3,#3b5,#3ce,#35e,#c3c,#e33)',T('Outra cor'));lv.classList.toggle('sel',!nome);pk.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{muda(pk.value,T('Personalizada'));op.forEach(l=>l.firstChild.checked=false);lv.classList.add('sel')},140)};op.forEach(l=>l.firstChild.addEventListener('change',()=>lv.classList.remove('sel')));
  return el('div',{className:'linha'},el('p',{},el('b',{textContent:T(MODOS[m])+': '}),rot),el('div',{className:'op cores'},...op,lv))}))}
function ajustes(){const g=(id,k,o)=>{$(id).replaceChildren(...Object.entries(o).map(([v,r])=>{const i=el('input',{type:'radio',name:k,id:k+'-'+v.replace(':','x'),checked:st[k]==v});i.onchange=()=>{st[k]=v;tamanho();mudou(k=='ritmo');if(k=='estilo')foto()};return el('label',{},i,T(r))}))};
 g('g-estilo','estilo',{satelite:'Satélite',noite:'Noite',ilustrado:'Ilustrado'});g('g-fmt','fmt',{'9:16':'9:16 Reels','4:5':'4:5 Feed','1:1':'1:1 Quadrado','16:9':'16:9 YouTube'});g('g-ritmo','ritmo',{calmo:'Calmo',normal:'Normal',rapido:'Rápido'});
 cores();
 $('g-mostra').replaceChildren(...Object.entries({km:'Contador de km',pais:'Nome do país',caminho:'Cidades no caminho',divisas:'Divisas e estados',resumo:'Resumo no final'}).map(([k,r])=>{const i=el('input',{type:'checkbox',id:'v-'+k,checked:st[k]});i.onchange=()=>{st[k]=i.checked;mudou(false)};return el('label',{},i,T(r))}));
 for(const k of['titulo','assina']){$(k).value=st[k]||'';$(k).oninput=()=>{st[k]=$(k).value.trim();mudou(k=='titulo')}}}
const tela=$('tela'),g=tela.getContext('2d',{alpha:false});
function tamanho(){const[w,h]=TAM[st.fmt];$('palco').style.setProperty('--r',w/h);const k=Math.min(1,Math.min(720,Math.max(360,Math.min(tela.clientWidth||360,tela.clientHeight||360)*Math.min(2,devicePixelRatio||1)))/Math.min(w,h));const a=Math.round(w*k),b=Math.round(h*k);if(tela.width!=a||tela.height!=b){tela.width=a;tela.height=b}}
const mm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
let ult=0,adi=0;
function quadro(z){requestAnimationFrame(quadro);const d=Math.min(.1,(z-ult)/1000);ult=z;if(gerando||!mapaOk||document.hidden)return;if(toca){t+=d;if(ro&&t>=ro.dur)t=0}if(ro&&z-adi>220){adi=z;for(const a of[.5,1.1,1.9])Motor.prepara(tela.width,tela.height,Math.min(t+a,ro.dur-.01),ro,st)}
 Motor.desenha(g,tela.width,tela.height,ro?Math.min(t,ro.dur-1e-3):t,ro,st);const D=ro?ro.dur:0;if(document.activeElement!=$('pos')||toca)$('pos').value=D?t/D*1000:0;$('tempo').textContent=mm(ro?t:0)+' / '+mm(D)}
const poeToca=v=>{toca=v;$('toca').textContent=v?T('Pausar'):T('Tocar')};
$('toca').onclick=()=>poeToca(!toca);$('pos').oninput=()=>{poeToca(false);if(ro)t=$('pos').value/1000*ro.dur};
// vídeo
let cancela=false;const passa=()=>new Promise(r=>{const c=new MessageChannel;c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)});
const aviso=s=>$('aviso').textContent=s;
function descarta(){arquivo=null;if(url)URL.revokeObjectURL(url);url=null;$('video').removeAttribute('src');$('pronto').hidden=true;$('baixar').hidden=false}
async function gera(){if(!self.VideoEncoder)throw Error(T('Este navegador não gera MP4. Abra no Chrome, Edge ou Safari atualizado.'));
 const[W,H]=TAM[st.fmt],F=30,op=structuredClone(st),r=Motor.roteiro(op.stops,op.ritmo),N=Math.round(r.dur*F);let cfg;
 for(const codec of['avc1.640028','avc1.4d0028','avc1.42e028','avc1.42001f'])for(const hw of['no-preference','prefer-software']){if(cfg)break;const c={codec,width:W,height:H,bitrate:14e6,framerate:F,hardwareAcceleration:hw,avc:{format:'avc'}};try{if((await VideoEncoder.isConfigSupported(c)).supported)cfg=c}catch{}}
 if(!cfg)throw Error(T('Este aparelho não codifica vídeo em 1080p. Tente em outro navegador ou no computador.'));
 const alvo=new Mp4Muxer.ArrayBufferTarget,mux=new Mp4Muxer.Muxer({target:alvo,video:{codec:'avc',width:W,height:H,frameRate:F},fastStart:'in-memory'});let erro;const enc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>erro=e});enc.configure(cfg);
 const c=document.createElement('canvas');c.width=W;c.height=H;const k=c.getContext('2d',{alpha:false});
 try{for(let i=0;i<N;i++){if(cancela)return null;if(erro)throw erro;await Motor.prepara(W,H,i/F,r,op);Motor.desenha(k,W,H,i/F,r,op);const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/F),duration:Math.round(1e6/F)});enc.encode(f,{keyFrame:i%60==0});f.close();if(i%4==0){g.drawImage(c,0,0,tela.width,tela.height);$('barra').value=i/N;$('pct').textContent=Math.round(i/N*100)+'%'}await passa();while(enc.encodeQueueSize>4&&!erro)await new Promise(r=>setTimeout(r,4))}
  await enc.flush();if(erro)throw erro;mux.finalize();return new Blob([alvo.buffer],{type:'video/mp4'})}finally{if(enc.state!='closed')enc.close()}}
$('baixar').onclick=$('outro').onclick=async()=>{if(gerando)return;descarta();gerando=true;cancela=false;$('baixar').hidden=true;$('gera').hidden=false;$('lado').querySelectorAll('.card:not(:last-of-type)').forEach(e=>e.inert=true);aviso(T('Gerando no seu aparelho. Deixe esta tela aberta.'));let trava;try{trava=await navigator.wakeLock?.request('screen')}catch{}
 try{await Promise.all([veics(),vias.catch(()=>{})]);const b=await gera();if(b){arquivo=b;url=URL.createObjectURL(b);$('video').src=url;$('pronto').hidden=false;$('salvar').hidden=!baixa;aviso(T('Pronto: {mb} MB.',{mb:(b.size/1048576).toLocaleString(Idiomas.local(),{maximumFractionDigits:1})})+' '+(baixa?T('Adicione a música no Instagram ou no TikTok.'):T('O download não está disponível nesta tela. Abra a página no claude.ai para salvar.')))}else{$('baixar').hidden=false;aviso(T('Geração cancelada.'))}}
 catch(e){console.error(e);$('baixar').hidden=false;aviso(e.message||T('Não foi possível gerar o vídeo.'))}finally{gerando=false;$('gera').hidden=true;$('lado').querySelectorAll('.card').forEach(e=>e.inert=false);trava?.release?.()}};
$('cancela').onclick=()=>cancela=true;
const baixa={save:async({filename,data})=>{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare){const f=new File([data],filename,{type:'video/mp4'});if(navigator.canShare({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name=='AbortError')throw{code:'declined'}}}const u=URL.createObjectURL(data),a=el('a',{href:u,download:filename});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}};
$('salvar').onclick=async()=>{if(!arquivo||!baixa)return;try{await baixa.save({filename:'meu-mapa-'+st.fmt.replace(':','x')+'.mp4',data:arquivo});aviso(T('Vídeo salvo na pasta de downloads.'))}catch(e){aviso({declined:T('O vídeo não foi salvo. Toque em Salvar vídeo para tentar de novo.'),host_unavailable:T('Este app não consegue salvar arquivos. Abra a página no navegador.'),too_large:T('O vídeo ficou grande demais para este app. Use o ritmo rápido ou menos destinos.')}[e?.code]||T('Não deu para salvar agora. Tente de novo em instantes.'))}};
// início
const fotos=['satelite.jpg','noite.jpg'],pedidas={};
async function pega(u){const r=await fetch(u);if(!r.ok)throw Error(u);return r}
function foto(){const i=Motor.ESTILO[st.estilo].img;if(i<0||!temGL||pedidas[i])return pedidas[i]||Promise.resolve();return pedidas[i]=pega(fotos[i]).then(r=>r.blob()).then(b=>createImageBitmap(b)).then(b=>{Motor.textura(i,b);b.close()}).catch(e=>{delete pedidas[i];aviso(T('A imagem de satélite não carregou; o mapa ilustrado entrou no lugar.'))})}
let temGL=false,vias=Promise.resolve();
async function inicia(d){let s=d?.st;if(!valido(s))try{s=JSON.parse(localStorage.getItem(CH))}catch{}st=valido(s)?{...EX,...s}:structuredClone(EX);if(st.ex){st.stops=[];st.ex=false}if(!TAM[st.fmt])st.fmt='9:16';{const v={vermelho:'#a80c1a',branco:'#f0f1f3',preto:'#111214',prata:'#b3b8bd',cinza:'#474c52',azul:'#1140ad',verde:'#145a36',amarelo:'#f2b21a'}[st.carro];if(v&&!st.cores?.carro)st.cores={...st.cores,carro:v};delete st.carro}if(!Motor.ESTILO[st.estilo])st.estilo='satelite';await idioma(Idiomas.lista[st.idioma]?st.idioma:Idiomas.doNavegador(),true);lista();ajustes();tamanho();mudou();
 try{temGL=Motor.iniciaGL()}catch(e){console.error(e)}
 const fontes=Promise.race([Promise.all(['600 40px Overpass','800 40px Overpass'].map(f=>document.fonts.load(f,'São → 0'))),new Promise(r=>setTimeout(r,3000))]).catch(()=>{});
 const le=async u=>{const L=(await(await pega(u)).text()).split('\n').slice(1),R=[];for(let i=0;i<L.length;i++){const[n,o,cc,uf,la,lo]=L[i].split(',');R.push({n,pt:n,og:o||n,o:o&&lim(o),cc,uf,ch:cc+la+','+lo,lat:+la,lon:+lo,k:lim(n)});if(i%4000==3999)await new Promise(r=>setTimeout(r))}batiza(R);cid=cid.concat(R);if($('busca').value&&document.activeElement==$('busca')&&!sel&&!pedindo)mostra()};
 vias=Promise.all([le('cidades.csv').then(()=>{const c=cid;nCid=c.length;le('lugares.csv').catch(()=>{});return c}),pega('estradas.json').then(r=>r.json()).catch(()=>null),pega('estados.json').then(r=>r.json()).catch(()=>null)]).then(([c,e,d])=>{Rotas.cidades(c);if(e)Rotas.estradas(e);if(d){Rotas.estados(d);Motor.divisas(d);divs=d.filter(r=>r.n);divs.forEach(r=>r.pt=r.n)}nomeia();if(gerando)return;if(!$('lista').contains(document.activeElement))lista();mudou(false)});vias.catch(()=>{$('nota').textContent=T('A lista de cidades não carregou. Recarregue a página.')});
 try{const[m]=await Promise.all([pega('mapa.json').then(r=>r.json()),foto(),fontes,veics(),temGL&&pega('blocos.json').then(r=>r.json()).then(j=>{Motor.limiteBlocos((navigator.deviceMemory||4)>=8?90:44);Motor.indiceBlocos(j,pega);return Promise.race([Motor.prepara(tela.width,tela.height,0,ro,st),new Promise(r=>setTimeout(r,4000))])}).catch(()=>{})]);Motor.carregaMapa(m);mapaOk=true;$('carga').hidden=true;$('baixar').disabled=st.stops.length<2;requestAnimationFrame(quadro)}catch(e){console.error(e);$('carga').textContent=T('O mapa não carregou. Recarregue a página.')}}
new ResizeObserver(()=>st&&!gerando&&tamanho()).observe($('palco'));
const h=self.claude?.hot;h?.snapshot?.(()=>({st}));h?.ready?h.ready(inicia):inicia(h?.data??{});
}
