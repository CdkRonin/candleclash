// T4 ARENAS: solo para que Yordi juzgue en su A05 las arenas por raza.
// /arena?arena=elfo carga esa arena; sin el parámetro sigue la de hongo
// aprobada (Gnomo), que no se toca. Bandas de rareza, nivel, CP y drops
// no van aquí: faltan veredicto y servidor.
const CC_ARENAS_PRUEBA = {
  elfo: 'elfo-arena-v3', enano: 'enano-arena-v3', humano: 'humano-arena-v3',
  orco: 'orco-arena-v3', draconido: 'draconido-arena-v3', goblin: 'goblin-arena-v3',
  mediano: 'mediano-arena-v3', tiefling: 'tiefling-arena-v3', minotauro: 'minotauro-arena-v3',
  tabaxi: 'tabaxi-arena-v3', forjado: 'forjado-arena-v3', ciborg: 'ciborg-arena-v3',
  lagarto: 'lagarto-arena-v3', alienigena: 'alienigena-arena-v3',
};

function ccArenaPrueba(search) {
  const m = /[?&]arena=([a-z]+)/.exec(search || '');
  if (!m || !Object.prototype.hasOwnProperty.call(CC_ARENAS_PRUEBA, m[1])) return null;
  return { id: 'prueba-' + m[1], file: 'assets-3d/arenas-min/' + CC_ARENAS_PRUEBA[m[1]] + '-min.glb',
           scale: 1, topZ: 0, auto: true };
}

// Las medidas viejas de estas arenas ya no están en el código: se miden
// al cargar. Mismo ancho que la de hongo, centrada, y el suelo de pelea
// (mediana de 5 rayos cerca del centro) queda en y=0.
function ccArenaAjustar(root) {
  root.position.set(0, 0, 0);
  root.scale.setScalar(1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const s = 13.31 / (box.max.x - box.min.x);
  root.scale.setScalar(s);
  root.position.set(-(box.min.x + box.max.x) / 2 * s, 0, -(box.min.z + box.max.z) / 2 * s);
  root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const abajo = new THREE.Vector3(0, -1, 0);
  const alturas = [];
  [[0, 0], [-2, 0], [2, 0], [0, 1], [0, -1]].forEach(function (p) {
    ray.set(new THREE.Vector3(p[0], 1000, p[1]), abajo);
    const hit = ray.intersectObject(root, true)[0];
    if (hit) alturas.push(hit.point.y);
  });
  alturas.sort(function (a, b) { return a - b; });
  if (alturas.length) root.position.y = -alturas[Math.floor(alturas.length / 2)];
  root.updateMatrixWorld(true);
}
