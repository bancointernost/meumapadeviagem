// Botão "Instalar aplicativo" e funcionamento sem internet.
{const b=document.getElementById('instalar'),d=document.getElementById('dica-ios');let pedido=null;
const app=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1;
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(!app){if(ios)b.hidden=false;addEventListener('beforeinstallprompt',e=>{e.preventDefault();pedido=e;b.hidden=false})}
addEventListener('appinstalled',()=>{b.hidden=true;d.hidden=true});
b.onclick=async()=>{if(!pedido){d.hidden=!d.hidden;return}const p=pedido;pedido=null;b.hidden=true;p.prompt();await p.userChoice.catch(()=>{})}}
