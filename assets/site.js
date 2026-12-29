'use strict';
const menu=document.querySelector('[aria-controls="navigation"]');
function expand(open){
  menu.setAttribute('aria-expanded',String(open));
  document.querySelector('.bar').classList.toggle('expanded',open);
}
menu.addEventListener('click',()=>expand(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){expand(false);menu.focus();}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))expand(false);});
document.querySelectorAll('[data-copy]').forEach(button=>{
  button.addEventListener('click',async()=>{
    const label=button.querySelector('span');
    try{
      await navigator.clipboard.writeText(button.closest('figure').querySelector('code').textContent);
      label.textContent='Copiado';
    }catch{label.textContent='Selecione o código';}
    setTimeout(()=>label.textContent='Copiar',2200);
  });
});
const nav=[...document.querySelectorAll('a[data-track]')];
const sections=nav.map(a=>document.getElementById(a.dataset.track));
function track(){
  let current=null;
  sections.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<147)current=i;});
  if(window.innerHeight+scrollY>=document.documentElement.scrollHeight-5)current=sections.length-1;
  nav.forEach((a,i)=>i===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
if(nav.length){track();window.addEventListener('scroll',track,{passive:true});}
