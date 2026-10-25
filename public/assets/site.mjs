const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#site-nav');
toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.focus()}});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
for(const film of document.querySelectorAll('[data-hero-film]')){
 const panel=film.closest('.film-panel'),play=panel.querySelector('[data-film-play]'),sound=panel.querySelector('[data-film-sound]');let started=false;
 film.controls=false;
 const update=()=>{play.textContent=film.ended?'Replay film':film.paused?'Play film':'Pause film';sound.textContent=film.muted?'Sound off':'Sound on';sound.setAttribute('aria-pressed',String(!film.muted))};
 const start=async()=>{started=true;if(film.ended)film.currentTime=0;try{await film.play()}catch{update()}};
 play.addEventListener('click',()=>film.paused?start():film.pause());sound.addEventListener('click',()=>{film.muted=!film.muted;update()});
 for(const event of ['play','pause','ended','volumechange'])film.addEventListener(event,update);
 film.addEventListener('error',()=>{play.disabled=true;sound.disabled=true;play.textContent='Film unavailable'});
 const observer=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&!started&&!reduced.matches)start();else if(!e.isIntersecting&&!film.paused)film.pause()}},{threshold:.45});observer.observe(film);
 reduced.addEventListener('change',e=>{if(e.matches)film.pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()});update();
}
