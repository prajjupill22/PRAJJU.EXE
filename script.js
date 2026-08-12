const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const boot=$("#boot"); setTimeout(()=>boot.classList.add("hide"),1900);

function toast(t){const x=$("#toast");x.textContent=t;x.classList.add("show");clearTimeout(window.tt);window.tt=setTimeout(()=>x.classList.remove("show"),1700)}
function openWin(id){const w=$("#"+id);if(!w)return;w.classList.remove("min");w.classList.add("focus");toast("opening "+id.toLowerCase())}
$$("[data-open]").forEach(x=>x.addEventListener("click",()=>{openWin(x.dataset.open);if($("#menu"))$("#menu").classList.remove("open")}));
$$(".window").forEach(w=>{
 w.addEventListener("mousedown",()=>w.classList.add("focus"));
 $$("[data-min]",w).forEach(b=>b.onclick=e=>{e.stopPropagation();w.classList.add("min")});
 $$("[data-max]",w).forEach(b=>b.onclick=e=>{e.stopPropagation();w.classList.toggle("max")});
 $$("[data-close]",w).forEach(b=>b.onclick=e=>{e.stopPropagation();w.classList.add("min")});
});
if($("#start")&&$("#menu"))$("#start").onclick=e=>{e.stopPropagation();$("#menu").classList.toggle("open")};
document.addEventListener("click",e=>{if(!$("#menu").contains(e.target)&&e.target!==$("#start"))if($("#menu"))$("#menu").classList.remove("open")});
function clock(){$("#clock").textContent=new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})} clock();setInterval(clock,1000);

let seq=[], code=["arrowup","arrowup","arrowdown","arrowdown","arrowleft","arrowright","arrowleft","arrowright","b","a"];
document.addEventListener("keydown",e=>{seq.push(e.key.toLowerCase());seq=seq.slice(-10);if(seq.join("|")===code.join("|"))$("#cheat").classList.add("show")});
$("#cheat").onclick=()=>$("#cheat").classList.remove("show");
document.querySelectorAll(".locked").forEach(x=>x.onclick=()=>toast("ACCESS DENIED // nice try"));
setTimeout(()=>toast("welcome to prajju.exe"),2200);
