const C='comandas-v9';
const ASSETS=['./','./index.html','./cardapio.html','./manifest.json','./logo-192.png','./logo-512.png'];
// instala sempre buscando direto do servidor (cache:'reload'), para não guardar arquivo velho
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  if(new URL(r.url).pathname.endsWith('/config.json')){ // configuração: sempre da internet, cópia só para usar offline
    e.respondWith(fetch(r,{cache:'no-store'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put('./config.json',cp));return res}).catch(()=>caches.match('./config.json')));return}
  if(r.mode==='navigate'){ // página: tenta a internet primeiro (pega atualizações), senão usa a cópia salva daquela página
    const k=new URL(r.url).pathname.endsWith('/cardapio.html')?'./cardapio.html':'./index.html';
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(k,cp))}return res}).catch(()=>caches.match(k).then(h=>h||caches.match('./index.html'))));return}
  // demais arquivos (ícones, fontes): responde com a cópia e atualiza por trás, então nada fica velho para sempre
  e.respondWith(caches.open(C).then(c=>c.match(r).then(hit=>{
    const same=new URL(r.url).origin===self.location.origin;  // do próprio site: confere com o servidor (rápido, 304 se nada mudou)
    const net=fetch(same?new Request(r,{cache:'no-cache'}):r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>hit);
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net})));
});
