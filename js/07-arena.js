// =============================================
// ARENA — ORGANIZADOR
// =============================================
// Ordenar y filtrar a los gladiadores de la arena. Por defecto, el
// mejor primero (poder ↓): el nivel manda (×1000) y los stats desempatan.
let arenaSort='power', arenaFilterRace='all', arenaFilterRarity='all', arenaFilterLineage='all';
function powerOf(nft){
  const s=getStats(nft);
  return nft.level*1000 + (s.hp||0)+(s.atq||0)+(s.def||0)+(s.vel||0);
}
function applyArenaOrganizer(list){
  const out=list.filter(n=>(arenaFilterRace==='all'||n.race===arenaFilterRace)
    &&(arenaFilterRarity==='all'||n.rarity===arenaFilterRarity)
    &&(arenaFilterLineage==='all'||n.lineage===arenaFilterLineage));
  const s=getStats;
  if(arenaSort==='power') out.sort((a,b)=>powerOf(b)-powerOf(a));
  else if(arenaSort==='level') out.sort((a,b)=>b.level-a.level||powerOf(b)-powerOf(a));
  else if(arenaSort==='hp') out.sort((a,b)=>(s(b).hp||0)-(s(a).hp||0));
  else if(arenaSort==='atq') out.sort((a,b)=>(s(b).atq||0)-(s(a).atq||0));
  else if(arenaSort==='race') out.sort((a,b)=>a.race.localeCompare(b.race,'es'));
  return out;
}
function setArenaSort(v){ arenaSort=v; renderArenaSelect(); }
function setArenaFilter(k,v){
  if(k==='race') arenaFilterRace=v;
  else if(k==='rarity') arenaFilterRarity=v;
  else if(k==='lineage') arenaFilterLineage=v;
  renderArenaSelect();
}
function fillArenaControls(){
  const fill=(id, values)=>{
    const el=document.getElementById(id); if(!el||el.options.length>1) return;
    values.forEach(v=>{ const o=document.createElement('option'); o.value=v; o.textContent=v; el.appendChild(o); });
  };
  fill('arena-filter-race', RACES);
  fill('arena-filter-rarity', RARITY_ORDER);
  fill('arena-filter-lineage', LINEAGE_KEYS);
}
// Reintenta cargar los gladiadores reales (si la primera carga falló,
// p. ej. con el backend dormido, la arena se quedaba vacía).
async function retryLoadMyGladiators(){
  try { await loadMyGladiators(); }
  catch(e){ alert('No se pudo cargar tus gladiadores: '+e.message); }
  renderArenaSelect();
}
function renderArenaSelect() {
  ['arena-select','arena-battle','arena-result','arena-preview'].forEach((id,i)=>
    document.getElementById(id)?.classList[i===0?'remove':'add']('hidden'));
  if(!apiToken) energyState=guestEnergyState(); // invitado: regenerar en local
  fillArenaControls();
  updateFightButton(); // habilita solo con luchador elegido Y energía > 0
  loadColiseum(); // refresca la tarjeta del coliseo (solo con sesión)
  // Sin caja (sesión + has_box false confirmado por el servidor): se
  // muestra la invitación a comprar una caja; el resto sigue usable.
  const nb=document.getElementById('no-box-banner');
  if(nb) nb.classList.toggle('hidden', !(apiToken && PLAYER.hasBox===false));
  renderSquadPanel();
  // Con sesión, la arena SOLO lista gladiadores REALES (del servidor).
  // Los de las cajas simuladas no pelean batallas reales ni gastan
  // energía: antes se mezclaban con los reales y pelear con uno de
  // ellos era gratis, por eso la energía nunca bajaba de 10.
  const realCount = apiToken ? inventory.filter(n=>n.fromApi).length : 0;
  const base = apiToken ? inventory.filter(n=>n.fromApi) : inventory;
  const list = applyArenaOrganizer(base);
  // Conservar la selección si el gladiador sigue en la lista: antes se
  // perdía al re-renderizar y no había marca visual de selección.
  if(selectedFighter && !list.some(n=>n.id===selectedFighter.id)) selectedFighter=null;
  const countEl=document.getElementById('arena-count');
  if(countEl) countEl.textContent = apiToken
    ? `${list.length} de ${realCount} gladiadores reales`
    : `${list.length} gladiadores (demo)`;
  const grid=document.getElementById('arena-fighter-grid');
  if(apiToken && realCount===0){
    grid.innerHTML=`<div class="col-span-2 bg-panel border border-gray-800 rounded-xl p-4 text-center">
      <p class="text-sm font-bold mb-1">Sin gladiadores reales todavía</p>
      <p class="text-xs text-muted mb-3">Recluta uno gratis en Barracas, o reintenta cargar si acabas de entrar.</p>
      <button onclick="retryLoadMyGladiators()" class="bg-bull text-black font-bold py-2 px-4 rounded-lg text-xs">REINTENTAR CARGAR</button>
    </div>`;
    updateArenaSelectedLabel();
    return;
  }
  grid.innerHTML=list.length===0
    ? '<p class="col-span-2 text-muted text-sm text-center py-6">Ningún gladiador coincide con los filtros</p>'
    : list.map(nft=>{
    const rr=RARITIES[nft.rarity]||RARITIES.Cobre;
    const s=getStats(nft);
    const sel=selectedFighter&&selectedFighter.id===nft.id;
    // En modo "Con entrada" la tarjeta marca su puesto en el
    // escuadrón; los que no llegan a Nv 10 (o son demo) se atenúan.
    const sqIdx=(battleMode==='paid'&&apiToken)?squadIds.indexOf(nft.id):-1;
    const sqDim=(battleMode==='paid'&&apiToken)&&(!nft.fromApi||nft.level<10);
    // Tarjeta: animación parado en guardia/idle del rig nuevo
    // (card-idle), también al seleccionar. Yordi 2026-12-12:
    // nada de foto del golpe.
    return `<div id="arena-card-${nft.id}" onclick="selectFighter(${nft.id})" class="bg-panel border-2 rounded-xl overflow-hidden cursor-pointer hover:scale-[1.03] transition-transform relative ${sqDim?'opacity-50':''}" style="border-color:${sel?'#00C853':sqIdx>=0?'#FFD700':rr.color};${sel?'box-shadow:0 0 15px rgba(0,200,83,.5);':sqIdx>=0?'box-shadow:0 0 15px rgba(255,215,0,.5);':''}">
      ${sel?'<div class="absolute top-1 left-1 z-10 bg-bull text-black text-[8px] font-bold px-1.5 py-0.5 rounded">✓ SELECCIONADO</div>':''}
      ${sqIdx>=0?`<div class="absolute top-1 right-1 z-10 bg-tick text-black text-[8px] font-bold px-1.5 py-0.5 rounded">ESCUADRÓN ${sqIdx+1}</div>`:''}
      <video class="nft-img cc-card-video" src="assets-3d/card-idle/${raceVideo(nft.race)}.mp4" muted autoplay loop playsinline preload="metadata" onerror="this.remove()"></video>
      <img src="${raceImg(nft.race)}" class="nft-img" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%231E2329%22/><text y=%2250%25%22 x=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2228%22>⚔️</text></svg>'"/>
      <div class="p-1.5 text-center cc-card-body-sm"><p class="text-[10px] font-bold">${escHtml(gladiatorName(nft))}</p>
      <p class="text-[9px] font-mono text-muted">${nft.race} · Lv${nft.level} · ${nft.rarity}</p>
      <p class="text-[9px] font-mono text-bear">ATQ ${s.atq.toLocaleString()}</p></div>
    </div>`;
  }).join('');
  updateArenaSelectedLabel();
}
function updateArenaSelectedLabel(){
  const el=document.getElementById('arena-selected-label'); if(!el) return;
  if(battleMode==='paid' && apiToken){
    const ms=squadMembers();
    el.textContent = ms.length===0
      ? 'Elige 3 gladiadores Nv 10+ para tu escuadrón'
      : `Escuadrón (${ms.length}/3): ${ms.map(n=>gladiatorName(n)+' Lv'+n.level).join(' · ')}`;
    return;
  }
  el.textContent = selectedFighter
    ? `Luchador: ${gladiatorName(selectedFighter)} · ${selectedFighter.rarity} · Lv${selectedFighter.level}`
    : 'Elige un gladiador para pelear';
}
function selectFighter(id) {
  // En modo "Con entrada" el toque arma el escuadrón (3 · Nv 10+);
  // en los demás modos sigue siendo selección única.
  if(battleMode==='paid' && apiToken){ toggleSquadMember(id); return; }
  selectedFighter=inventory.find(n=>n.id===id);
  renderArenaSelect(); // re-renderiza para pintar la marca de selección
}
// Rival de poder SIMILAR al jugador: antes el rival era nivel ±5 con
// rareza al azar (máx. Plata), lo que daba 12016 HP contra 3831 HP.
// Ahora se prueban hasta 40 candidatos y se queda el de poder más
// cercano; si uno cae en ±30%, se toma ese. El servidor hace lo mismo
// (services/battle_service.py).
function generateOpponent(player){
  const pPower=powerOf(player);
  let best=null, bestGap=Infinity;
  for(let i=0;i<40;i++){
    const oppRace=RACES.filter(r=>r!==player.race)[Math.floor(Math.random()*(RACES.length-1))];
    const oppLineage=LINEAGE_KEYS[Math.floor(Math.random()*LINEAGE_KEYS.length)];
    const rarities=['Cobre','Cobre','Bronce','Bronce','Plata','Plata','Oro'];
    const oppRarity=rarities[Math.floor(Math.random()*rarities.length)];
    // Invitado: el rival siempre es nivel 1 (con sesión el servidor lo calibra).
    const oppLevel=!apiToken?1:Math.max(1,Math.min(MAX_LEVEL, player.level+Math.floor(Math.random()*11)-5));
    const opp={id:999,race:oppRace,lineage:oppLineage,rarity:oppRarity,level:oppLevel,
      xp:0,rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30};
    const gap=Math.abs(powerOf(opp)-pPower)/pPower;
    if(gap<bestGap){best=opp;bestGap=gap;}
    if(gap<=0.30) break;
  }
  return best;
}
let previewOpponentNft=null;
const FALLBACK_IMG="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%231E2329%22/><text y=%2250%25%22 x=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2228%22>⚔️</text></svg>";
// Vista previa del rival: se muestra ANTES de gastar energía, con su
// nivel y poder. Si no gusta, "OTRO RIVAL" genera uno nuevo.
function previewOpponent(){
  if(!selectedFighter) return;
  previewOpponentNft=generateOpponent(selectedFighter);
  const opp=previewOpponentNft, s=getStats(opp);
  const rr=RARITIES[opp.rarity]||RARITIES.Cobre;
  document.getElementById('preview-card').innerHTML=`
    <div class="bg-panel border-2 rounded-xl overflow-hidden" style="border-color:${rr.color};position:relative">
      <video class="nft-img cc-card-video" src="assets-3d/card-idle/${raceVideo(opp.race)}.mp4" muted autoplay loop playsinline preload="metadata" onerror="this.remove()"></video>
      <img src="${raceImg(opp.race)}" class="nft-img" onerror="this.src='${FALLBACK_IMG}'"/>
      <div class="p-3 text-center cc-card-body-lg">
        <p class="font-bold">${opp.race} · <span style="color:${rr.color}">${opp.rarity}</span></p>
        <p class="text-[11px] text-muted font-mono">${opp.lineage} · Lv${opp.level}</p>
        <p class="text-[11px] font-mono mt-1">HP ${s.hp.toLocaleString()} · ATQ ${s.atq.toLocaleString()}</p>
      </div>
    </div>`;
  document.getElementById('preview-power').textContent=
    `Tu poder: ${powerOf(selectedFighter).toLocaleString()} · Rival: ${powerOf(opp).toLocaleString()} (similar)`;
  document.getElementById('arena-select').classList.add('hidden');
  document.getElementById('arena-preview').classList.remove('hidden');
}
function rerollOpponent(){ previewOpponent(); }
function cancelPreview(){
  document.getElementById('arena-preview').classList.add('hidden');
  document.getElementById('arena-select').classList.remove('hidden');
}
function confirmBattle(){ runDemoBattle(previewOpponentNft); }
// Modo de batalla: 'auto' (el servidor simula todo), 'duel' (por
// turnos, eliges la acción en cada ronda) o 'paid' (duelo táctico con
// entrada de 10 $TICK: ganas 18, el empate te devuelve la entrada).
// Los tácticos necesitan sesión: viven en el servidor, ronda a ronda.
let battleMode='auto';
function setBattleMode(m){
  if((m==='duel'||m==='paid') && !apiToken){
    alert('El duelo táctico necesita sesión: inicia sesión con MetaMask para jugar por turnos.');
    return;
  }
  battleMode=m;
  [['mode-auto','auto'],['mode-duel','duel'],['mode-paid','paid'],['mode-free','free']].forEach(([id,mode])=>{
    const b=document.getElementById(id);
    if(b){ b.classList.toggle('tab-active-bull', m===mode); b.classList.toggle('text-muted', m!==mode); }
  });
  const note=document.getElementById('mode-note');
  if(note) note.textContent = m==='duel'
    ? 'Duelo táctico: eliges Atacar, Habilidad o Defender en cada ronda. 1 energía.'
    : m==='paid'
    ? 'Duelo por TICK: pagas 10 $TICK y peleas con un escuadrón de 3 gladiadores Nv 10+. Ganas 18 $TICK, el empate te devuelve la entrada. 1 energía.'
    : m==='free'
    ? 'Combate libre: te mueves y pegas cuando quieras, sin rondas ni esperar al rival. Solo en la demo, sin recompensa. 1 energía.'
    : 'La batalla automática se simula sola en el servidor.';
  renderSquadPanel();
  updateFightButton();
}
function startBattle() {
  // Duelo con entrada: se pelea con el escuadrón (3 · Nv 10+); el
  // primer miembro del escuadrón es el que se muestra en la escena.
  if(battleMode==='paid' && apiToken){
    if(!squadReady()){ alert('Elige 3 gladiadores Nv 10+ para el escuadrón.'); return; }
    if(!selectedFighter) selectedFighter=squadMembers()[0];
  }
  if(!selectedFighter) return;
  if(typeof ccEsPruebaDefinitiva==='function' && ccEsPruebaDefinitiva()){ energyState={energy:ENERGY_MAX,nextInMin:0}; updateHeader(); updateFightButton(); }
  if(energyState.energy<1){ alert('Sin energía. Próxima energía en '+Math.max(1,energyState.nextInMin||0)+' min.'); return; }
  // Con sesión, un gladiador de demostración (de una caja simulada) no
  // puede pelear: su batalla simulada no gastaba energía de ningún
  // lado, por eso la energía se quedaba en 10. La arena ya solo lista
  // reales; esto es el seguro por si llega uno por otro camino.
  if(apiToken && !selectedFighter.fromApi){
    alert('Ese gladiador es de demostración (de una caja simulada) y no puede pelear batallas reales. Elige uno de tus gladiadores reales.');
    return;
  }
  // Gladiador real: la batalla se simula en el servidor.
  // Combate libre (demo, paso 0): siempre contra la IA, sin servidor
  // ni recompensa, con sesión o sin ella — va por la demo.
  if (battleMode === 'free') { previewOpponent(); return; }
  if(selectedFighter.fromApi && apiToken) { if(battleMode==='duel'){ startDuelReal(false); return; } if(battleMode==='paid'){ startDuelReal(true); return; } startBattleReal(); return; }
  // Invitado (demo): primero se muestra el rival para confirmar.
  previewOpponent();
}
function runDemoBattle(opp) {
  if(!opp){ cancelPreview(); return; }
  // La energía se gasta al CONFIRMAR la pelea, no al ver el rival.
  energyState=guestConsumeEnergy(); updateHeader(); updateFightButton();
  battleResultApplied=false;
  document.getElementById('arena-preview').classList.add('hidden');
  const s1=getStats(selectedFighter), s2=getStats(opp);
  battleState={p1:{...selectedFighter,curHp:s1.hp,maxHp:s1.hp,stats:s1,cd:0,block_next:false,reduce_next:false},
               p2:{...opp,curHp:s2.hp,maxHp:s2.hp,stats:s2,cd:0,block_next:false,reduce_next:false},round:0,done:false,step:0,firstP1:true};
  document.getElementById('battle-p1-art').innerHTML=buildFighterArt(selectedFighter.race,'p1');
  document.getElementById('battle-p2-art').innerHTML=buildFighterArt(opp.race,'p2');
  preloadFighterSprites(selectedFighter.race); preloadFighterSprites(opp.race);
  document.getElementById('p1-name').textContent=gladiatorName(selectedFighter);
  document.getElementById('p2-name').textContent=gladiatorName(opp);
  document.getElementById('p1-hp').textContent=s1.hp.toLocaleString();
  document.getElementById('p2-hp').textContent=s2.hp.toLocaleString();
  document.getElementById('p1-bar').style.width='100%';
  document.getElementById('p2-bar').style.width='100%';
  document.getElementById('battle-log').innerHTML='';
  document.getElementById('battle-round').textContent='RONDA 1';
  document.getElementById('battle-status').textContent=`⚔ ¡Que comience! Rival: ${gladiatorName(opp)} · ${opp.rarity} Lv${opp.level}`;
  document.getElementById('arena-select').classList.add('hidden');
  document.getElementById('arena-battle').classList.remove('hidden');
  stageReset();
  document.getElementById('p1-stage-name').textContent=gladiatorName(selectedFighter);
  document.getElementById('p2-stage-name').textContent=gladiatorName(opp);
  serverBattle=null; // una batalla demo nueva invalida la real anterior
  if(battleTimer) clearTimeout(battleTimer);
  // Pausa de presentación: que se vean los dos gladiadores y el
  // "¡Que comience!" antes del primer golpe.
  // Batalla DEMO en 3D: si las dos razas tienen modelo 3D, la pelea
  // se ve en la arena 3D (la simulación local se espeja golpe a
  // golpe en battleAtk). Sin modelo 3D, o si el 3D falla al cargar,
  // NO hay pelea en 2D: aviso con REINTENTAR (f3dRealFail).
  if(f3dBothHaveModels(selectedFighter.race, opp.race)){
    // Combate libre: mismo escenario 3D, pero el jugador pelea en
    // tiempo real contra la IA (f3dFreeStart) en vez de reproducir
    // la simulación local ronda a ronda.
    if (battleMode === 'free') {
      f3dStartRealBattle({kind:'free', p1Race:selectedFighter.race, p2Race:opp.race,
        p1Name:gladiatorName(selectedFighter), p2Name:gladiatorName(opp), p1Sub:selectedFighter.race+' · '+selectedFighter.rarity, p2Sub:opp.race+' · '+opp.rarity, p1Max:Math.round(s1.hp*F3D_FREE_HP_MUL), p2Max:Math.round(s2.hp*F3D_FREE_HP_MUL)},
        function(){ if (f3dRealActive() && f3dReal.kind === 'free' && f3dReal.ready) f3dFreeStart(); });
    } else {
      f3dStartRealBattle({kind:'demo', p1Race:selectedFighter.race, p2Race:opp.race,
        p1Name:gladiatorName(selectedFighter), p2Name:gladiatorName(opp), p1Sub:selectedFighter.race+' · '+selectedFighter.rarity, p2Sub:opp.race+' · '+opp.rarity, p1Max:s1.hp, p2Max:s2.hp},
        function(){ battleTimer=setTimeout(autoBattleLoop,600); });
    }
  } else {
    f3dReal=null; // sin batalla 3D activa: no espejar a una escena vieja
    f3dShowRetry('Esta raza aún no tiene modelo 3D.');
  }
}
// La batalla demo se reproduce ATAQUE a ATAQUE (~0,5 s por golpe
// normal en 3D), no ronda a ronda: antes los dos golpes de una
// ronda caían a la vez y una pelea de 3 rondas duraba 5 s sin dar
// tiempo a ver nada.
function autoBattleLoop() {
  if(!battleState) return;
  // En 3D (demo), esperar a que termine el golpe anterior (o a que
  // el atacante llegue al alcance) antes del siguiente ataque o del
  // resultado: cada golpe se ve completo. En 2D el retraso es 0.
  const wait = f3dReplayDelay();
  if (wait > 0) { battleTimer = setTimeout(autoBattleLoop, wait); return; }
  if(battleState.done){setTimeout(showBattleResult,1500);return;}
  battleAttackStep();
  // El resultado lo programa el bucle cuando battleState.done y la
  // repetición ya se vació (ver arriba): si se programara aquí a
  // plazo fijo (1500 ms), el KO podía salir antes que el golpe
  // mortal cuando este iba en espera (caminando) o el teléfono iba
  // lento. En 2D el retraso es 0 y el resultado sale igual.
  battleTimer=setTimeout(autoBattleLoop, f3dReal ? 120 : 700);
}
function skipBattle() {
  // Batalla real en curso: el salto lo maneja skipServerBattle (el
  // guard battleResultApplied sigue mandando).
  if(serverBattle && !serverBattle.done){ skipServerBattle(); return; }
  if(battleTimer) clearTimeout(battleTimer);
  if(!battleState) return;
  stageSkip=true; stageClearFloats();
  while(!battleState.done&&battleState.round<25) battleNextStep();
  stageSkip=false;
  showBattleResult();
}
// Un ataque dentro de una ronda demo (con su habilidad si toca).
// Antes era un closure dentro de battleNextStep; ahora es función
// propia para poder reproducir la batalla ataque a ataque (un tick
// ~1 s por ataque) en vez de ronda a ronda. battleNextStep sigue
// existiendo para SALTAR (ronda completa de una vez).
function battleAtk(att,def,isP1,allowAbility=true){
  const log=document.getElementById('battle-log');
  const arena=document.getElementById('arena-battle');
    let forceCrit=false, dmgMult=1, extra=false;
    // Habilidad de la raza (tabla espejo RACE_ABILITIES): se dispara
    // sola al atacar si el enfriamiento está listo. En batallas reales
    // manda el servidor; aquí es solo la demo de invitado.
    if(allowAbility && att.cd===0){
      const ab=RACE_ABILITIES[att.race]||RACE_ABILITIES['Humano'];
      att.cd=ab.cooldown;
      const entry={round:battleState.round,type:'ability',attacker:att.race,
        ability:ab.nombre,ability_id:ab.id,effect:ab.kind,value:ab.value};
      if(ab.kind==='heal'){
        const amount=Math.min(Math.floor(att.maxHp*ab.value),att.maxHp-att.curHp);
        att.curHp+=amount; entry.healed=amount;
        document.getElementById(isP1?'p1-hp':'p2-hp').textContent=att.curHp.toLocaleString();
        document.getElementById(isP1?'p1-bar':'p2-bar').style.width=Math.round(att.curHp/att.maxHp*100)+'%';
      }
      else if(ab.kind==='block') att.block_next=true;
      else if(ab.kind==='reduce') att.reduce_next=true;
      else if(ab.kind==='crit') forceCrit=true;
      else if(ab.kind==='damage_mult') dmgMult=ab.value;
      else if(ab.kind==='extra_attack') extra=true;
      const ae=document.createElement('div'); ae.className='log-entry';
      ae.innerHTML=formatServerLogLine(entry, isP1);
      log.appendChild(ae); log.scrollTop=log.scrollHeight;
      // Escena: destello de habilidad + pose según el efecto (cura: se
      // agacha y brilla verde; bloqueo/reducción: guardia).
      stageAbility(isP1?'p1':'p2', ab.nombre, ab.kind==='heal');
      if(ab.kind==='heal' && entry.healed>0){ fighterPose(isP1?'p1':'p2','f-heal',900); stageFloat(isP1?'p1':'p2', '+'+entry.healed.toLocaleString()+' HP', 'dmg-heal'); }
      else if(ab.kind==='block'||ab.kind==='reduce') fighterPose(isP1?'p1':'p2','f-guard',900);
      // Espejo 3D de la habilidad (mismo formato que el log del
      // servidor): la demo se ve en la arena 3D. Sin 3D no hace nada.
      if(f3dRealActive() && f3dReal.kind==='demo') f3dApplyServerEntry({...entry, side:isP1?'p1':'p2'}, !stageSkip);
    }
    // El bloqueo por habilidad protege del próximo ataque (sin sorteo);
    // el sorteo actual de crítico/bloqueo se queda como está y la
    // habilidad se suma encima.
    const blocked=def.block_next||Math.random()<0.08;
    if(def.block_next) def.block_next=false;
    const crit=forceCrit||Math.random()<0.18;
    let dmg=Math.max(5,Math.round((att.stats.atq*(0.80+Math.random()*0.45))-(def.stats.def*0.55)));
    if(blocked) dmg=0;
    else {
      if(crit) dmg=Math.round(dmg*2.1);
      if(dmgMult!==1) dmg=Math.round(dmg*dmgMult);
      // La reducción por habilidad amortigua el próximo ataque (1−value).
      if(def.reduce_next){ def.reduce_next=false; const rv=(RACE_ABILITIES[def.race]||RACE_ABILITIES['Humano']).value||0; dmg=Math.max(1,Math.round(dmg*(1-rv))); }
    }
    def.curHp=Math.max(0,def.curHp-dmg);
    const pct=Math.round(def.curHp/def.maxHp*100);
    const e=document.createElement('div'); e.className='log-entry';
    // El log decía "Orco −2593 HP" y se leía como que el Orco PERDÍA
    // esa vida. En realidad era el daño que el Orco HACÍA al rival.
    // Ahora el formato es atacante → defensor: −X HP, sin ambigüedad.
    if(blocked) e.innerHTML=`<span class="${isP1?'text-bull':'text-bear'}">${att.race}</span> → <span class="${isP1?'text-bear':'text-bull'}">${def.race}</span> <span class="text-muted">🛡 BLOQUEADO</span>`;
    else if(crit){
      e.innerHTML=`<span class="${isP1?'text-bull':'text-bear'}">${att.race}</span> → <span class="${isP1?'text-bear':'text-bull'}">${def.race}</span> <span class="text-tick font-bold">💥 CRÍTICO −${dmg.toLocaleString()} HP</span>`;
      if(arena){arena.classList.add(isP1?'flash-red':'flash-green');setTimeout(()=>arena.classList.remove('flash-red','flash-green'),350);}
    } else {
      e.innerHTML=`<span class="${isP1?'text-bull':'text-bear'}">${att.race}</span> → <span class="${isP1?'text-bear':'text-bull'}">${def.race}</span> <span class="${isP1?'text-bear':'text-bull'}">−${dmg.toLocaleString()} HP</span>`;
    }
    log.appendChild(e); log.scrollTop=log.scrollHeight;
    if(isP1){document.getElementById('p2-hp').textContent=def.curHp.toLocaleString();document.getElementById('p2-bar').style.width=pct+'%';}
    else    {document.getElementById('p1-hp').textContent=def.curHp.toLocaleString();document.getElementById('p1-bar').style.width=pct+'%';}
    // Escena: movimiento del ataque (puño o patada, crítico con salto),
    // embestida, sacudida y número flotante del defensor. Bloqueo: el
    // defensor sube la guardia y no se sacude.
    stageLunge(isP1?'p1':'p2');
    if(blocked){ fighterPose(isP1?'p2':'p1','f-guard',520); stageFloat(isP1?'p2':'p1','🛡 BLOQUEADO','dmg-block'); }
    else {
      if(crit) fighterPose(isP1?'p1':'p2','f-crit',560);
      else fighterPose(isP1?'p1':'p2', fighterNextMove(isP1?'p1':'p2'), 520);
      stageShake(isP1?'p2':'p1');
      stageFloat(isP1?'p2':'p1',(crit?'💥 CRÍTICO −':'−')+dmg.toLocaleString()+' HP', crit?'dmg-crit':'dmg-normal');
    }
    // Espejo 3D del golpe (mismo formato que el log del servidor):
    // la demo se repite en la arena 3D con Puñetazo/Patada y
    // reacción al golpe. En SALTAR (stageSkip) solo números.
    if(f3dRealActive() && f3dReal.kind==='demo') f3dApplyServerEntry({round:battleState.round, type:blocked?'block':(crit?'crit':'normal'), side:isP1?'p1':'p2', attacker:att.race, damage:blocked?0:dmg}, !stageSkip);
    if(def.curHp<=0) stageKO(isP1?'p2':'p1');
    // Segundo golpe en la misma ronda (habilidad extra_attack): sin
    // volver a disparar la habilidad y sin crítico forzado.
    if(extra && def.curHp>0) return battleAtk(att,def,isP1,false);
    return def.curHp<=0;
}
// Empieza una ronda demo: contador, enfriamientos y orden por velocidad.
function battleRoundStart(){
  const {p1,p2}=battleState;
  battleState.round++;
  if(battleState.round>25){battleState.done=true;return;}
  document.getElementById('battle-round').textContent='RONDA '+battleState.round;
  // El enfriamiento de habilidad baja 1 al empezar cada ronda (igual
  // que el servidor): con cd 0 la habilidad se dispara al atacar y
  // cd pasa a ser su cooldown (rondas 1, 1+cooldown, ...).
  for(const s of [p1,p2]) if(s.cd>0) s.cd--;
  battleState.firstP1=p1.stats.vel>=p2.stats.vel;
  battleState.step=0;
}
// Uno de los dos ataques de la ronda (isFirst: el más rápido primero).
function battleRoundAttack(isFirst){
  const {p1,p2}=battleState;
  const att=isFirst?(battleState.firstP1?p1:p2):(battleState.firstP1?p2:p1);
  const def=att===p1?p2:p1;
  const ended=battleAtk(att,def,att===p1);
  if(ended||battleState.round>=25){
    battleState.done=true;
    document.getElementById('battle-status').textContent=p2.curHp<=0?'⚔ ¡VICTORIA!':p1.curHp<=0?'💀 Derrota...':'🤝 Empate';
  }
  return ended;
}
// Ronda completa de una vez (la usa SALTAR; el bucle visible usa
// battleAttackStep, un ataque por tick).
function battleNextStep(){
  if(!battleState||battleState.done) return;
  if(battleState.step===0) battleRoundStart();
  if(battleState.done) return;
  while(battleState.step<2 && !battleState.done){
    battleRoundAttack(battleState.step===0);
    battleState.step++;
  }
  battleState.step=0;
}
// Un ataque por tick: la reproducción visible de la batalla demo.
function battleAttackStep(){
  if(!battleState||battleState.done) return;
  if(battleState.step===0) battleRoundStart();
  if(battleState.done) return;
  battleRoundAttack(battleState.step===0);
  battleState.step=battleState.step===0?1:0;
}
function showBattleResult() {
  const {p1,p2,round}=battleState;
  const win=p1.curHp>p2.curHp, draw=p1.curHp===p2.curHp;
  // La recompensa se aplica UNA sola vez: antes, si el temporizador y
  // "SALTAR AL RESULTADO" disparaban showBattleResult dos veces, el
  // $TICK, la XP y la fila del historial se duplicaban (dos WIN iguales).
  let tick, xpGained, levelMsg='';
  if(!battleResultApplied){
    battleResultApplied=true;
    tick=win?Math.round(8+Math.random()*22):3;
    xpGained=win?Math.round(40+Math.random()*30):20;
    if(win){PLAYER.wins++;PLAYER.trophies+=25;PLAYER.tick+=tick;PLAYER.battleHistory.unshift({result:'WIN',rival:`${p2.race}/${p2.lineage}`,rarity:p2.rarity,reward:`+${tick} $TICK`}); bumpMission('battles');}
    else   {PLAYER.losses++;PLAYER.trophies=Math.max(0,PLAYER.trophies-10);PLAYER.tick+=3;PLAYER.battleHistory.unshift({result:'LOSS',rival:`${p2.race}/${p2.lineage}`,rarity:p2.rarity,reward:''});}
    if(PLAYER.battleHistory.length>5) PLAYER.battleHistory.pop();
    const fighter=inventory.find(n=>n.id===p1.id);
    if(fighter){const gained=addXP(fighter,xpGained);if(gained>0) levelMsg=` · Lv${fighter.level} 🎉`;}
    appliedBattle={tick,xpGained,levelMsg};
  } else {
    tick=appliedBattle.tick; xpGained=appliedBattle.xpGained; levelMsg=appliedBattle.levelMsg;
  }
  updateHeader();
  document.getElementById('arena-battle').classList.add('hidden');
  document.getElementById('arena-result').classList.remove('hidden');
  document.getElementById('result-icon').textContent=win?'🏆':draw?'🤝':'💀';
  document.getElementById('result-title').textContent=win?'¡VICTORIA!':draw?'EMPATE':'DERROTA';
  document.getElementById('result-title').className=`text-2xl font-extrabold mb-1 ${win?'text-bull':draw?'text-tick':'text-bear'}`;
  document.getElementById('result-sub').textContent=`${round} rondas · vs ${p2.race}/${p2.lineage}${levelMsg}`;
  // La XP ahora tiene destino visible: barra de XP del gladiador.
  const fighter=inventory.find(n=>n.id===p1.id);
  const xpNeed=fighter?(fighter.level>=MAX_LEVEL?'MÁX':xpToNextLevel(fighter.level)):0;
  const xpPct=fighter?(fighter.level>=MAX_LEVEL?100:Math.round(fighter.xp/xpToNextLevel(fighter.level)*100)):0;
  document.getElementById('result-rewards').innerHTML=`
    <p class="text-[10px] text-muted font-bold tracking-widest mb-2">RECOMPENSAS</p>
    <div class="flex justify-between text-xs"><span class="text-muted">$TICK</span><span class="text-tick font-mono font-bold">+${tick}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">XP</span><span class="text-purple-400 font-mono">+${xpGained}</span></div>
    ${fighter?`<div class="mt-1"><div class="flex justify-between text-[10px]"><span class="text-muted">${escHtml(gladiatorName(fighter))} · Lv${fighter.level}</span><span class="font-mono">${fighter.xp}/${xpNeed} XP</span></div><div class="xp-bar mt-0.5"><div class="xp-fill" style="width:${xpPct}%"></div></div></div>`:''}
    <div class="flex justify-between text-xs"><span class="text-muted">Trofeos</span><span class="${win?'text-bull':'text-bear'} font-mono">${win?'+25':'-10'}</span></div>`;
  // Arena 3D (demo de invitado): cartel de KO con el ganador de la
  // simulación local y vuelta a la Arena, donde ya está visible este
  // resultado. Sin 3D no hace nada.
  if (f3dRealActive() && f3dReal.kind === 'demo') f3dEndReal(win ? 'p1' : draw ? 'draw' : 'p2');
}
function resetArena(){
  duelBattle=null; serverBattle=null;
  f3dPendingRetry=null; // empezar de cero: no queda reintento viejo
  const b = document.getElementById('f3d-retry-banner');
  if (b) b.classList.add('hidden');
  if(serverBattleTimer) clearTimeout(serverBattleTimer);
  document.getElementById('duel-actions')?.classList.add('hidden');
  document.getElementById('f3-duel-actions')?.classList.add('hidden');
  document.getElementById('f3-skip-btn')?.classList.add('hidden');
  document.getElementById('battle-skip-btn')?.classList.remove('hidden');
  renderArenaSelect();
}

// =============================================
// ESCENA DE ARENA (VISUAL)
// =============================================
// Los gladiadores se VEN pelear: embestida, sacudida al recibir el
// golpe, números de daño flotantes, destello de habilidad y KO.
// Solo CSS + clases; no toca costos, energía, recompensas ni el flujo.
// `stageSkip=true` mientras dura SALTAR: la escena no anima (el
// resultado se aplica de una vez, sin duplicar nada).
let stageSkip=false;
function stageFloat(side,text,cls){
  if(stageSkip) return;
  const layer=document.getElementById(side+'-float'); if(!layer) return;
  const s=document.createElement('span'); s.className='dmg-num '+cls; s.textContent=text;
  layer.appendChild(s); setTimeout(()=>s.remove(),1420);
}
function stageAnim(side,cls,ms){
  if(stageSkip) return;
  const el=document.getElementById('battle-'+side+'-fighter'); if(!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(()=>el.classList.remove(cls),ms);
}
// La embestida y la sacudida mueven el RETRATO (el div del arte),
// no el luchador entero: el destello de habilidad (abilityGlow) anima
// `transform: scale` en el luchador, y con dos animaciones sobre el
// mismo `transform` solo gana una — la embestida quedaba anulada
// justo cuando había habilidad (ronda 1, siempre). Con el movimiento
// en el hijo y el brillo en el padre, ambas se ven a la vez.
function stageArtAnim(side,cls,ms){
  if(stageSkip) return;
  const el=document.getElementById('battle-'+side+'-art'); if(!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(()=>el.classList.remove(cls),ms);
}
function stageLunge(side){ stageArtAnim(side, side==='p1'?'fighter-lunge-p1':'fighter-lunge-p2', 520); }
function stageShake(side){ stageArtAnim(side,'fighter-hit',460); }
function stageAbility(side,name,heal){
  if(stageSkip) return;
  stageAnim(side,'fighter-ability',920);
  // Destello en TODO el escenario: morado para habilidades, verde si
  // cura (antes solo se leía el nombre en texto morado).
  const f=document.getElementById('battle-flash');
  if(f){ f.classList.remove('stage-flash-on','stage-flash-green'); void f.offsetWidth;
    if(heal) f.classList.add('stage-flash-green');
    f.classList.add('stage-flash-on');
    setTimeout(()=>f.classList.remove('stage-flash-on','stage-flash-green'),920); }
  const b=document.getElementById('battle-ability');
  if(b){ b.textContent='✨ '+name; setTimeout(()=>{ if(b.textContent==='✨ '+name) b.textContent=''; },1500); }
}
function stageKO(side){
  if(stageSkip) return;
  const el=document.getElementById('battle-'+side+'-fighter'); if(el) el.classList.add('fighter-ko');
  // El peleador SVG cae al suelo (rotación hasta quedar tumbado) y
  // queda así hasta stageReset; el contenedor además se atenúa.
  fighterPose(side,'f-ko',700,true);
}
function stageReset(){
  stageSkip=false;
  fighterMoveAlt={p1:0,p2:0};
  ['p1','p2'].forEach(s=>{
    const el=document.getElementById('battle-'+s+'-fighter');
    if(el) el.classList.remove('fighter-ability','fighter-ko');
    const art=document.getElementById('battle-'+s+'-art');
    if(art){ art.classList.remove('fighter-lunge-p1','fighter-lunge-p2','fighter-hit');
      const img=art.querySelector('img.fighter-sprite');
      if(img){ img.src=spritePath(img.dataset.spriteRace,'idle'); img.classList.remove('sprite-ko'); }
      const svg=art.querySelector('svg.fighter-svg');
      if(svg) svg.classList.remove(...FIGHTER_POSES); }
    const l=document.getElementById(s+'-float'); if(l) l.innerHTML='';
  });
  const f=document.getElementById('battle-flash'); if(f) f.classList.remove('stage-flash-on','stage-flash-green');
  const b=document.getElementById('battle-ability'); if(b) b.textContent='';
}
function stageClearFloats(){
  ['p1','p2'].forEach(s=>{ const l=document.getElementById(s+'-float'); if(l) l.innerHTML=''; });
  const f=document.getElementById('battle-flash'); if(f) f.classList.remove('stage-flash-on','stage-flash-green');
  const b=document.getElementById('battle-ability'); if(b) b.textContent='';
}

// =============================================
// ARENA REAL (SERVIDOR)
// =============================================
// Batalla real: el servidor simula y devuelve el log completo y los
// datos del rival (raza, linaje, rareza, nivel y vida máxima).
// Aquí solo se reproduce ese log entrada a entrada en la UI existente.
async function startBattleReal() {
  const fighter = selectedFighter;
  battleResultApplied=false;
  document.getElementById('arena-select').classList.add('hidden');
  document.getElementById('arena-battle').classList.remove('hidden');
  stageReset(); // limpia la escena de la batalla anterior (KO, números, destellos)
  document.getElementById('battle-status').textContent = 'Buscando oponente en el servidor...';
  document.getElementById('battle-log').innerHTML = '';
  try {
    const res = await apiFetch('/api/battle/fight', {method:'POST',
      body: JSON.stringify({gladiator_id: fighter.token_id})});
    playServerBattle(fighter, res);
  } catch(e) {
    alert('La batalla falló: '+e.message);
    syncProfileFromServer(); // refrescar la energía (p. ej. tras un 403 sin energía)
    renderArenaSelect();
  }
}

// =============================================
// DUELO TÁCTICO (por turnos, en el servidor)
// =============================================
// Estado del duelo en curso. serverBattle se reutiliza con la forma
// que entiende applyServerBattleEntry, para que cada ronda se anime
// igual que una batalla automática (1 s por entrada del log).
let duelBattle=null;

async function startDuelReal(paid) {
  // Con entrada se pelea con el escuadrón: el primer miembro es el
  // que se ve en la escena del primer combate.
  const fighter = (paid && squadReady()) ? squadMembers()[0] : selectedFighter;
  battleResultApplied=false;
  duelBattle=null; serverBattle=null;
  renderSquadScore(null);
  document.getElementById('arena-select').classList.add('hidden');
  document.getElementById('arena-battle').classList.remove('hidden');
  document.getElementById('duel-actions').classList.add('hidden');
  document.getElementById('battle-skip-btn').classList.add('hidden');
  stageReset();
  document.getElementById('battle-status').textContent = 'Buscando oponente en el servidor...';
  document.getElementById('battle-log').innerHTML = '';
  try {
    // Economía v2: con entrada se envía el escuadrón completo
    // (gladiator_ids, 3 token_ids Nv 10+); sin entrada sigue 1v1.
    const body = (paid && squadReady())
      ? {gladiator_ids: squadMembers().map(n=>n.token_id), paid:true}
      : {gladiator_id: fighter.token_id, paid: !!paid};
    const res = await apiFetch('/api/battle/duel/start', {method:'POST',
      body: JSON.stringify(body)});
    // La energía se cobra al empezar el duelo: se refleja ya. La
    // entrada (si es duelo pagado) también: se cobra al empezar.
    if(typeof res.energy==='number') setEnergyFromServer(res.energy, res.energy_next_in_min||0);
    if(res.paid) syncProfileFromServer();
    const s1 = getStats(fighter);
    const p2Max = (res.opponent && (res.opponent.max_hp || res.opponent.vida)) || 1;
    const p2Race = (res.opponent && res.opponent.race) || 'Rival';
    const p2Name = (res.opponent && res.opponent.display_name) || p2Race;
    document.getElementById('battle-p1-art').innerHTML=buildFighterArt(fighter.race,'p1');
    document.getElementById('battle-p2-art').innerHTML=buildFighterArt(p2Race,'p2');
    preloadFighterSprites(fighter.race); preloadFighterSprites(p2Race);
    document.getElementById('p1-name').textContent=gladiatorName(fighter);
    document.getElementById('p2-name').textContent=p2Name;
    document.getElementById('p1-stage-name').textContent=gladiatorName(fighter);
    document.getElementById('p2-stage-name').textContent=p2Name;
    document.getElementById('p1-hp').textContent=s1.hp.toLocaleString();
    document.getElementById('p2-hp').textContent=p2Max.toLocaleString();
    document.getElementById('p1-bar').style.width='100%';
    document.getElementById('p2-bar').style.width='100%';
    document.getElementById('battle-round').textContent='RONDA 1';
    document.getElementById('battle-status').textContent=`Duelo táctico${res.paid?' con entrada (10 $TICK · ganas 18)':''}${res.squad?' · Escuadrón 3v3':''} · Rival: ${p2Name} · ${res.opponent.rarity} Lv${res.opponent.level} · Elige tu acción`;
    stageReset();
    duelBattle={duel_id:res.duel_id,fighter,p2Name,p1Hp:s1.hp,p2Hp:p2Max,p1Max:s1.hp,p2Max,
      curRound:1,ability:res.p1.ability,cd:res.p1.cd,playing:false,done:false,paid:!!res.paid,
      squad:res.squad||null,boutIndex:res.squad?(res.squad.bout_index||0):0,
      isP1Hit:e=>e.side?e.side==='p1':e.attacker===(duelBattle&&duelBattle.fighter?duelBattle.fighter.race:fighter.race)};
    renderSquadScore(duelBattle.squad);
    // Duelo REAL en 3D en todos los modos (Yordi 2026-12-12),
    // incluido el escuadrón 3v3 con entrada: cada combate se ve
    // en 3D y al cambiar de miembro se relanza la escena
    // (maybeSwapSquadBout). Si el 3D falla, aviso con REINTENTAR.
    if(f3dBothHaveModels(fighter.race, p2Race)){
      f3dStartRealBattle({kind:'duel', p1Race:fighter.race, p2Race,
        p1Name:gladiatorName(fighter), p2Name, p1Sub:fighter.race+' · '+fighter.rarity, p2Sub:p2Race+' · '+((res.opponent&&res.opponent.rarity)||''), p1Max:s1.hp, p2Max}, function(){
        updateDuelButtons();
      });
    } else {
      f3dShowRetry('Esta raza aún no tiene modelo 3D.');
    }
  } catch(e) {
    alert('El duelo falló: '+e.message);
    syncProfileFromServer();
    renderArenaSelect();
  }
}

// Botones de acción del duelo: la habilidad muestra su nombre y el
// enfriamiento, y se desactiva mientras está en enfriamiento o
// mientras se anima la ronda.
function updateDuelButtons(){
  const db=duelBattle; if(!db) return;
  const abi=document.getElementById('duel-abi');
  if(abi){
    abi.textContent = db.cd>0
      ? `✨ ${db.ability.nombre} (${db.cd})`
      : `✨ ${db.ability.nombre}`;
    abi.disabled = db.cd>0 || db.playing || db.done;
    abi.classList.toggle('opacity-40', abi.disabled);
    abi.classList.toggle('cursor-not-allowed', abi.disabled);
  }
  ['duel-atk','duel-def'].forEach(id=>{
    const b=document.getElementById(id);
    if(b){ b.disabled=db.playing||db.done; b.classList.toggle('opacity-40', b.disabled); b.classList.toggle('cursor-not-allowed', b.disabled); }
  });
  // Espejo en la arena 3D (mismos botones, mismos estados). Sin la
  // arena 3D lista, los botones tácticos 3D quedan desactivados.
  const f3ready=f3dRealActive() && f3dReal.ready;
  const f3abi=document.getElementById('f3-duel-abi');
  if(f3abi){
    f3abi.textContent = db.cd>0
      ? `✨ ${db.ability.nombre} (${db.cd})`
      : `✨ ${db.ability.nombre}`;
    f3abi.disabled = db.cd>0 || db.playing || db.done || !f3ready;
    f3abi.classList.toggle('opacity-40', f3abi.disabled);
    f3abi.classList.toggle('cursor-not-allowed', f3abi.disabled);
  }
  ['f3-duel-atk','f3-duel-def'].forEach(id=>{
    const b=document.getElementById(id);
    if(b){ b.disabled=db.playing||db.done||!f3ready; b.classList.toggle('opacity-40', b.disabled); b.classList.toggle('cursor-not-allowed', b.disabled); }
  });
}

// Economía v2: al cambiar de combate en un duelo por escuadrón,
// la escena pasa al siguiente miembro (el servidor manda el
// luchador nuevo en res.p1/res.p2/res.opponent y el índice en
// res.squad.bout_index). Sin esto la escena mostraba al primer
// miembro durante los 3 combates.
function maybeSwapSquadBout(db, res){
  if(!res.squad || res.status==='finished') return false;
  const idx=res.squad.bout_index ?? 0;
  if(idx===(db.boutIndex ?? 0)) return false;
  const next=(typeof squadMembers==='function'?squadMembers():[])[idx];
  if(!next) return false;
  db.boutIndex=idx; db.fighter=next;
  db.p1Max=(res.p1&&res.p1.max_hp)||getStats(next).hp;
  db.p2Max=(res.p2&&res.p2.max_hp)||db.p2Max;
  db.p1Hp=db.p1Max; db.p2Hp=db.p2Max;
  document.getElementById('battle-p1-art').innerHTML=buildFighterArt(next.race,'p1');
  document.getElementById('battle-p2-art').innerHTML=buildFighterArt((res.opponent&&res.opponent.race)||'Rival','p2');
  document.getElementById('p1-name').textContent=gladiatorName(next);
  document.getElementById('p1-stage-name').textContent=gladiatorName(next);
  const p2Name=(res.opponent&&res.opponent.display_name)||(res.opponent&&res.opponent.race)||'Rival';
  db.p2Name=p2Name;
  document.getElementById('p2-name').textContent=p2Name;
  document.getElementById('p2-stage-name').textContent=p2Name;
  preloadFighterSprites(next.race);
  if(res.opponent&&res.opponent.race) preloadFighterSprites(res.opponent.race);
  // 3D por combate (Yordi 2026-12-12): pausa para ver la caída y
  // relanzar la escena con los luchadores del nuevo combate. Los
  // botones quedan bloqueados (db.playing) hasta que cargue.
  const p2Race=(res.opponent&&res.opponent.race)||'Rival';
  if(f3dBothHaveModels(next.race, p2Race)){
    db.playing=true; updateDuelButtons();
    setTimeout(function(){
      serverBattle=null;
      f3dStartRealBattle({kind:'duel', p1Race:next.race, p2Race,
        p1Name:gladiatorName(next), p2Name, p1Sub:next.race+' · '+next.rarity, p2Sub:p2Race+' · '+((res.opponent&&res.opponent.rarity)||''), p1Max:db.p1Max, p2Max:db.p2Max}, function(){
        db.playing=false;
        const st=document.getElementById('f3-status');
        if(st) st.textContent='Escuadrón 3v3 · Combate '+(idx+1)+' de 3 · Elige tu acción';
        updateDuelButtons();
      });
    }, 1800);
  }
  return true;
}

async function duelAct(action){
  const db=duelBattle; if(!db||db.playing||db.done) return;
  db.playing=true; updateDuelButtons();
  try {
    const res = await apiFetch('/api/battle/duel/act', {method:'POST',
      body: JSON.stringify({duel_id: db.duel_id, action})});
    db.ability=res.p1.ability; db.cd=res.p1.cd;
    playDuelRound(res.round_log||[], ()=>{
      // La vida final de la ronda la manda el servidor (autoridad):
      // corrige cualquier deriva del log.
      db.p1Hp=res.p1.hp; db.p2Hp=res.p2.hp;
      let swapped=false;
      if(res.squad){ db.squad=res.squad; renderSquadScore(db.squad); swapped=maybeSwapSquadBout(db,res); }
      const setHp=(side,hp,max)=>{ document.getElementById(side+'-hp').textContent=hp.toLocaleString(); document.getElementById(side+'-bar').style.width=Math.round(hp/max*100)+'%'; };
      setHp('p1',db.p1Hp,db.p1Max); setHp('p2',db.p2Hp,db.p2Max);
      if(res.status==='finished'){
        db.done=true; db.playing=false;
        showDuelResult(db, res);
      } else if(swapped){
        // Nuevo combate del escuadrón cargando en 3D: maybeSwapSquadBout
        // desbloquea los botones cuando la escena esté lista.
        db.curRound=res.round;
        document.getElementById('battle-round').textContent='RONDA '+db.curRound;
        updateDuelButtons();
      } else {
        db.curRound=res.round; db.playing=false;
        document.getElementById('battle-round').textContent='RONDA '+db.curRound;
        document.getElementById('battle-status').textContent=`RONDA ${db.curRound} · Elige tu acción`;
        if(f3dRealActive()){ const st=document.getElementById('f3-status'); if(st) st.textContent=`RONDA ${db.curRound} · Elige tu acción`; }
        updateDuelButtons();
      }
    });
  } catch(e) {
    db.playing=false; updateDuelButtons();
    alert('No se pudo jugar la ronda: '+e.message);
  }
}

// Reproduce las entradas de UNA ronda con la misma cadencia que la
// batalla automática (~0,4 s por entrada en 3D) y llama a onDone al final.
function playDuelRound(entries, onDone){
  const db=duelBattle; if(!db) return;
  serverBattle={fighter:db.fighter,res:{log:entries},p2Name:db.p2Name,p1Hp:db.p1Hp,p2Hp:db.p2Hp,p1Max:db.p1Max,p2Max:db.p2Max,i:0,curRound:db.curRound,done:false,isP1Hit:db.isP1Hit};
  const step=()=>{
    const sb=serverBattle; if(!sb) return;
    // En 3D, esperar a que termine el golpe anterior (ver
    // playServerBattle): cada ataque se ve completo antes del
    // siguiente. En 2D el retraso es 0.
    const wait = f3dReplayDelay();
    if (wait > 0) { serverBattleTimer = setTimeout(step, wait); return; }
    if(sb.i>=entries.length){ db.p1Hp=sb.p1Hp; db.p2Hp=sb.p2Hp; db.curRound=sb.curRound; onDone(); return; }
    applyServerBattleEntry(entries[sb.i++], true);
    serverBattleTimer=setTimeout(step, f3dReal ? 120 : 700);
  };
  serverBattleTimer=setTimeout(step, 300);
}

function showDuelResult(db, res) {
  const fighter=db.fighter;
  const win=res.winner==='p1', draw=res.winner==='draw';
  const rw=res.rewards||{};
  // Historial local del lobby (la lista en sí sigue siendo simulada).
  // Se aplica una sola vez (ver showBattleResult).
  if(!battleResultApplied){
    battleResultApplied=true;
    if(win){PLAYER.wins++;PLAYER.battleHistory.unshift({result:'WIN',rival:db.p2Name,rarity:'',reward:`+${rw.tick_reward||0} $TICK`}); bumpMission('battles');}
    else if(!draw){PLAYER.losses++;PLAYER.battleHistory.unshift({result:'LOSS',rival:db.p2Name,rarity:'',reward:''});}
    if(PLAYER.battleHistory.length>5) PLAYER.battleHistory.pop();
  }
  // Sincronizar $TICK, trofeos, victorias y nivel/XP reales desde el servidor.
  apiFetch('/api/auth/me').then(u=>{
    PLAYER.tick=u.tick_balance; PLAYER.trophies=u.trophies;
    PLAYER.wins=u.wins; PLAYER.losses=u.losses;
    PLAYER.tickBought=u.tick_bought ?? u.tick_unlocked ?? 0; PLAYER.tickEarned=u.tick_earned ?? u.tick_locked ?? 0;
    PLAYER.tickLocked=u.tick_locked ?? u.tick_earned ?? 0; PLAYER.tickUnlocked=u.tick_unlocked ?? u.tick_bought ?? 0;
    PLAYER.bestBoxTier=u.best_box_tier ?? PLAYER.bestBoxTier;
    PLAYER.farmCapToday=u.farm_cap_today ?? PLAYER.farmCapToday;
    PLAYER.farmEarnedToday=u.farm_earned_today ?? PLAYER.farmEarnedToday;
    PLAYER.hasBox=('has_box' in u) ? !!u.has_box : null; PLAYER.freeRecruitsEligible=('free_recruits_eligible' in u) ? !!u.free_recruits_eligible : null;
    PLAYER.freeRecruitsClaimed=('free_recruits_claimed' in u) ? !!u.free_recruits_claimed : false;
    PLAYER.windowRemaining=u.window_remaining;
    updateHeader();
  }).catch(()=>{ // sin conexión: aplicar las recompensas del resultado localmente
    PLAYER.tick+=rw.tick_reward||0;
    PLAYER.trophies=Math.max(0,PLAYER.trophies+(rw.trophies_delta||0));
    updateHeader();
  });
  refreshFighterFromServer(fighter).then(()=>{
    const el=document.getElementById('result-xp-detail');
    if(!el) return;
    const xpNeed=fighter.level>=MAX_LEVEL?'MÁX':xpToNextLevel(fighter.level);
    const pct=fighter.level>=MAX_LEVEL?100:Math.min(100,Math.round(fighter.xp/xpNeed*100));
    el.innerHTML=`<div class="flex justify-between text-[10px]"><span class="text-muted">${escHtml(gladiatorName(fighter))} · Lv${fighter.level}</span><span class="font-mono">${fighter.xp}/${xpNeed} XP</span></div><div class="xp-bar mt-0.5"><div class="xp-fill" style="width:${pct}%"></div></div>`;
  });
  document.getElementById('battle-status').textContent = win?'⚔ ¡VICTORIA!':draw?'🤝 Empate':'💀 Derrota...';
  document.getElementById('arena-battle').classList.add('hidden');
  document.getElementById('arena-result').classList.remove('hidden');
  document.getElementById('result-icon').textContent=win?'🏆':draw?'🤝':'💀';
  document.getElementById('result-title').textContent=win?'¡VICTORIA!':draw?'EMPATE':'DERROTA';
  document.getElementById('result-title').className=`text-2xl font-extrabold mb-1 ${win?'text-bull':draw?'text-tick':'text-bear'}`;
  const oppInfo = res.opponent ? ` · ${res.opponent.rarity} Lv${res.opponent.level}` : '';
  const sq=db.squad?` · Escuadrón ${db.squad.player_bouts_won ?? 0}–${db.squad.rival_bouts_won ?? 0}`:'';
  document.getElementById('result-sub').textContent=`Duelo táctico${db.paid?' con entrada':''} · ${res.round} rondas · vs ${db.p2Name}${oppInfo}${sq}${rw.leveled_up?' · ¡Subiste al Lv'+rw.level_after+'! 🎉':''}`;
  // Duelo con entrada: desglose de la entrada y el premio (el
  // tick_reward ya es el neto: 18 si ganas, 10 si empatas, 0 si pierdes).
  const paidLine = rw.paid
    ? `<div class="flex justify-between text-xs"><span class="text-muted">Entrada</span><span class="text-bear font-mono">−${rw.entry_tick||10} $TICK</span></div>` +
      (draw
        ? `<div class="flex justify-between text-xs"><span class="text-muted">Entrada devuelta</span><span class="text-tick font-mono font-bold">+${rw.entry_refunded||0} $TICK</span></div>`
        : win
        ? `<div class="flex justify-between text-xs"><span class="text-muted">Premio del duelo</span><span class="text-tick font-mono font-bold">+${rw.prize_tick||0} $TICK</span></div>`
        : '')
    : '';
  // Práctica: igual que la automática, la victoria farmea 1 $TICK
  // con candado dentro del mismo tope diario (lo dice la respuesta).
  if(typeof rw.farm_earned_today==='number'){
    PLAYER.farmEarnedToday=rw.farm_earned_today;
    if(typeof rw.farm_cap_today==='number') PLAYER.farmCapToday=rw.farm_cap_today;
  }
  const farmLine = (!rw.paid && typeof rw.tick_locked_earned==='number' && rw.tick_locked_earned>0)
    ? `<div class="flex justify-between text-xs"><span class="text-muted">🔒 $TICK con candado</span><span class="text-tick font-mono font-bold">+${rw.tick_locked_earned} · farmeo hoy ${PLAYER.farmEarnedToday}/${PLAYER.farmCapToday}</span></div>` : '';
  document.getElementById('result-rewards').innerHTML=`
    <p class="text-[10px] text-muted font-bold tracking-widest mb-2">RECOMPENSAS</p>
    ${paidLine}
    <div class="flex justify-between text-xs"><span class="text-muted">$TICK</span><span class="text-tick font-mono font-bold">+${rw.tick_reward||0}</span></div>
    ${farmLine}
    <div class="flex justify-between text-xs"><span class="text-muted">XP</span><span class="text-purple-400 font-mono">+${rw.xp_gained||0}</span></div>
    <div id="result-xp-detail"></div>
    <div class="flex justify-between text-xs"><span class="text-muted">Trofeos</span><span class="${win?'text-bull':'text-bear'} font-mono">${(rw.trophies_delta||0)>0?'+'+rw.trophies_delta:rw.trophies_delta||0}</span></div>`;
  loadColiseum(); // refrescar puntos del coliseo tras el duelo
  // Arena 3D: cartel de KO con el ganador DEL SERVIDOR (res.winner)
  // y vuelta a la Arena, donde ya está visible este resultado.
  f3dEndReal(res.winner);
}

// Coliseo táctico: evento de 24 h, cupo 50, entrada 10 $TICK.
// Cada victoria en duelo táctico suma 1 punto; al cerrar, el pozo
// se reparte entre el top 10. Solo con sesión.
let coliseumData=null;
function shortWallet(w){ return w ? w.slice(0,6)+'…'+w.slice(-4) : ''; }
async function loadColiseum(){
  const card=document.getElementById('coliseum-card'); if(!card) return;
  const statusEl=document.getElementById('coliseum-status');
  if(!apiToken){
    if(statusEl) statusEl.textContent='Inicia sesión con MetaMask para entrar al coliseo.';
    const b=document.getElementById('coliseum-enter-btn'); if(b){ b.disabled=true; }
    return;
  }
  try {
    coliseumData=await apiFetch('/api/battle/coliseum/active');
    renderColiseum();
  } catch(e) {
    if(statusEl) statusEl.textContent='No se pudo cargar el coliseo.';
  }
}
function renderColiseum(){
  const d=coliseumData; if(!d) return;
  const statusEl=document.getElementById('coliseum-status');
  const tableEl=document.getElementById('coliseum-table');
  const btn=document.getElementById('coliseum-enter-btn');
  const mins=Math.floor((d.seconds_left||0)/60), hrs=Math.floor(mins/60);
  const left = d.status==='active' ? (hrs>0 ? `${hrs} h ${mins%60} min` : `${mins} min`) : 'cerrado';
  if(statusEl) statusEl.textContent = d.status==='active'
    ? `Abierto · ${d.players}/${d.max_players} inscritos · cierra en ${left} · pozo ${d.players*10} $TICK${d.enrolled?` · Tu puesto: #${d.my_rank||'—'} (${d.my_points||0} pts)`:''}`
    : `Cerrado (${d.closed_reason==='full'?'lleno':'tiempo'}) · ${d.players} inscritos · pozo de premios ${d.prize_pool} $TICK${d.enrolled?` · Tu puesto: #${d.my_rank||'—'} (${d.my_points||0} pts)`:''}`;
  if(tableEl){
    const rows=(d.standings||[]).map(s=>`<div class="flex justify-between text-xs py-0.5">
      <span class="${s.wallet===apiWallet?'text-bull font-bold':'text-muted'}">#${s.rank} ${escHtml(shortWallet(s.wallet))}${s.wallet===apiWallet?' (tú)':''}</span>
      <span class="font-mono">${s.points} pts${d.status==='closed'&&s.prize?` · <span class="text-tick font-bold">+${s.prize} $TICK</span>`:''}</span>
    </div>`).join('');
    tableEl.innerHTML = rows || '<p class="text-[10px] text-muted text-center">Aún no hay puntos: gana duelos tácticos para sumar.</p>';
  }
  if(btn){
    // Economía v2: la inscripción pide un escuadrón de 3 gladiadores
    // reales Nv 10+ (se elige en la lista de la Arena, modo "Con
    // entrada"), no un solo gladiador.
    const canEnter = d.status==='active' && !d.enrolled && squadReady() && PLAYER.tick>=10;
    btn.disabled=!canEnter;
    btn.classList.toggle('opacity-40',!canEnter);
    btn.classList.toggle('cursor-not-allowed',!canEnter);
    btn.textContent = d.status!=='active' ? 'COLISEO CERRADO'
      : d.enrolled ? 'YA ESTÁS INSCRITO'
      : !squadReady() ? 'ELIGE TU ESCUADRÓN (3 · NV 10+)'
      : PLAYER.tick<10 ? 'FALTAN $TICK · NECESITAS 10'
      : 'ENTRAR AL COLISEO (10 $TICK)';
  }
}
async function enterColiseum(){
  if(!apiToken){ alert('Inicia sesión con MetaMask para entrar al coliseo.'); return; }
  if(!squadReady()){ alert('Elige 3 gladiadores Nv 10+ para tu escuadrón (en la lista de la Arena, modo "Con entrada").'); return; }
  if(PLAYER.tick<10){ alert('Necesitas 10 $TICK para entrar al coliseo.'); return; }
  try {
    coliseumData=await apiFetch('/api/battle/coliseum/enter', {method:'POST',
      body: JSON.stringify({gladiator_ids: squadMembers().map(n=>n.token_id)})});
    syncProfileFromServer();
    renderColiseum();
    alert(coliseumData.status==='closed'
      ? '¡Entraste y el coliseo se llenó! Se cerró y se pagaron los premios.'
      : '¡Inscrito en el coliseo! Gana duelos tácticos para sumar puntos.');
  } catch(e) {
    alert('No se pudo entrar al coliseo: '+e.message);
    loadColiseum();
  }
}

// Una línea del log de batalla del servidor, en HTML. Mismo formato
// que la batalla demo: atacante → defensor. Las entradas de habilidad
// (type "ability") NO llevan damage: el daño, si lo hay, va en la
// entrada de ataque siguiente. Si trae `healed`, es la vida real curada.
// Standalone para poder probarla en Node.
function formatServerLogLine(e, isP1) {
  // attacker/defender/ability vienen del servidor (razas y habilidades
  // son constantes del juego), pero se escapan igual: si algún día un
  // dato con texto libre llega al log, no se interpreta como HTML.
  const atkCls = isP1 ? 'text-bull' : 'text-bear';
  const defCls = isP1 ? 'text-bear' : 'text-bull';
  const att = `<span class="${atkCls}">${escHtml(e.attacker)}</span>`;
  const def = escHtml(e.defender) || 'Rival';
  if(e.type === 'ability'){
    const heal = (e.healed != null)
      ? ` <span class="text-bull font-bold">+${(e.healed || 0).toLocaleString()} HP</span>` : '';
    return `${att} <span class="text-purple-400">✨ usa ${escHtml(e.ability || '')}</span>${heal}`;
  }
  // Regeneración por ronda (DOGE, Nv45): el log la trae con type
  // 'regen' y el HP curado en 'healed'; applyServerBattleEntry ya
  // aplica 'healed' a la barra, aquí solo falta la línea de texto.
  if(e.type === 'regen') return `${att} <span class="text-bull">💚 regenera +${(e.healed || 0).toLocaleString()} HP</span>`;
  // Defender (duelo táctico): el luchador se guarda; el próximo ataque
  // que reciba hará la mitad de daño.
  if(e.type === 'defend') return `${att} <span class="text-muted">🛡 Se defiende · el próximo ataque le hará la mitad de daño</span>`;
  // Daño mágico (AVAX/TRX, Nv35): va dentro de 'damage' y se marca
  // con ✦ para que se vea que parte del golpe fue mágico.
  const mg = e.magic ? ` <span class="text-purple-400">✦ +${(e.magic || 0).toLocaleString()} mágico</span>` : '';
  // Guardia (duelo táctico): el golpe ya viene a la mitad por la
  // defensa del rival; se marca con 🛡 para que no parezca un golpe flojo.
  const gd = e.guarded ? ' <span class="text-muted">🛡 guardia</span>' : '';
  if(e.type === 'block') return `${att} → ${def} <span class="text-muted">🛡 BLOQUEADO</span>`;
  if(e.type === 'crit') return `${att} → ${def} <span class="text-tick font-bold">💥 CRÍTICO −${(e.damage || 0).toLocaleString()} HP</span>${mg}${gd}`;
  if(e.type === 'reflect') return `${att} → ${def} <span class="text-purple-400">−${(e.damage || 0).toLocaleString()} HP · ${def} refleja −${(e.reflected || 0).toLocaleString()} HP</span>${mg}${gd}`;
  return `${att} → ${def} <span class="${defCls}">−${(e.damage || 0).toLocaleString()} HP</span>${mg}${gd}`;
}

// Estado de la batalla real en curso (para SALTAR: aplica el resto del
// log de una vez sin animar y muestra el resultado una sola vez).
let serverBattle=null, serverBattleTimer=null;

function playServerBattle(fighter, res) {
  const s1 = getStats(fighter); // stats del servidor (computed_stats)
  // El bando se lee del log (side: "p1"/"p2"): NO se deduce por la raza,
  // porque el rival puede ser de la misma raza que el jugador y entonces
  // todos los golpes parecían del jugador (la barra del rival bajaba el
  // doble de rápido y seguía recibiendo golpes tras morir). La comparación
  // por raza solo queda como respaldo para logs viejos sin side.
  const isP1Hit = e => e.side ? e.side==='p1' : e.attacker===fighter.race;
  const dmgToP2 = res.log.filter(e=>isP1Hit(e)&&e.damage).reduce((a,e)=>a+e.damage,0);
  // El HP máximo del rival es el REAL del servidor (res.opponent.max_hp,
  // con res.opponent.vida como respaldo para respuestas viejas);
  // antes se estimaba con el daño total recibido, por eso la barra y
  // la vida final no cuadraban con el log.
  const p2Max = (res.opponent && (res.opponent.max_hp || res.opponent.vida)) || Math.max(1, dmgToP2);
  const p1Max = s1.hp;
  const p2Race = (res.opponent && res.opponent.race) || (res.log.map(e=>e.attacker).find(r=>r!==fighter.race)) || 'Rival';
  const p2Name = (res.opponent && res.opponent.display_name) || (res.opponent && res.opponent.lineage ? defaultName(res.opponent) : p2Race);
  document.getElementById('battle-p1-art').innerHTML=buildFighterArt(fighter.race,'p1');
  document.getElementById('battle-p2-art').innerHTML=buildFighterArt(p2Race,'p2');
  preloadFighterSprites(fighter.race); preloadFighterSprites(p2Race);
  document.getElementById('p1-name').textContent=gladiatorName(fighter);
  document.getElementById('p2-name').textContent=p2Name;
  document.getElementById('p1-stage-name').textContent=gladiatorName(fighter);
  document.getElementById('p2-stage-name').textContent=p2Name;
  document.getElementById('p1-hp').textContent=p1Max.toLocaleString();
  document.getElementById('p2-hp').textContent=p2Max.toLocaleString();
  document.getElementById('p1-bar').style.width='100%';
  document.getElementById('p2-bar').style.width='100%';
  document.getElementById('battle-round').textContent='RONDA 1';
  document.getElementById('battle-status').textContent = res.opponent
    ? `Rival: ${p2Name} · ${res.opponent.rarity} Lv${res.opponent.level} · ${p2Max.toLocaleString()} HP`
    : '⚔ ¡Que comience!';
  stageReset();
  serverBattle={fighter,res,p2Name,p1Hp:p1Max,p2Hp:p2Max,p1Max,p2Max,i:0,curRound:0,done:false,isP1Hit};
  const step=()=>{
    const sb=serverBattle; if(!sb||sb.done) return;
    // En 3D, esperar a que termine el golpe anterior antes de
    // aplicar la siguiente entrada (o de dar el resultado): si no,
    // la Patada se corta a la mitad y el KO no se ve. En 2D el
    // retraso es 0 y el ritmo queda en 700 ms como siempre.
    const wait = f3dReplayDelay();
    if (wait > 0) { serverBattleTimer = setTimeout(step, wait); return; }
    if(sb.i>=sb.res.log.length){ sb.done=true; showServerBattleResult(sb.fighter, sb.res, sb.p2Name); return; }
    applyServerBattleEntry(sb.res.log[sb.i++], true);
    serverBattleTimer=setTimeout(step, f3dReal ? 120 : 700);
  };
  // Pausa de presentación (~0,5 s): que se vean los dos gladiadores
  // antes del primer golpe; luego ~0,4 s por entrada del log.
  const startReplay=()=>{ serverBattleTimer=setTimeout(step, 500); };
  // Batalla REAL en 3D: si las dos razas tienen modelo 3D, la pelea
  // se ve en la arena 3D (mismo log del servidor, mismo resultado).
  // Sin modelo en alguna raza, o si el 3D falla al cargar, NO hay
  // repetición en 2D: aviso con REINTENTAR (f3dRealFail).
  if(f3dBothHaveModels(fighter.race, p2Race)){
    f3dStartRealBattle({kind:'auto', p1Race:fighter.race, p2Race,
      p1Name:gladiatorName(fighter), p2Name, p1Sub:fighter.race+' · '+fighter.rarity, p2Sub:p2Race+' · '+((res.opponent&&res.opponent.rarity)||''), p1Max, p2Max}, startReplay);
  } else {
    f3dShowRetry('Esta raza aún no tiene modelo 3D.');
  }
}

// Aplica UNA entrada del log del servidor: línea de texto, barras de
// vida y (si withStage) animación de la escena. Sin withStage solo
// números — es lo que usa SALTAR para terminar de una vez.
// Tipo desconocido: se registra en el log y se aplican sus números,
// pero no anima nada (la escena nunca se rompe por un tipo nuevo).
// Standalone para poder probarla en Node.
function applyServerBattleEntry(e, withStage){
  const sb=serverBattle; if(!sb) return;
  const logEl=document.getElementById('battle-log');
  if(e.round!==sb.curRound){ sb.curRound=e.round; document.getElementById('battle-round').textContent='RONDA '+sb.curRound; }
  const isP1 = sb.isP1Hit(e);
  const div=document.createElement('div'); div.className='log-entry';
  div.innerHTML=formatServerLogLine(e, isP1);
  logEl.appendChild(div); logEl.scrollTop=logEl.scrollHeight;
  const attSide=isP1?'p1':'p2', defSide=isP1?'p2':'p1';
  const setHp=(side,hp,max)=>{ document.getElementById(side+'-hp').textContent=hp.toLocaleString(); document.getElementById(side+'-bar').style.width=Math.round(hp/max*100)+'%'; };
  if(e.type==='ability'){
    if(withStage){
      // Pose según el efecto: cura → se agacha y brilla verde;
      // bloqueo/reducción → guardia; daño/crítico → puñetazo grande.
      const heal=e.effect==='heal';
      stageAbility(attSide, e.ability||'Habilidad', heal);
      if(e.healed!=null && e.healed>0){ fighterPose(attSide,'f-heal',900); stageFloat(attSide,'+'+e.healed.toLocaleString()+' HP','dmg-heal'); }
      else if(e.effect==='block'||e.effect==='reduce') fighterPose(attSide,'f-guard',900);
      else if(e.effect==='damage_mult'||e.effect==='crit') fighterPose(attSide,'f-punch',520);
    }
  } else if(e.type==='block'){
    if(withStage){ stageLunge(attSide); fighterPose(defSide,'f-guard',520); stageFloat(defSide,'🛡 BLOQUEADO','dmg-block'); }
  } else if(e.type==='defend'){
    if(withStage){ fighterPose(attSide,'f-guard',520); stageFloat(attSide,'🛡 GUARDIA','dmg-block'); }
  } else if(e.type==='crit'){
    if(withStage){ fighterPose(attSide,'f-crit',560); stageLunge(attSide); stageShake(defSide); stageFloat(defSide,'💥 CRÍTICO −'+(e.damage||0).toLocaleString()+' HP'+(e.guarded?' 🛡':''),'dmg-crit'); }
  } else if(e.type==='reflect'){
    if(withStage){
      stageLunge(attSide); fighterPose(defSide,'f-guard',520); stageShake(defSide);
      stageFloat(defSide,'−'+(e.damage||0).toLocaleString()+' HP'+(e.guarded?' 🛡':''),'dmg-normal');
      if(e.reflected){ stageShake(attSide); stageFloat(attSide,'−'+e.reflected.toLocaleString()+' HP · REFLEJO','dmg-reflect'); }
    }
  } else if(e.type==='normal' && e.damage){
    if(withStage){ fighterPose(attSide, fighterNextMove(attSide), 520); stageLunge(attSide); stageShake(defSide); stageFloat(defSide,'−'+(e.damage||0).toLocaleString()+' HP'+(e.guarded?' 🛡':''),'dmg-normal'); }
  }
  // Números (siempre, con o sin animación): la barra y la vida final
  // deben cuadrar con el log aunque se salte la animación.
  if(e.healed!=null){
    if(isP1){ sb.p1Hp=Math.min(sb.p1Max,sb.p1Hp+e.healed); setHp('p1',sb.p1Hp,sb.p1Max); }
    else { sb.p2Hp=Math.min(sb.p2Max,sb.p2Hp+e.healed); setHp('p2',sb.p2Hp,sb.p2Max); }
  }
  if(e.damage){
    if(isP1){ sb.p2Hp=Math.max(0,sb.p2Hp-e.damage); setHp('p2',sb.p2Hp,sb.p2Max); }
    else { sb.p1Hp=Math.max(0,sb.p1Hp-e.damage); setHp('p1',sb.p1Hp,sb.p1Max); }
  }
  if(e.reflected){ // el reflejo daña al atacante
    if(isP1){ sb.p1Hp=Math.max(0,sb.p1Hp-e.reflected); setHp('p1',sb.p1Hp,sb.p1Max); }
    else { sb.p2Hp=Math.max(0,sb.p2Hp-e.reflected); setHp('p2',sb.p2Hp,sb.p2Max); }
  }
  if(withStage){
    if(sb.p1Hp<=0) stageKO('p1');
    if(sb.p2Hp<=0) stageKO('p2');
  }
  // Espejo 3D (batalla real con modelos): la entrada se repite en
  // la arena 3D con los números del servidor. Sin 3D no hace nada.
  if(f3dRealActive()) f3dApplyServerEntry(e, withStage);
}

// SALTAR en batalla real: aplica el resto del log de una vez (sin
// animar) y muestra el resultado. El guard battleResultApplied sigue
// mandando: las recompensas se aplican una sola vez.
function skipServerBattle(){
  const sb=serverBattle; if(!sb||sb.done) return;
  if(serverBattleTimer) clearTimeout(serverBattleTimer);
  sb.done=true; stageSkip=true; stageClearFloats();
  while(sb.i<sb.res.log.length) applyServerBattleEntry(sb.res.log[sb.i++], false);
  stageSkip=false;
  showServerBattleResult(sb.fighter, sb.res, sb.p2Name);
}
function showServerBattleResult(fighter, res, p2Race) {
  const win = res.result==='p1', draw = res.result==='draw';
  // Historial local del lobby (la lista en sí sigue siendo simulada).
  // Se aplica una sola vez (ver showBattleResult).
  if(!battleResultApplied){
    battleResultApplied=true;
    if(win){PLAYER.wins++;PLAYER.battleHistory.unshift({result:'WIN',rival:p2Race,rarity:'',reward:`+${res.tick_reward} $TICK`}); bumpMission('battles');}
    else if(!draw){PLAYER.losses++;PLAYER.battleHistory.unshift({result:'LOSS',rival:p2Race,rarity:'',reward:''});}
    if(PLAYER.battleHistory.length>5) PLAYER.battleHistory.pop();
  }
  // Energía tras la batalla (la cobra el servidor): viene en la
  // respuesta de /fight; /me la confirma con tick/trofeos.
  if(typeof res.energy==='number'){
    setEnergyFromServer(res.energy, res.energy_next_in_min||0);
    updateHeader();
  }
  // Sincronizar $TICK, trofeos, victorias y nivel/XP reales desde el servidor.
  apiFetch('/api/auth/me').then(u=>{
    PLAYER.tick=u.tick_balance; PLAYER.trophies=u.trophies;
    PLAYER.wins=u.wins; PLAYER.losses=u.losses;
    PLAYER.tickBought=u.tick_bought ?? u.tick_unlocked ?? 0; PLAYER.tickEarned=u.tick_earned ?? u.tick_locked ?? 0;
    PLAYER.tickLocked=u.tick_locked ?? u.tick_earned ?? 0; PLAYER.tickUnlocked=u.tick_unlocked ?? u.tick_bought ?? 0;
    PLAYER.bestBoxTier=u.best_box_tier ?? PLAYER.bestBoxTier;
    PLAYER.farmCapToday=u.farm_cap_today ?? PLAYER.farmCapToday;
    PLAYER.farmEarnedToday=u.farm_earned_today ?? PLAYER.farmEarnedToday;
    PLAYER.hasBox=('has_box' in u) ? !!u.has_box : null; PLAYER.freeRecruitsEligible=('free_recruits_eligible' in u) ? !!u.free_recruits_eligible : null;
    PLAYER.freeRecruitsClaimed=('free_recruits_claimed' in u) ? !!u.free_recruits_claimed : false;
    PLAYER.windowRemaining=u.window_remaining;
    updateHeader();
  }).catch(()=>{ // sin conexión: aplicar las recompensas del resultado localmente
    PLAYER.tick+=res.tick_reward;
    PLAYER.trophies=Math.max(0,PLAYER.trophies+(win?25:draw?0:-10));
    updateHeader();
  });
  refreshFighterFromServer(fighter).then(()=>{
    // La XP tiene destino visible: barra de XP del gladiador, con sus
    // stats ya sincronizados desde el servidor.
    const el=document.getElementById('result-xp-detail-auto');
    if(!el) return;
    const xpNeed=fighter.level>=MAX_LEVEL?'MÁX':xpToNextLevel(fighter.level);
    const pct=fighter.level>=MAX_LEVEL?100:Math.min(100,Math.round(fighter.xp/xpNeed*100));
    el.innerHTML=`<div class="flex justify-between text-[10px]"><span class="text-muted">${escHtml(gladiatorName(fighter))} · Lv${fighter.level}</span><span class="font-mono">${fighter.xp}/${xpNeed} XP</span></div><div class="xp-bar mt-0.5"><div class="xp-fill" style="width:${pct}%"></div></div>`;
  });
  document.getElementById('battle-status').textContent = win?'⚔ ¡VICTORIA!':draw?'🤝 Empate':'💀 Derrota...';
  document.getElementById('arena-battle').classList.add('hidden');
  document.getElementById('arena-result').classList.remove('hidden');
  document.getElementById('result-icon').textContent=win?'🏆':draw?'🤝':'💀';
  document.getElementById('result-title').textContent=win?'¡VICTORIA!':draw?'EMPATE':'DERROTA';
  document.getElementById('result-title').className=`text-2xl font-extrabold mb-1 ${win?'text-bull':draw?'text-tick':'text-bear'}`;
  const oppInfo = res.opponent ? ` · ${res.opponent.rarity} Lv${res.opponent.level}` : '';
  document.getElementById('result-sub').textContent=`${res.rounds} rondas · vs ${p2Race}${oppInfo}${res.leveled_up?' · ¡Subiste al Lv'+res.level_after+'! 🎉':''}`;
  // Economía v2: la victoria en automática da 1 $TICK con candado
  // hasta el tope diario del tier (lo dice la respuesta de /fight).
  if(typeof res.farm_earned_today==='number'){
    PLAYER.farmEarnedToday=res.farm_earned_today;
    if(typeof res.farm_cap_today==='number') PLAYER.farmCapToday=res.farm_cap_today;
  }
  const farmLine = (typeof res.tick_locked_earned==='number' && res.tick_locked_earned>0)
    ? `<div class="flex justify-between text-xs"><span class="text-muted">🔒 $TICK con candado</span><span class="text-tick font-mono font-bold">+${res.tick_locked_earned} · farmeo hoy ${PLAYER.farmEarnedToday}/${PLAYER.farmCapToday}</span></div>` : '';
  document.getElementById('result-rewards').innerHTML=`
    <p class="text-[10px] text-muted font-bold tracking-widest mb-2">RECOMPENSAS</p>
    <div class="flex justify-between text-xs"><span class="text-muted">$TICK</span><span class="text-tick font-mono font-bold">+${res.tick_reward}</span></div>
    ${farmLine}
    <div class="flex justify-between text-xs"><span class="text-muted">XP</span><span class="text-purple-400 font-mono">+${res.xp_gained}</span></div>
    <div id="result-xp-detail-auto"></div>
    <div class="flex justify-between text-xs"><span class="text-muted">Trofeos</span><span class="${win?'text-bull':'text-bear'} font-mono">${win?'+25':draw?'0':'-10'}</span></div>`;
  // Arena 3D: cartel de KO con el ganador DEL SERVIDOR (res.result)
  // y vuelta a la Arena, donde ya está visible este resultado.
  f3dEndReal(res.result);
}

