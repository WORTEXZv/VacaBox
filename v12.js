/* ===== VacaBox v12 · Equipe da Fazenda (5 trabalhadores) + diamantes mais fáceis ===== */
(function(){
"use strict";
const VB=window.VB,H=VB.H,X=()=>VB.X(),RR=Math.round,now=()=>Date.now(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

/* ---------- funções ---------- */
const ROLES=[
 {id:"ord",e:"🥛",n:"Ordenhador",d:"Tira o leite das vacas prontas e enche o tanque.",base:3500,hire:1500},
 {id:"vend",e:"💰",n:"Vendedor",d:"Vende o leite e, se você quiser, laticínios e esterco.",base:6000,hire:6000},
 {id:"alim",e:"🌾",n:"Alimentador",d:"Coloca comida no cocho e, se você deixar, compra a comida sozinho.",base:5000,hire:24000},
 {id:"trat",e:"💧",n:"Tratador",d:"Enche a água do cocho e cuida das vacas doentes.",base:5000,hire:96000},
 {id:"limp",e:"🧹",n:"Limpador",d:"Limpa o esterco do chão para o leite não cair.",base:5000,hire:400000}];
const DEF={ord:{fill:100,best:1},vend:{pct:50,milk:1,dairy:1,dung:1},alim:{food:"capim",buy:1,below:50},trat:{below:50,treat:1},limp:{at:3}};
const itv=(r,l)=>Math.max(600,RR(r.base*Math.pow(.93,l-1))),bat=l=>1+Math.floor(l/8),mas=l=>Math.min(.35,.005*l),wage=l=>Math.max(2,RR(wkw(l)*.55)),upc=l=>RR(wkc(l)*.8);
const byId=id=>ROLES.find(r=>r.id===id);

/* ---------- estado e migração do trabalhador antigo ---------- */
function T(){if(!state.team||typeof state.team!=="object")state.team={n:0,w:{}};const t=state.team;if(!t.w)t.w={};
  ROLES.forEach(r=>{if(!t.w[r.id])t.w[r.id]={lvl:0,on:1,last:0,paidT:0,strike:0,acts:0,cfg:JSON.parse(JSON.stringify(DEF[r.id]))};else{t.w[r.id].cfg=Object.assign({},DEF[r.id],t.w[r.id].cfg)}});
  const ow=state.worker;
  if(!t.mig){t.mig=1;if(ow&&ow.lvl>0){const L=Math.min(wmax(),Math.max(1,Math.ceil(ow.lvl*.7)));t.n=5;ROLES.forEach(r=>{const w=t.w[r.id];w.lvl=L;w.last=now();w.paidT=Math.floor(now()/600000);if(r.id==="alim")w.cfg.food=typeof ow.food==="string"?ow.food:"capim"});ow.lvl=0;setTimeout(()=>toast("👷 Seu trabalhador virou uma equipe de 5!"),1500)}}
  return t}
VB.team=T;

/* ---------- tarefas de cada função ---------- */
const space=()=>tankCap()-state.milk;
function doTask(id,w){const c=w.cfg,l=w.lvl,m=mas(l);
  if(id==="ord"){if(state.milk>=tankCap()*c.fill/100)return false;const cows=state.cows.filter(k=>ready(k)&&!RM.some(r=>r&&r.c===k.u));if(!cows.length)return false;if(c.best)cows.sort((a,b)=>b.L-a.L);let n=0;
    for(const k of cows){if(n>=bat(l)||state.milk>=tankCap()*c.fill/100)break;const L=doMilk(k);n++;const ex=Math.min(space(),RR(L*m));if(ex>0){state.milk+=ex;S("milkL",ex)}}return n>0}
  if(id==="vend"){let steps=bat(l),did=false;
    while(steps-->0){let ok=false;
      if(c.milk&&state.milk>0&&state.milk>=tankCap()*c.pct/100){const c0=state.coins;sellMilk();earn(RR((state.coins-c0)*m));ok=true}
      else if(c.dairy&&VB.dairySell){const g=VB.dairySell();if(g){earn(RR(g*m));ok=true}}
      if(!ok&&c.dung&&state.dung>0){const t=dungTotal();S("dungSold",state.dung);earn(t+RR(t*m));state.dung=0;ok=true}
      if(!ok)break;did=true}return did}
  if(id==="alim"){const cp=cap();if(state.trough.u>=cp*c.below/100)return false;let fi=c.food||"capim";
    if(state.trough.u>0&&state.trough.id!==fi)fi=state.trough.id;
    const need=cp-state.trough.u,have=state.food[fi]||0,per=4+3*bat(l);
    if(have<Math.min(need,per)&&c.buy&&ITEMS[fi]){const buy=Math.min(need,per)-have,cost=RR(buy*ITEMS[fi].p*(1-m));if(state.coins>=cost){state.coins-=cost;state.food[fi]=have+buy;S("foodBought",buy)}}
    const put=Math.min(state.food[fi]||0,need,per);if(put>0){state.trough.u+=put;state.trough.id=fi;state.food[fi]-=put;return true}return false}
  if(id==="trat"){const cp=cap();if(state.water<cp*c.below/100){state.water=cp;return true}
    if(c.treat){const rest=Math.max(300000,RR(1200000*(1-m*2)));let n=0;for(const k of state.cows){if(n>=bat(l))break;if(k.sick&&5400000-(now()-k.sick)>rest){k.sick=now()-5400000+rest;n++}}if(n){S("cares",n);return true}}return false}
  if(id==="limp"){if(state.manure<Math.min(c.at,Math.max(1,manCap())))return false;const mv=Math.min(state.manure,4*bat(l));state.dung+=mv+RR(mv*m);state.manure-=mv;S("cleans");return true}
  return false}

/* ---------- laço dos trabalhadores ---------- */
let needRender=0,lastR=0;
setInterval(()=>{if(!state||!state.cows)return;const t=T(),n=now();if(typeof drag!=="undefined"&&drag)return;
  for(const r of ROLES){const w=t.w[r.id];if(!w.lvl||!w.on)continue;const slot=Math.floor(n/600000);
    if(w.paidT!==slot){const wg=wage(w.lvl);if(state.coins>=wg){state.coins-=wg;w.paidT=slot;w.strike=0}else{if(!w.strike){w.strike=1;needRender=1;toast(`😤 ${r.n} em greve: sem moedas`)}continue}}
    if(w.strike||n-w.last<itv(r,w.lvl))continue;w.last=n;let ok=false;try{ok=doTask(r.id,w)}catch(e){console.error(e)}
    if(ok){w.acts++;S("workerActs");needRender=1}}},250);
VB.tickers.push(()=>{if(needRender&&now()-lastR>1800){needRender=0;lastR=now();save();if(page==="farm"||page==="shop")render()}});

/* ---------- ações ---------- */
VB.act.thire=()=>{const t=T(),r=ROLES[t.n];if(!r||state.coins<r.hire)return;state.coins-=r.hire;t.n++;Object.assign(t.w[r.id],{lvl:1,last:now(),on:1,strike:0,paidT:Math.floor(now()/600000)});S("hired");VB.sfx("good");toast(`👷 ${r.n} contratado!`);save();render()};
VB.act.tup=b=>{const w=T().w[b.dataset.r];if(!w||!w.lvl||w.lvl>=wmax())return;const c=upc(w.lvl+1);if(state.coins<c)return toast("Moedas insuficientes.");state.coins-=c;w.lvl++;VB.sfx("good");save();render()};
VB.act.ttog=b=>{const w=T().w[b.dataset.r];if(!w)return;w.on=w.on?0:1;w.last=now();save();render()};
VB.act.tcfg=b=>{const w=T().w[b.dataset.r];if(!w)return;const k=b.dataset.k,v=b.dataset.v;w.cfg[k]=v==="t"?(w.cfg[k]?0:1):(isNaN(+v)?v:+v);save();render()};
document.addEventListener("change",e=>{const s=e.target;if(!s.dataset||!s.dataset.tfood)return;const w=T().w.alim;w.cfg.food=s.value;save();render()});
VB.act.goteam=()=>{VB.setShopTab("work");showPage("shop")};

/* ---------- interface da loja (aba Trabalhador) ---------- */
const seg=(r,k,opts,cur,lbl)=>`<div class="tseg"><small>${lbl}</small><div>${opts.map(([v,l])=>`<button class="${cur===v?"primary":"secondary"}" data-x="tcfg" data-r="${r}" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</div></div>`;
const tog=(r,k,cur,lbl)=>`<button class="${cur?"primary":"secondary"} ttg" data-x="tcfg" data-r="${r}" data-k="${k}" data-v="t">${cur?"✅":"⬜"} ${lbl}</button>`;
function foodOpts(cur){const ids=[...new Set([...Object.keys(ITEMS),...Object.keys(state.food||{}).filter(k=>(state.food[k]||0)>0)])];return ids.map(id=>{const f=foodInfo(id);return `<option value="${H(id)}" ${cur===id?"selected":""}>${f.e} ${H(f.n)}</option>`}).join("")}
function cfgHTML(id,w){const c=w.cfg;
  if(id==="ord")return seg(id,"fill",[[60,"60%"],[80,"80%"],[100,"100%"]],c.fill,"Parar de ordenhar com o tanque em")+seg(id,"best",[[1,"Melhores vacas"],[0,"Qualquer vaca"]],c.best,"Prioridade");
  if(id==="vend")return seg(id,"pct",[[25,"25%"],[50,"50%"],[75,"75%"],[100,"100%"]],c.pct,"Vender leite com o tanque em")+`<div class="ttgs">${tog(id,"milk",c.milk,"Leite")}${tog(id,"dairy",c.dairy,"Laticínios")}${tog(id,"dung",c.dung,"Esterco")}</div>`;
  if(id==="alim")return `<div class="tseg"><small>Comida que ele usa</small><select class="tsel" data-tfood="1">${foodOpts(c.food)}</select></div>${seg(id,"below",[[25,"25%"],[50,"50%"],[75,"75%"]],c.below,"Repor quando o cocho estiver abaixo de")}<div class="ttgs">${tog(id,"buy",c.buy,"Comprar comida sozinho")}</div>`;
  if(id==="trat")return seg(id,"below",[[25,"25%"],[50,"50%"],[75,"75%"]],c.below,"Encher a água quando abaixo de")+`<div class="ttgs">${tog(id,"treat",c.treat,"Tratar vacas doentes")}</div>`;
  return seg(id,"at",[[1,"1"],[3,"3"],[5,"5"],[10,"10"]],c.at,"Limpar quando houver esterco")}
const prodTxt=(id,l)=>id==="ord"?`${bat(l)} vaca(s) por vez`:id==="vend"?`${bat(l)} venda(s) por visita`:id==="alim"?`${4+3*bat(l)} comidas por vez`:id==="trat"?`${bat(l)} tratamento(s) por vez`:`${4*bat(l)} de esterco por vez`;
const masTxt=(id,l)=>{const m=mas(l);return id==="ord"?`+${RR(m*100)}% de leite extra`:id==="vend"?`+${RR(m*100)}% nas vendas`:id==="alim"?`−${RR(m*100)}% no custo da comida`:id==="trat"?`cura caseira em ${RR(Math.max(5,20*(1-m*2)))} min`:`+${RR(m*100)}% de esterco`};
function roleCard(r,i){const t=T(),w=t.w[r.id],mx=wmax();
  if(!w.lvl)return `<div class="tcard lockd"><div class="th"><span class="te">🔒</span><div><b>${r.n}</b><br><small>${r.d}</small></div></div><small>Contrate no nível ${i+1} da equipe.</small></div>`;
  const l=w.lvl,st=w.strike?["😤 Em greve","bad"]:w.on?["✅ Trabalhando","ok"]:["⏸ Pausado","mid"];
  return `<div class="tcard ${st[1]}"><div class="th"><span class="te">${r.e}</span><div><b>${r.n}</b> <span class="tlv">Nv ${l}/${mx}</span><br><small>${r.d}</small></div><span class="tst ${st[1]}">${st[0]}</span></div>
  <div class="tstats"><div><span>⚙️ Produtividade</span><b>${prodTxt(r.id,l)}</b></div><div><span>⏱️ Velocidade</span><b>1 tarefa a cada ${(itv(r,l)/1000).toFixed(1)}s</b></div><div><span>🎓 Maestria</span><b>${masTxt(r.id,l)}</b></div></div>
  <div class="bar lv"><i style="width:${l/mx*100}%"></i></div>
  <div class="trow">${l<mx?`<button class="primary" data-x="tup" data-r="${r.id}" ${state.coins<upc(l+1)?"disabled":""}>Melhorar Nv ${l+1} · 🪙${fmt(upc(l+1))}</button>`:`<b>${mx<100?"🔒 Renasça para liberar +10 níveis":"Nível máximo!"}</b>`}<button class="secondary" data-x="ttog" data-r="${r.id}">${w.on?"⏸ Pausar":"▶ Retomar"}</button></div>
  ${l<mx?`<small>Próximo nível: ${prodTxt(r.id,l+1)} · ${(itv(r,l+1)/1000).toFixed(1)}s · ${masTxt(r.id,l+1)}</small>`:""}
  <details class="det tdet" open><summary>⚙️ Configurar</summary>${cfgHTML(r.id,w)}</details>
  <small>Salário: 🪙${fmt(wage(l))} a cada 10 min · tarefas feitas: ${fmt(w.acts)}</small></div>`}
function teamHTML(){const t=T();let wages=0;ROLES.forEach(r=>{const w=t.w[r.id];if(w.lvl)wages+=wage(w.lvl)});const next=ROLES[t.n];
  return `<section class="shop-sec"><h2>👷 Equipe da Fazenda</h2>
  <p class="dsc">Cada nível da equipe contrata <b>1 trabalhador</b>, um para cada função. Eles trabalham só com o jogo aberto, recebem salário a cada 10 min e cada um sobe de nível sozinho: mais produtividade, velocidade e maestria.</p>
  <div class="teamhead"><div class="th1"><b>Equipe: ${t.n}/5</b><div class="bar lv"><i style="width:${t.n/5*100}%"></i></div><small>Salários: 🪙${fmt(wages)} a cada 10 min</small></div>
  ${next?`<button class="primary" data-x="thire" ${state.coins<next.hire?"disabled":""}>Contratar ${next.e} ${next.n}<br>🪙${fmt(next.hire)}</button>`:`<b class="tfull">Equipe completa! 🎉</b>`}</div>
  <div class="tgrid">${ROLES.map(roleCard).join("")}</div></section>`}
const _rs=renderShop;
renderShop=function(){_rs();if(!VB.shopTab||VB.shopTab()!=="work")return;const sh=$("#shop"),sec=sh&&sh.querySelector("section.shop-sec");if(sec)sec.outerHTML=teamHTML()};

/* ---------- faixa da equipe na Fazenda ---------- */
const _rf=renderFarm;
renderFarm=function(){_rf();const f=$("#farm"),tb=f&&f.querySelector(".tabs");if(!tb)return;const t=T();
  tb.insertAdjacentHTML("beforebegin",`<div class="teamstrip" data-x="goteam"><b>👷 Equipe ${t.n}/5</b>${ROLES.map(r=>{const w=t.w[r.id];return `<span title="${r.n}">${r.e}${!w.lvl?"🔒":w.strike?"😤":w.on?"✅":"⏸"}</span>`}).join("")}<em>Gerenciar ›</em></div>`)};

/* ---------- diamantes: câmbio, conquistas ---------- */
const dexBase=()=>Math.max(100000,RR(st("earned")*.0004/1000)*1000);
const dex=()=>{const x=X();if(!x.dex||x.dex.d!==VB.dayKey())x.dex={d:VB.dayKey(),n:0};return x.dex};
const dexCost=()=>RR(dexBase()*(1+.5*dex().n));
VB.act.dex=()=>{const d=dex(),c=dexCost();if(d.n>=5)return toast("Limite de 5 trocas por dia.");if(state.coins<c)return toast("Moedas insuficientes.");state.coins-=c;d.n++;X().dia+=1;VB.sfx("dia");toast("💎 +1 diamante!");save();render()};
VB.diaHTML=()=>{const d=dex();return `<section class="shop-sec"><h2>💎 Diamantes</h2><p class="dsc">Você tem <b>💎 ${fmt(X().dia)}</b>. Seus diamantes <b>não se perdem</b> ao renascer.</p>
  <div class="panel"><h3>💱 Câmbio</h3><p class="dsc">Troque moedas por diamantes. O preço sobe a cada troca do dia (limite 5 por dia).</p><button class="primary big" data-x="dex" ${d.n>=5||state.coins<dexCost()?"disabled":""}>Trocar 🪙${fmt(dexCost())} por 💎 1</button><p class="dsc sm">Trocas de hoje: ${d.n}/5</p></div>
  <div class="panel"><h3>📋 Como ganhar diamantes</h3><ul class="dlist"><li>♻️ <b>Renascer:</b> 💎 100</li><li>⭐ <b>Nível do Fazendeiro:</b> 💎 1 a cada 2 níveis e 💎 5 a cada 10</li><li>🏆 <b>Conquistas:</b> 💎 1 cada</li><li>🎁 <b>Bônus diário:</b> dias 3, 5 e 7</li><li>🎟️ <b>Missões do Passe:</b> dia completo 💎 2 e semanais 💎 2 cada</li><li>🪜 <b>Marcos:</b> a cada 4 etapas</li><li>🏅 <b>Exposição, Chefe, Ranking e Coleções</b></li></ul></div></section>`};
VB.tickers.push(()=>{const x=X(),ach=state.ach||{};x.achP=x.achP||{};let n=0;for(const id of Object.keys(ach)){if(!x.achP[id]){x.achP[id]=1;n++}}if(n){x.dia+=n;toast(`💎 +${n} pelas conquistas`)}});

/* ---------- estilos ---------- */
document.head.insertAdjacentHTML("beforeend",`<style>
.teamstrip{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#22281f;border:1px solid #3d4737;border-radius:14px;padding:9px 14px;margin:8px 0;color:#fff;font-size:17px;cursor:pointer}.teamstrip em{margin-left:auto;font-style:normal;color:#ffe17a;font-size:14px}
.teamhead{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#22281f;border:1px solid #3d4737;border-radius:14px;padding:12px 14px;margin:8px 0}.th1{flex:1;min-width:180px}.tfull{color:#7bd86c}
.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}.tcard{background:#22281f;border:2px solid #3d4737;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;color:#fff}.tcard.ok{border-color:#4a7a3f}.tcard.bad{border-color:#b34a4a}.tcard.lockd{opacity:.65}
.th{display:flex;gap:10px;align-items:flex-start}.te{font-size:34px;line-height:1}.th>div{flex:1}.tlv{background:#e2b63f;color:#17170f;border-radius:999px;padding:1px 8px;font-size:12px;font-weight:900}.tst{font-size:13px;font-weight:800;border-radius:999px;padding:3px 9px;background:#2a3226;white-space:nowrap}.tst.ok{color:#8dff9c}.tst.bad{color:#ff9a8a}.tst.mid{color:#ffd76a}
.tstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}.tstats div{background:#1b2019;border-radius:10px;padding:6px 8px;display:flex;flex-direction:column;font-size:13px}.tstats span{color:#fff;opacity:.85}.tstats b{font-size:14px;color:#ffe17a}
.trow{display:flex;gap:8px;flex-wrap:wrap}.tseg{display:flex;flex-direction:column;gap:4px;margin:4px 0}.tseg>div{display:flex;gap:6px;flex-wrap:wrap}.tseg button{padding:6px 10px;font-size:13px;min-height:34px}.ttgs{display:flex;gap:6px;flex-wrap:wrap}.ttg{padding:6px 10px;font-size:13px;min-height:34px}.tsel{background:#12160f;color:#fff;border:1px solid #4b5645;border-radius:10px;padding:8px;font-size:15px;max-width:100%}
.dlist{margin:6px 0 0 18px;line-height:1.7;color:#fff;font-size:16px}
@media(max-width:820px){.tgrid{grid-template-columns:1fr}.teamstrip{font-size:15px;padding:8px 10px;gap:8px}}
</style>`);
})();
