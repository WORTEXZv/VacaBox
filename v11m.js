/* ===== VacaBox v11.3 · navegação mobile (barra inferior + menu) ===== */
(function(){
"use strict";
const VB=window.VB,H=VB.H;
const MQ=matchMedia("(max-width:820px)");
document.body.insertAdjacentHTML("beforeend",`<nav id="bnav" aria-label="Navegação"></nav><div id="msheet"><div class="card"><div class="grab"></div><div class="tiles" id="mtiles"></div></div></div>`);
const MAIN=[["home","📦","Caixas"],["farm","🏡","Fazenda"],["comp","📚","Compêndio"],["shop","🛒","Loja"]];
function missBadge(){try{ensureMissions();return state.missions.list.filter(m=>!m.done&&mprog(m)>=m.g).length}catch(e){return 0}}
function paint(){const b=document.getElementById("bnav");if(!b)return;const inMain=MAIN.some(m=>m[0]===page),mb=missBadge();
  b.innerHTML=MAIN.map(([p,e,n])=>`<button class="${page===p?"on":""}" onclick="showPage('${p}')"><span>${e}</span>${n}</button>`).join("")+
   `<button class="${inMain?"":"on"}" data-x="menu"><span>☰</span>Menu${mb?`<i class="dot">${mb}</i>`:""}</button>`}
function tiles(){const ev=activeEvents(),x=VB.X(),mb=missBadge();
  const t=[["pass","🎟️","Passe"]];if(state.rb>=1||x.ult.n>0)t.push(["etapas","🌌","Etapas"]);
  t.push(["miss","🎯","Missões",mb],["rank","🥇","Ranking"],...ev.map(e=>["ev:"+e.id,e.e,e.n]),["auction","🔨","Leilão"],["more","📋","Mais"]);
  return t.map(([p,e,n,d])=>`<button class="tile ${page===p?"on":""}" onclick="document.getElementById('msheet').classList.remove('open');showPage('${p}')"><span>${e}</span>${H(n)}${d?`<i class="dot">${d}</i>`:""}</button>`).join("")}
VB.act.menu=()=>{document.getElementById("mtiles").innerHTML=tiles();document.getElementById("msheet").classList.add("open")};
document.getElementById("msheet").addEventListener("click",e=>{if(e.target.id==="msheet")e.target.classList.remove("open")});
VB.afterRender.push(paint);
const _sp=showPage;showPage=function(p){document.getElementById("msheet").classList.remove("open");const r=_sp(p);window.scrollTo(0,0);paint();return r};
MQ.addEventListener&&MQ.addEventListener("change",paint);

/* ---------- Fazenda no celular: sala de ordenha grande e recolhível ---------- */
const _ph=parlorHTML;
parlorHTML=function(){return _ph().replace('<div id="parlor" class="parlor">','<div id="parlor" class="parlor'+(localStorage.getItem("vb_pmin")==="1"?" min":"")+'"><div class="ptit" data-x="pmin"><b>🥛 Sala de ordenha</b><em id="roomCnt"></em><i>▾</i></div>')};
function roomCnt(){const e=document.getElementById("roomCnt");if(e)e.textContent=`${RM.filter(Boolean).length}/${rooms()} ocupadas`}
const _pr=paintRooms;paintRooms=function(){const r=_pr.apply(this,arguments);roomCnt();return r};
VB.act.pmin=()=>{const p=document.getElementById("parlor");if(!p)return;const m=p.classList.toggle("min");try{localStorage.setItem("vb_pmin",m?"1":"0")}catch(e){}document.body.classList.toggle("pmin",m)};
/* no celular o arrastar atrapalha a rolagem: usa-se o botão Ordenhar */
function mobFarm(){document.body.classList.toggle("onfarm",page==="farm");const p=document.getElementById("parlor");document.body.classList.toggle("pmin",!!(p&&p.classList.contains("min")));
  if(!MQ.matches||page!=="farm")return;document.querySelectorAll("#farm .cow-art[data-drag]").forEach(e=>{e.removeAttribute("data-drag");e.removeAttribute("title");e.style.touchAction="auto"});roomCnt()}
VB.afterRender.push(mobFarm);
document.addEventListener("pointercancel",()=>{try{if(drag){clearInterval(drag.t);drag.g.remove();drag=null}}catch(e){}});
paint();
})();
