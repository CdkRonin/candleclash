// CATÁLOGO DE OBJETOS (T1, 2026-12-31). Une sprites-inventario/ por
// manifest.json. Solo muestra: no hay cantidades, RNG ni mejora en el
// cliente (eso lo valida el servidor). Solo números aprobados del doc
// 02; lo propuesto va marcado. El manifiesto y las imágenes se piden
// al abrir, de a CAT_PAGINA, para no castigar el Galaxy A05.
const CAT_PAGINA=24;
const CAT_TABS=[['todo','Todo'],['armaduras','Armaduras'],['gema-atributo','Gemas de atributos'],
 ['gema-exp','Gemas EXP'],['material','Materiales'],['pergamino','Pergaminos'],
 ['consumible','Consumibles'],['crafteo','Crafteo']];
const CAT_RAREZAS=['cobre','bronce','plata','oro','diamante','legendario'];
// Mejora +1..+15: éxito base (aprobado)
const CAT_EXITO=[100,95,90,85,80,75,70,65,60,55,50,45,40,35,30];
// Pergaminos: puntos extra y precio en $TICK
const CAT_PERG={cobre:[2,1],bronce:[4,3],plata:[6,7],oro:[9,15],
 diamante:[13,35],legendario:[18,80]};
// Atributo por pieza: PROPUESTO (usado en los sprites)
const CAT_ATRIB={casco:'Vida',pechera:'Defensa',hombreras:'Ataque',
 guantes:'Crítico',botas:'Velocidad / esquiva',collar:'Energía / habilidad',
 brazalete:'Mitad ataque, mitad defensa'};
const cat={items:null,cargando:false,tab:'armaduras',rareza:'',grupo:'',
 texto:'',n:CAT_PAGINA,nivel:1,perg:''};
const catMayus=t=>t?t.charAt(0).toUpperCase()+t.slice(1):'';
function catRaza(id){const r=INV_RACES.find(x=>x[1]===id);
 return r?r[0]:catMayus(id);}
function catPieza(id){const p=INV_PIECES.find(x=>x[0]===id);
 return p?p[1]:catMayus(id);}
function catNombre(x){
 if(x.tipo==='material')return catMayus(x.material)+' · '+catRaza(x.raza);
 if(x.tipo==='gema-exp')return 'Gema EXP · '+catRaza(x.raza);
 if(x.tipo==='gema-atributo')return 'Gema · '+catPieza(x.pieza);
 if(x.tipo==='pergamino-probabilidad')return 'Pergamino de probabilidad';
 if(x.tipo==='pergamino-fusion-segura')return 'Pergamino de fusión segura';
 if(x.tipo==='consumible')return 'Consumible';
 return x.nombre;}
// Armaduras: las 13 piezas; hoy solo hay icono del set Elfo Legendario.
function catArmaduras(){const set=INV_ICONS['elfo-legendario'];
 return INV_PIECES.map(p=>({id:'armadura-elfo-'+p[0]+'-legendario',
  tipo:'armaduras',pieza:p[0],raza:'elfo',rareza:'legendario',
  nombre:p[1],ruta:set[p[0]]}));}
const catPlano=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
// Objetos del inventario (los iconos de HUD del manifiesto quedan fuera).
const catEsObjeto=x=>x.tipo.startsWith('pergamino-')||
 CAT_TABS.some(t=>t[0]===x.tipo);
function catLista(){
 const items=cat.items||[];
 // Crafteo: solo muestra los 4 materiales; receta y validación en servidor.
 if(cat.tab==='crafteo')return items.filter(x=>x.tipo==='material'&&
  x.raza===(cat.grupo||'elfo')&&x.rareza===(cat.rareza||'cobre'));
 const base=cat.tab==='armaduras'?catArmaduras():
  cat.tab==='todo'?catArmaduras().concat(items.filter(catEsObjeto)):
  items.filter(x=>x.tipo===cat.tab||
   (cat.tab==='pergamino'&&x.tipo.startsWith('pergamino-')));
 return base.filter(x=>(cat.tab==='armaduras'||!cat.rareza||x.rareza===cat.rareza)&&
  (!cat.grupo||(x.raza||x.pieza)===cat.grupo)&&
  (!cat.texto||catPlano(catNombre(x)).includes(catPlano(cat.texto))));}
function catOpciones(sel,primera,lista,actual){
 sel.innerHTML='';[['',primera]].concat(lista).forEach(([v,t])=>{
  const o=document.createElement('option');o.value=v;o.textContent=t;
  sel.appendChild(o);});
 sel.value=actual;}
function catPintar(){
 const ov=document.getElementById('cat-ov');if(!ov)return;
 ov.querySelectorAll('#cat-tabs button').forEach(b=>{
  const on=b.dataset.tab===cat.tab;
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
 const g=document.getElementById('cat-grupo');
 const crafteo=cat.tab==='crafteo';
 if(crafteo){cat.grupo=cat.grupo||'elfo';cat.rareza=cat.rareza||'cobre';}
 const porRaza=crafteo||cat.tab==='material'||cat.tab==='gema-exp';
 const porPieza=cat.tab==='gema-atributo';
 g.style.display=porRaza||porPieza?'':'none';
 if(porRaza)catOpciones(g,'Todas las razas',INV_RACES.map(r=>[r[1],r[0]]),cat.grupo);
 if(porPieza)catOpciones(g,'Todas las piezas',INV_PIECES.map(p=>[p[0],p[1]]),cat.grupo);
 document.getElementById('cat-rareza').style.display=
  cat.tab==='armaduras'?'none':'';
 document.getElementById('cat-rareza').value=cat.rareza;
 document.getElementById('cat-buscar').style.display=crafteo?'none':'';
 document.getElementById('cat-craft').style.display=crafteo?'':'none';
 const lista=catLista(),grid=document.getElementById('cat-grid');
 grid.innerHTML='';
 lista.slice(0,cat.n).forEach(x=>{
  const c=document.createElement('button');c.className='cat-celda';
  const img=document.createElement('img');
  img.loading='lazy';img.decoding='async';img.alt='';img.src='/'+x.ruta;
  const b=document.createElement('b');b.textContent=catNombre(x);
  const s=document.createElement('small');
  s.textContent=x.rareza?catMayus(x.rareza):'Especial';
  c.append(img,b,s);c.onclick=()=>catDetalle(x);grid.appendChild(c);});
 document.getElementById('cat-mas').style.display=
  lista.length>cat.n?'':'none';
 document.getElementById('cat-info').textContent=
  cat.tab!=='armaduras'&&!cat.items?
   (cat.cargando?'Cargando…':'No se pudo cargar. Toca la pestaña otra vez.'):
  cat.tab==='armaduras'?'13 piezas · iconos disponibles: Elfo Legendario':
  crafteo?'4 materiales · receta secreta, la valida el servidor':
  lista.length+' objetos · catálogo (todavía no son tuyos)';}
function catCargar(){
 if(cat.items||cat.cargando)return;cat.cargando=true;
 fetch('/sprites-inventario/manifest.json')
  .then(r=>{if(!r.ok)throw new Error(r.status);return r.json();})
  .then(j=>{cat.items=j.sprites;})
  .catch(()=>{})
  .then(()=>{cat.cargando=false;catPintar();});}
function catTab(t){
 if(cat.tab==='crafteo'&&t!=='crafteo')cat.rareza='';
 cat.tab=t;cat.grupo='';cat.texto='';cat.n=CAT_PAGINA;
 document.getElementById('cat-buscar').value='';
 document.getElementById('cat-det').style.display='none';
 catCargar();catPintar();
 document.getElementById('cat-body').scrollTop=0;}
function catTexto(x){
 if(x.tipo==='material')return 'Material de crafteo de '+catRaza(x.raza)+
  '. Cae en arena. La receta es secreta.';
 if(x.tipo==='gema-exp')return 'EXP para armaduras de '+catRaza(x.raza)+
  '. Solo se combina con la misma raza y rareza: 3 → 1 superior (cuesta $TICK). No se comercia.';
 if(x.tipo==='gema-atributo'){
  const pct=CAT_RAREZAS.indexOf(x.rareza)+1,a=CAT_ATRIB[x.pieza];
  return '+'+pct+' % sobre el atributo de la pieza '+catPieza(x.pieza)+
   (a?' (propuesto: '+a+')':' (atributo por definir)')+
   '. 3 iguales → 1 superior (cuesta $TICK). No se comercia.'+
   (x.rareza==='legendario'?' No cae: se combina o se compra (239 $TICK).':'');}
 if(x.tipo==='pergamino-probabilidad'){const p=CAT_PERG[x.rareza];
  return 'Suma +'+p[0]+' puntos a la probabilidad de mejora. Precio: '+p[1]+
   ' $TICK. No se comercia.';}
 if(x.tipo==='pergamino-fusion-segura')
  return 'Garantiza combinar gema Diamante a Legendario. Precio por definir.';
 if(x.tipo==='consumible')
  return 'Universal para todas las razas. Efecto y precio por definir.';
 return '';}
function catDetalle(x){
 const d=document.getElementById('cat-det');d.style.display='flex';
 document.getElementById('cat-det-img').src='/'+x.ruta;
 document.getElementById('cat-det-img').alt=catNombre(x);
 document.getElementById('cat-det-nom').textContent=catNombre(x)+
  (x.rareza?' · '+catMayus(x.rareza):'');
 document.getElementById('cat-det-txt').textContent=
  x.tipo==='armaduras'?'Mejora +1 a +15: sube al llenar la barra de EXP.':catTexto(x);
 document.getElementById('cat-mejora').style.display=
  x.tipo==='armaduras'?'':'none';
 if(x.tipo==='armaduras'){cat.nivel=1;cat.perg='';
  document.getElementById('cat-perg').value='';catMejora(0);}}
function catMejora(paso){
 cat.nivel=Math.max(1,Math.min(15,cat.nivel+paso));
 const base=CAT_EXITO[cat.nivel-1],p=CAT_PERG[cat.perg];
 const total=Math.min(100,base+(p?p[0]:0));
 document.getElementById('cat-nivel').textContent='+'+cat.nivel;
 document.getElementById('cat-prob').textContent=total+' % de éxito'+
  (p?' ('+base+' + '+p[0]+', '+p[1]+' $TICK)':'');
 document.getElementById('cat-fallo').textContent=
  cat.nivel===15?'Si falla: baja 2 niveles.':
  cat.nivel>=10?'Si falla: puede bajar 1 o 2 niveles.':'';}
function catCerrar(){const ov=document.getElementById('cat-ov');
 if(!ov)return;ov.style.display='none';
 const b=document.getElementById('cat-abrir');if(b)b.focus();}
// Escape: primero cierra el detalle, luego el catálogo.
function catTecla(e){
 if(e.key!=='Escape')return;
 const d=document.getElementById('cat-det');
 if(d.style.display==='flex')d.style.display='none';else catCerrar();}
function catAbrir(){
 const vista=document.getElementById('view-inventory');if(!vista)return;
 let ov=document.getElementById('cat-ov');
 if(!ov){
  ov=document.createElement('div');ov.id='cat-ov';
  ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Objetos');
  ov.onkeydown=catTecla;
  ov.innerHTML='<div id="cat-head"><div id="cat-tabs"></div><button id="cat-x" aria-label="Cerrar">✕</button></div>'+
   '<div id="cat-filtros"><input id="cat-buscar" type="search" placeholder="Buscar" aria-label="Buscar"><select id="cat-grupo"></select><select id="cat-rareza"></select><span id="cat-info"></span></div>'+
   '<div id="cat-body"><div id="cat-grid"></div><button id="cat-mas">Ver más</button><button id="cat-craft" disabled>Craftear · falta servidor</button></div>'+
   '<div id="cat-det"><button id="cat-det-x">← Volver</button><img id="cat-det-img" alt="">'+
   '<div id="cat-det-info"><h4 id="cat-det-nom"></h4><p id="cat-det-txt"></p>'+
   '<div id="cat-mejora"><div class="cat-niv"><button id="cat-menos">−</button><b id="cat-nivel"></b><button id="cat-mas-niv">+</button></div>'+
   '<select id="cat-perg"></select><p id="cat-prob"></p><p id="cat-fallo"></p>'+
   '<p class="cat-nota">Solo consulta: la mejora se activará cuando la valide el servidor.</p></div></div></div>';
  vista.appendChild(ov);
  const $=id=>document.getElementById(id);
  CAT_TABS.forEach(([id,t])=>{const b=document.createElement('button');
   b.dataset.tab=id;b.textContent=t;b.onclick=()=>catTab(id);
   $('cat-tabs').appendChild(b);});
  const rarezas=CAT_RAREZAS.map(r=>[r,catMayus(r)]);
  catOpciones($('cat-rareza'),'Todas las rarezas',rarezas,'');
  catOpciones($('cat-perg'),'Sin pergamino',
   CAT_RAREZAS.map(r=>[r,'Pergamino '+catMayus(r)]),'');
  $('cat-rareza').onchange=e=>{cat.rareza=e.target.value;cat.n=CAT_PAGINA;catPintar();};
  $('cat-buscar').oninput=e=>{cat.texto=e.target.value;cat.n=CAT_PAGINA;catPintar();};
  $('cat-grupo').onchange=e=>{cat.grupo=e.target.value;cat.n=CAT_PAGINA;catPintar();};
  $('cat-perg').onchange=e=>{cat.perg=e.target.value;catMejora(0);};
  $('cat-mas').onclick=()=>{cat.n+=CAT_PAGINA;catPintar();};
  $('cat-menos').onclick=()=>catMejora(-1);
  $('cat-mas-niv').onclick=()=>catMejora(1);
  $('cat-x').onclick=catCerrar;
  $('cat-det-x').onclick=()=>{$('cat-det').style.display='none';};}
 ov.style.display='flex';catCargar();catPintar();
 document.getElementById('cat-x').focus();}
