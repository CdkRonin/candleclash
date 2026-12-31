// =============================================
// T5 EFECTOS DE HABILIDAD (2026-12-31): un personaje a la vez,
// empezando por el Elfo. Tiro Certero: flecha de luz que cruza por
// ENCIMA de las cabezas hacia el rival. Nada en el cuerpo ni en los
// golpes. Dibujada por código (sin archivos ni licencias), un solo
// plano. No toca el combate: envuelve sus funciones.
// =============================================
const CC_TIRO_MS = 550;
let ccTiroTex = null;
const ccTiros = [null, null];

function ccTiroTextura() {
  if (ccTiroTex) return ccTiroTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  const estela = g.createLinearGradient(0, 0, 220, 0);
  estela.addColorStop(0, 'rgba(105,240,174,0)');
  estela.addColorStop(1, 'rgba(105,240,174,0.95)');
  g.fillStyle = estela;
  g.beginPath(); g.moveTo(0, 32); g.lineTo(215, 23); g.lineTo(215, 41); g.closePath(); g.fill();
  g.fillStyle = '#eafff4'; // punta
  g.beginPath(); g.moveTo(256, 32); g.lineTo(206, 10); g.lineTo(220, 32); g.lineTo(206, 54); g.closePath(); g.fill();
  g.fillRect(90, 30, 125, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  ccTiroTex = tex;
  return tex;
}

function ccTiroQuitar(slot) {
  const t = ccTiros[slot];
  if (!t) return;
  ccTiros[slot] = null;
  if (f3dScene) f3dScene.remove(t.mesh);
  t.mesh.geometry.dispose();
  t.mesh.material.dispose();
}

function ccTiroCertero(slot) {
  const f = f3dFighters[slot], rival = f3dFighters[1 - slot];
  if (!f || !rival || !f.def || f.def.id !== 'elfo') return;
  if (typeof THREE === 'undefined' || !f3dScene) return;
  ccTiroQuitar(slot);
  const dir = rival.x >= f.x ? 1 : -1;
  const mat = new THREE.MeshBasicMaterial({ map: ccTiroTextura(), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }); // una sola pasada: mismo dibujo, menos trabajo
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), mat);
  mesh.scale.set(dir, 1, 1);
  mesh.renderOrder = 25;
  const t = { mesh: mesh, inicio: performance.now(), x0: f.x, x1: rival.x };
  mesh.position.set(t.x0, 1.6 * (f.scale || 1), f.z || 0);
  f3dScene.add(mesh);
  ccTiros[slot] = t;
}

function ccTiroUpdate() {
  ccTiros.forEach(function (t, slot) {
    if (!t) return;
    const k = (performance.now() - t.inicio) / CC_TIRO_MS;
    if (k >= 1) { ccTiroQuitar(slot); return; }
    t.mesh.position.x = t.x0 + (t.x1 - t.x0) * k;
    t.mesh.material.opacity = Math.min(1, (1 - k) * 3); // se apaga al llegar
  });
}

(function () {
  const habilidad = f3dFreeAbility;
  f3dFreeAbility = function (slot) {
    const salio = habilidad.apply(this, arguments);
    if (salio) { try { ccTiroCertero(slot); } catch (e) {} } // el efecto nunca rompe la pelea
    return salio;
  };
  const update = ccVfxUpdate;
  ccVfxUpdate = function () {
    ccTiroUpdate();
    return update.apply(this, arguments);
  };
  const parar = f3dFreeStop;
  f3dFreeStop = function () {
    ccTiroQuitar(0); ccTiroQuitar(1);
    return parar.apply(this, arguments);
  };
})();
