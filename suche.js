/* Seitensuche: Feld unter dem Menü. Index: suche-de.json / suche-en.json (neu bauen: python3 tools/suche_bauen.py). */
(function(){
"use strict";
var SC=document.currentScript, BASE=new URL(".",SC.src).href;
var LANG=(document.documentElement.lang||"de").slice(0,2)==="en"?"en":"de";
var T={de:{ph:"Suchen: Buchtitel, App, Preis, Seminar …",none:"Nichts gefunden. Bitte ein anderes Wort probieren.",load:"Suche wird geladen …",err:"Die Suche konnte nicht geladen werden.",label:"Website durchsuchen",close:"Suche schließen",Buch:"Buch",App:"App",Seite:"Seite",Mittel:"Mittel",n:"Treffer"},
 en:{ph:"Search: book title, app, price, seminar …",none:"Nothing found. Please try another word.",load:"Loading search …",err:"The search could not be loaded.",label:"Search this website",close:"Close search",Buch:"Book",App:"App",Seite:"Page",Mittel:"Remedy",n:"results"}}[LANG];
var SYN={kosten:["preis","honorar","€"],preis:["kosten","€"],preise:["kosten","preis","€"],kostet:["preis","kosten","€"],honorar:["kosten"],price:["€","cost","fee"],prices:["price","€"],cost:["price","fee","€"],fee:["cost","price"],
 termin:["anfragen","kontakt","sprechzeiten"],telefon:["kontakt","tel"],adresse:["anschrift","kontakt","billerbeck"],email:["e-mail","kontakt"],seminar:["ausbildung"],ausbildung:["seminar"],kurs:["ausbildung","seminar","onlinekurs"],homoopathie:["homoeopathie"],buecher:["buch"],books:["book"],apps:["app"]};
var STOP={was:1,der:1,die:1,das:1,ein:1,eine:1,wie:1,viel:1,ist:1,und:1,the:1,a:1,an:1,is:1,how:1,much:1,what:1,of:1,does:1};
function norm(s){return String(s).toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var IDX=null,loading=null;
function load(){if(loading)return loading;loading=fetch(BASE+"suche-"+LANG+".json?v="+(SC.src.split("v=")[1]||"1")).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){IDX=j.map(function(p){return{p:p,t:norm(p.t),d:norm(p.d||""),s:p.s.map(function(s){return{h:norm(s[0]),x:norm(s[2])}})}});return IDX}).catch(function(){loading=null;throw 0});return loading}
function variants(w){var v=[w];var k=w.replace(/ae/g,"a").replace(/oe/g,"o");(SYN[w]||SYN[k]||[]).forEach(function(x){v.push(norm(x))});if(w.length>5)v.push(w.slice(0,-2));return v}
function score(text,vs,weight){for(var i=0;i<vs.length;i++){var at=text.indexOf(vs[i]);if(at>=0){var word=at===0||/[^a-z0-9]/.test(text.charAt(at-1));return weight*(i===0?1:.6)*(word?1:.6)}}return 0}
function search(q){
 var words=norm(q).split(/[^a-z0-9€]+/).filter(Boolean),w=words.filter(function(x){return!STOP[x]});if(!w.length)w=words;if(!w.length)return[];
 var vs=w.map(variants),whole=w.join(" "),out=[];
 IDX.forEach(function(e){
  var total=0,best=null,bestS=0,ok=true;
  for(var i=0;i<vs.length;i++){
   var a=score(e.t,vs[i],100)+score(e.d,vs[i],8),b=0;
   e.s.forEach(function(s,j){var v=score(s.h,vs[i],30)+score(s.x,vs[i],6);if(v>b)b=v;var all=0;for(var k=0;k<vs.length;k++)all+=score(s.h,vs[k],30)+score(s.x,vs[k],6);if(all>bestS){bestS=all;best=j}});
   if(!a&&!b){ok=false;break}total+=a+b}
  if(!ok)return;
  if(e.t.indexOf(whole)>=0)total+=150;
  if(e.p.k==="Buch"||e.p.k==="App")total+=3;if(e.p.k==="Mittel")total-=20;
  out.push({e:e,n:total,j:best,m:vs})});
 out.sort(function(a,b){return b.n-a.n||a.e.t.length-b.e.t.length});
 return out}
function snippet(raw,vs){var low=norm(raw),at=-1;for(var i=0;i<vs.length&&at<0;i++)for(var j=0;j<vs[i].length&&at<0;j++)at=low.indexOf(vs[i][j]);
 /* Umlaute verlängern den normalisierten Text: Stelle zurückrechnen */
 if(at<0)at=0;var o=0,c=0;while(o<raw.length&&c<at){c+=norm(raw.charAt(o)).length;o++}
 var a=Math.max(0,o-50),z=Math.min(raw.length,o+110);if(a>0){var s=raw.indexOf(" ",a);if(s>0&&s<o)a=s+1}
 return(a>0?"… ":"")+raw.slice(a,z)+(z<raw.length?" …":"")}
function href(r){var p=r.e.p,s=r.j!==null&&r.e.p.s[r.j];return BASE+p.u+(s&&s[1]?"#"+s[1]:"")}

var css='.ssuche{position:relative;max-width:640px;margin:0 auto;padding:.3rem 1rem .55rem;box-sizing:border-box;width:100%}'+
'.ssuche form{display:flex;align-items:center;gap:.5rem;background:#fff;border:1.5px solid var(--gold,#a8873c);border-radius:999px;padding:.1rem .9rem;box-shadow:0 2px 10px rgba(0,0,0,.07)}'+
'.ssuche form:focus-within{box-shadow:0 0 0 3px rgba(168,135,60,.28)}'+
'.ssuche svg{flex:none;width:18px;height:18px;color:#6b5a2c}'+
'.ssuche input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:16px;color:#222;padding:.5rem 0;-webkit-appearance:none}'+
'.ssuche input::placeholder{color:#6f6a60}'+
'.ssuche .ssx{border:0;background:none;font-size:1.3rem;line-height:1;color:#555;cursor:pointer;padding:.2rem}'+
'.ssuche .sslist{position:absolute;left:1rem;right:1rem;top:calc(100% - .4rem);background:#fff;color:#222;border:1px solid #ddd3bb;border-radius:16px;box-shadow:0 18px 40px rgba(0,0,0,.2);max-height:min(65vh,540px);overflow-y:auto;z-index:1000;text-align:left}'+
'.ssuche .sslist a{display:block;padding:.65rem 1rem;border-bottom:1px solid #eee6d4;text-decoration:none;color:#222!important;line-height:1.35}'+
'.ssuche .sslist a:hover,.ssuche .sslist a.on{background:#f7f1e1}'+
'.ssuche .sst{font-weight:600;font-size:1.02rem}.ssuche .ssk{display:inline-block;font-size:.7rem;text-transform:uppercase;letter-spacing:.06em;color:#6b5a2c;border:1px solid #d8c796;border-radius:6px;padding:0 .35rem;margin-right:.45rem;vertical-align:2px}'+
'.ssuche .ssp{float:right;margin-left:.6rem;font-weight:700;color:#6b5a2c;white-space:nowrap}'+
'.ssuche .ssn{display:block;font-size:.86rem;color:#555;margin-top:.15rem}.ssuche .ssinfo{padding:.8rem 1rem;color:#555}'+
/* offene Trefferliste liegt über allen schwebenden Knöpfen */
'nav.site-nav:has(.sslist:not([hidden])),header.site-header:has(.sslist:not([hidden])){z-index:1300!important}'+
/* Verlag: Musik- und Begrüßungsknopf sitzen auf dem Handy unter dem Menü, also jetzt unter dem Suchfeld */
'@media(max-width:760px){html body #music-btn,html body #greet-btn{top:8.4rem!important}}';

function init(){
 var nav=document.querySelector("nav.site-nav, header.site-header");if(!nav||document.querySelector(".ssuche"))return;
 var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
 var box=document.createElement("div");box.className="ssuche";
 box.innerHTML='<form role="search" autocomplete="off"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" enterkeyhint="search" placeholder="'+esc(T.ph)+'" aria-label="'+esc(T.label)+'"><button type="button" class="ssx" hidden aria-label="'+esc(T.close)+'">×</button></form><div class="sslist" hidden></div><span aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></span>';
 nav.appendChild(box);
 var inp=box.querySelector("input"),list=box.querySelector(".sslist"),x=box.querySelector(".ssx"),live=box.querySelector("[aria-live]"),sel=-1;
 function close(){list.hidden=true;sel=-1}
 function info(t){list.innerHTML='<div class="ssinfo">'+esc(t)+'</div>';list.hidden=false;live.textContent=t}
 function run(){var q=inp.value.trim();x.hidden=!q;sel=-1;if(q.length<2){close();return}
  if(!IDX){info(T.load);load().then(run,function(){info(T.err)});return}
  var r=search(q);if(!r.length){info(T.none);return}
  live.textContent=r.length+" "+T.n;
  list.innerHTML=r.slice(0,20).map(function(h){var p=h.e.p,s=h.j!==null&&p.s[h.j],head=s&&s[0]&&s[0]!==p.t?s[0]+": ":"",txt=s?snippet(s[2],h.m):(p.d||"");
   return'<a href="'+esc(href(h))+'">'+(p.pr?'<span class="ssp">'+esc(p.pr)+'</span>':'')+'<span class="ssk">'+esc(T[p.k]||p.k)+'</span><span class="sst">'+esc(p.t)+'</span><span class="ssn">'+esc(head+txt)+'</span></a>'}).join("");
  list.hidden=false;list.scrollTop=0}
 inp.addEventListener("focus",function(){load().catch(function(){});if(inp.value.trim().length>1)run()});
 inp.addEventListener("input",run);
 x.addEventListener("click",function(){inp.value="";x.hidden=true;close();inp.focus()});
 box.querySelector("form").addEventListener("submit",function(ev){ev.preventDefault();var a=list.querySelectorAll("a");if(a.length)a[Math.max(sel,0)].click()});
 inp.addEventListener("keydown",function(ev){var a=list.querySelectorAll("a");
  if(ev.key==="Escape"){close();inp.blur()}
  else if((ev.key==="ArrowDown"||ev.key==="ArrowUp")&&a.length&&!list.hidden){ev.preventDefault();sel=(sel+(ev.key==="ArrowDown"?1:-1)+a.length)%a.length;a.forEach(function(n,i){n.classList.toggle("on",i===sel)});a[sel].scrollIntoView({block:"nearest"})}});
 list.addEventListener("click",function(ev){if(ev.target.closest("a"))close()});
 document.addEventListener("click",function(ev){if(!box.contains(ev.target))close()});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
