// Menú móvil
var burger=document.querySelector('.burger'),menu=document.getElementById('menu');
burger.addEventListener('click',function(){var o=menu.classList.toggle('open');burger.setAttribute('aria-expanded',o)});
menu.addEventListener('click',function(e){if(e.target.tagName==='A')menu.classList.remove('open')});

// Descarga según sistema operativo
var B="https://github.com/ldczion-create/catalogo-musica-descargas/releases/download/v1.0/";
var L={Windows:B+"BiodanzaStudio-1.0-Windows.exe",Mac:B+"BiodanzaStudio-1.0-Mac.dmg",Linux:B+"BiodanzaStudio-1.0-Linux.deb"};
var p=((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||"")+" "+navigator.userAgent;
var os=/Win/i.test(p)?"Windows":(/iPhone|iPad|Android/i.test(p)?null:(/Mac/i.test(p)?"Mac":(/Linux|X11/i.test(p)?"Linux":null)));
var dl=document.getElementById('dl'),oth=document.getElementById('others'),h=os?"Otras plataformas:":"Descargar para:";
if(os){dl.href=L[os];document.getElementById('dlt').textContent="Descargar para "+os;dl.style.display="inline-flex"}
for(var k in L){if(k!==os)h+=' <a href="'+L[k]+'">'+k+'</a>'}
oth.innerHTML=h;

// Aparición gradual al hacer scroll
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('v');io.unobserve(e.target)}})},{threshold:.12});
document.querySelectorAll('.rv').forEach(function(el,i){el.style.transitionDelay=(i%4)*90+'ms';io.observe(el)});

// Capturas: se ven en grande sin salir de la página (Esc o un clic para cerrar)
var visor=document.getElementById('visor'),vimg=visor.querySelector('img');
document.querySelectorAll('.captura a').forEach(function(a){a.addEventListener('click',function(e){
  e.preventDefault();vimg.src=a.href;vimg.alt=a.querySelector('img').alt;visor.hidden=false;document.body.style.overflow='hidden'})});
function cerrarVisor(){visor.hidden=true;vimg.src='';document.body.style.overflow=''}
visor.addEventListener('click',cerrarVisor);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!visor.hidden)cerrarVisor()});
