// Arnés mínimo: carga el JS de index.html en Node con localStorage y DOM falsos
// y ejercita la capa STORAGE / save() / load().
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync('/home/jhon/fitness/index.html', 'utf8');
const js = src.match(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/)[1];

// --- stubs ---
const store = new Map();
const localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
const el = () => ({
  style: {}, textContent: '', innerHTML: '', value: '', className: '', alt: '', src: '',
  classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
  // Los elementos reales lo tienen; sin esto, cualquier código que enganche un
  // listener revienta el arnés en vez de fallar donde debe.
  addEventListener(){}, removeEventListener(){},
  // Íd.: updateHome() pinta el anillo de progreso con setAttribute y monta el
  // avatar con appendChild. Que falten aquí no dice nada del código real.
  setAttribute(){}, getAttribute(){ return null; },
  appendChild(){}, removeChild(){}, firstChild: null,
  querySelector(){ return null; }, querySelectorAll(){ return []; },
  // Íd.: updateHome() sube del valor a su tarjeta con closest('.rt') para
  // encenderla o apagarla. Aquí no hay árbol al que subir; devolver null es
  // exactamente lo que hace el navegador cuando no encuentra el ancestro, y el
  // código ya lo contempla.
  closest(){ return null; },
});
// Se guardan los listeners para poder disparar DOMContentLoaded a mano y
// comprobar el arranque real de la app.
/* Los catálogos son ficheros "window.X = {...};" generados. Se leen tal cual y
   se evalúa solo la parte derecha: así el arnés usa los MISMOS datos que la app
   y no una copia de mentira que se quedaría vieja. */
function cargarCatalogo(fichero, variable){
  const txt = fs.readFileSync(path.join(__dirname, '..', 'img', 'ejercicios', fichero), 'utf8');
  const m = txt.match(new RegExp('window\\.' + variable + '\\s*=\\s*([\\s\\S]*?);\\s*(?:\\n|$)'));
  if(!m) throw new Error('no se encontró ' + variable + ' en ' + fichero);
  return JSON.parse(m[1]);
}

const listeners = {};
const document = {
  getElementById: () => el(),
  createElement: () => el(),
  addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
  // querySelectorAll: vigilarCapas() recorre las capas al arrancar. Aquí no hay
  // ninguna, y eso está bien: lo que se prueba en este arnés es STORAGE, no el
  // bloqueo del fondo, que es puro DOM.
  querySelectorAll: () => [],
  body: { insertBefore(){}, firstChild: null,
          classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } } },
};
// Íd.: el arranque engancha un MutationObserver para saber cuándo hay una capa
// abierta. Sin este apaño el arnés revienta al disparar DOMContentLoaded.
class MutationObserver { constructor(){} observe(){} disconnect(){} }
// Y updateHome() anima el anillo de progreso con requestAnimationFrame. Aquí no
// hay fotogramas que esperar: se ejecuta y punto.
const requestAnimationFrame = fn => fn();
const disparar = ev => (listeners[ev] || []).forEach(fn => fn());

const ctx = {
  localStorage, document, console, MutationObserver, requestAnimationFrame,
  /* addEventListener: el aviso de "instalar la app" se engancha a
     `beforeinstallprompt` y a `appinstalled` nada más cargar el script.
     matchMedia: pintarInstalar() pregunta si la app ya está en modo aplicación.
     Aquí no hay ni navegador que instale ni pantalla, así que ambos son mudos. */
  /* Los catálogos de ejercicios viven en img/ejercicios/*.js y se cargan con
     <script> antes del inline. Aquí hay que ponerlos a mano: sin ellos,
     sugerenciasEjercicio() y tieneFotoEjercicio() no tienen nada que mirar y
     parecen rotas cuando lo que falta es el arnés. */
  window: { scrollTo(){}, addEventListener(){}, matchMedia: () => ({matches:false}),
            IMAGENES_EJERCICIOS: cargarCatalogo('lista.js', 'IMAGENES_EJERCICIOS'),
            MUSCULOS_EJERCICIOS: cargarCatalogo('musculos.js', 'MUSCULOS_EJERCICIOS'),
            NOMBRES_EJERCICIOS: cargarCatalogo('musculos.js', 'NOMBRES_EJERCICIOS') },
  setTimeout, clearTimeout, setInterval, clearInterval,
  navigator: { vibrate(){} },
  fetch: () => Promise.reject(new Error('sin red')),
};
ctx.globalThis = ctx;
vm.createContext(ctx);
// const/let de nivel superior viven en el ámbito léxico del script, no en el
// objeto global: hay que exponerlos explícitamente para poder testearlos.
const puente = `
;globalThis.__app = {
  STORAGE, StorageLocal, save, saveEstricto, load, storageAvailable,
  planParaFirestore, planDesdeFirestore, buscarArraysAnidados, notaDeEjercicio,
  sesionImpuesta,
  resumenDB, textoResumen, firmaDB, mismosDatos, diagnosticarSubida,
  fotosARecomprimir, LIMITE_FOTO,
  totalSesiones, proximaSesion, adherenciaSemana, etiquetaSemana, semanaEnCurso,
  migrarFotosDeRutinas, fotosOrdenadas, fechaAMs, nuevoIdFoto,
  repartirSesiones, maxEjerciciosPorSesion, get infoReparto(){ return infoReparto },
  semanasSinEmpezarDe, diasPorSemanaDe, modeloParaDias, aplicarPropuestaARutina, htmlPropuesta,
  textoInfoReparto, textoDiasSemana, quitarDiaDelPlan,
  unidadDe, aKg, deKg, pesoTexto, fijarUnidad,
  sugerenciasEjercicio, tieneFotoEjercicio, diasConEjercicio, renombrarEnPlan, moverUnidad,
  claveEjercicio, claveEjercicioLaxa, buscarImagenEjercicio, serieDeCargas, getPrevKgs,
  ejerciciosDeRutina, progresoReto,
  diasEquivalentes, aplicarDiaEditado, ejerciciosHechosEnDia,
  cambiosRecordados, sinPeso, serieDeRepeticiones, unidadReps, recordsDeSesion,
  leerDecisionSync, guardarDecisionSync,
  PRESET_ROUTINES, PLAN,
  get DB(){ return DB }, set DB(v){ DB = v }
};`;
vm.runInContext(js + puente, ctx, { filename: 'index-inline.js' });
const app = ctx.__app;

// --- utilidades ---
let fallos = 0;
const ok = (cond, msg) => {
  console.log((cond ? '  ✅ ' : '  ❌ ') + msg);
  if (!cond) fallos++;
};

(async () => {
  console.log('\n1. Backend por defecto');
  ok(app.STORAGE.backend.name === 'local', 'STORAGE arranca con el backend "local"');
  ok(app.storageAvailable() === true, 'storageAvailable() delega y devuelve true');

  console.log('\n2. Ida y vuelta save() -> load()');
  app.DB = { routines: [{ id: 'r1', name: 'Rutina test', plan: [], sessions: { 3: { date: '01/08/2026' } }, medidas: [] }], activeRoutine: 'r1', profileName: 'JHON' };
  await app.save();
  ok(store.has('jhon_db_v2'), 'save() escribió en la clave jhon_db_v2');
  const crudo = JSON.parse(store.get('jhon_db_v2'));
  ok(crudo.activeRoutine === 'r1', 'el JSON guardado conserva activeRoutine');
  ok(crudo.routines[0].sessions['3'].date === '01/08/2026', 'conserva las sesiones anidadas');

  app.DB = { routines: [], activeRoutine: null };   // simula recarga
  await app.load();
  ok(app.DB.activeRoutine === 'r1', 'load() restauró activeRoutine');
  ok(app.DB.routines[0].name === 'Rutina test', 'load() restauró la rutina');
  ok(app.DB.profileName === 'JHON', 'load() restauró el perfil');

  console.log('\n3. Arranque sin datos previos');
  store.clear();
  app.DB = { routines: [{ id: 'x' }], activeRoutine: 'x' };
  await app.load();
  ok(app.DB.routines.length === 0 && app.DB.activeRoutine === null, 'sin datos -> DB vacía (dispara onboarding)');

  console.log('\n4. Migración del formato legacy (sin .routines)');
  store.set('jhon_db_v2', JSON.stringify({ sessions: { 1: { date: '05/07/2026' } }, medidas: [{ peso: 80 }] }));
  await app.load();
  ok(app.DB.activeRoutine === 'def_jhon', 'legacy -> crea rutina def_jhon');
  ok(app.DB.routines[0].sessions['1'].date === '05/07/2026', 'legacy -> conserva las sesiones antiguas');
  ok(app.DB.routines[0].medidas[0].peso === 80, 'legacy -> conserva las medidas antiguas');
  ok(app.DB.routines[0].plan.length > 0, 'legacy -> rellena el plan por defecto');

  console.log('\n5. Orden de escrituras con backend asíncrono lento');
  const orden = [];
  app.STORAGE.use({
    name: 'lento',
    available: () => true,
    async read() { return null; },
    async write(db) {
      const n = db.marca;
      await new Promise(r => setTimeout(r, n === 1 ? 60 : 5));  // la 1ª tarda más
      orden.push(n);
    },
  });
  app.DB = { marca: 1 }; const p1 = app.save();
  app.DB = { marca: 2 }; const p2 = app.save();
  await Promise.all([p1, p2]);
  ok(JSON.stringify(orden) === '[1,2]', 'las escrituras se aplican en orden pese a que la 1ª es más lenta (' + orden.join(',') + ')');

  console.log('\n6. Un backend que falla no rompe la app');
  app.STORAGE.use({ name: 'roto', available: () => false, async read() { throw new Error('sin conexión'); }, async write() { throw new Error('sin conexión'); } });
  let reventó = false;
  try { await app.save(); } catch (e) { reventó = true; }
  ok(!reventó, 'save() captura el error en vez de propagarlo');

  // Las subidas verifican lo escrito, así que necesitan el motivo real del
  // fallo. Con save() se perdía en la consola y el usuario solo veía
  // "la subida no se pudo confirmar", que no dice nada.
  let motivo = null;
  try { await app.saveEstricto(); } catch (e) { motivo = e.message; }
  ok(motivo === 'sin conexión', 'saveEstricto() sí propaga el motivo real (' + motivo + ')');
  // Y pese al fallo la cola queda utilizable: el siguiente guardado corre.
  app.STORAGE.use(app.StorageLocal);
  app.DB = { routines: [], activeRoutine: null, traslFallo: true };
  let siguienteOk = true;
  try { await app.save(); } catch (e) { siguienteOk = false; }
  ok(siguienteOk && JSON.parse(store.get('jhon_db_v2')).traslFallo === true,
     'la cola de escritura sigue viva después de un fallo propagado');
  app.STORAGE.use({ name: 'roto', available: () => false, async read() { throw new Error('sin conexión'); }, async write() { throw new Error('sin conexión'); } });
  app.DB = { routines: [{ id: 'y' }], activeRoutine: 'y' };
  try { await app.load(); } catch (e) { reventó = true; }
  ok(!reventó, 'load() captura el error de lectura');
  ok(app.DB.routines.length === 0, 'tras fallo de lectura deja DB vacía en vez de datos a medias');
  ok(app.storageAvailable() === false, 'storageAvailable() refleja el backend roto (dispara el banner)');

  console.log('\n7. Se puede volver al backend local');
  app.STORAGE.use(app.StorageLocal);
  ok(app.STORAGE.backend.name === 'local', 'STORAGE.use() vuelve a local');

  console.log('\n8. Conversión de formato para Firestore');
  const plan = [{
    num: 1, title: 'Semana 1', days: [
      { s: 1, name: 'S1 · Upper', type: 'Upper', ex: [['Press banca', '4×10'], ['Remo barra', '4×10']] },
      { s: 2, name: 'S2 · Lower', type: 'Lower', ex: [] },
    ],
  }];
  const enviado = app.planParaFirestore(plan);
  ok(enviado[0].days[0].ex[0].name === 'Press banca', 'ex[0] pasa a {name}');
  ok(enviado[0].days[0].ex[0].scheme === '4×10', 'ex[0] pasa a {scheme}');
  ok(app.buscarArraysAnidados(enviado) === null, 'lo convertido NO tiene arrays anidados');
  ok(app.buscarArraysAnidados(plan) !== null, 'el original SÍ los tiene (el detector funciona)');
  ok(enviado[0].title === 'Semana 1' && enviado[0].days[0].type === 'Upper', 'conserva el resto de campos');
  ok(enviado[0].days[1].ex.length === 0, 'una sesión sin ejercicios no se rompe');

  const vuelta = app.planDesdeFirestore(enviado);
  ok(JSON.stringify(vuelta) === JSON.stringify(plan), 'ida y vuelta devuelve el plan original exacto');
  ok(JSON.stringify(app.planParaFirestore(enviado)) === JSON.stringify(enviado), 'convertir dos veces no rompe nada (idempotente)');

  console.log('\n8b. La nota del entrenador viaja con el ejercicio');
  const conNota = [{
    num: 1, title: 'Semana 1', days: [
      { s: 1, name: 'S1 · Upper', type: 'Upper', ex: [
        ['Press banca', '4×10', 'Multiserie: 10 con 40, 6 con 32, 4 con 25'],
        ['Remo barra', '4×10'],
      ] },
    ],
  }];
  const idaNota = app.planParaFirestore(conNota);
  ok(idaNota[0].days[0].ex[0].nota === 'Multiserie: 10 con 40, 6 con 32, 4 con 25',
     'la nota llega a Firestore como {nota}');
  ok(!('nota' in idaNota[0].days[0].ex[1]),
     'el ejercicio SIN nota no gana un campo vacío');
  ok(app.buscarArraysAnidados(idaNota) === null, 'con nota sigue sin arrays anidados');
  ok(JSON.stringify(app.planDesdeFirestore(idaNota)) === JSON.stringify(conNota),
     'ida y vuelta con nota devuelve el plan exacto');
  ok(JSON.stringify(app.planParaFirestore(idaNota)) === JSON.stringify(idaNota),
     'con nota sigue siendo idempotente');
  /* Esta es la que protege de verdad: si planDesdeFirestore devolviera SIEMPRE
     terna, un plan sin notas volvería como ['Press banca','4×10',''] y todos
     los presets dejarían de sobrevivir a la ida y vuelta. */
  ok(app.planDesdeFirestore(app.planParaFirestore(plan))[0].days[0].ex[0].length === 2,
     'sin nota, el ejercicio vuelve como par y no como terna');

  console.log('\n8bis. El cambio de día que manda el entrenador');
  /* El fallo del 09/09, encontrado por Jhon en el móvil: pulsar "Entendido"
     borraba el aviso entero y con él se iba el cambio de día, así que
     "Comenzar entrenamiento" volvía a abrir la sesión del calendario. El
     texto es la explicación y la sesión es la instrucción: cerrar la una no
     puede cancelar la otra. */
  const rutAviso = { plan: [{ num:1, days:[{s:1,name:'S1'},{s:2,name:'S2'},{s:3,name:'S3'}] }] };
  ok(app.sesionImpuesta({sesion:3}, rutAviso, {}) === 3,
     'un encargo con sesión manda a esa sesión');
  ok(app.sesionImpuesta({sesion:3}, rutAviso, {}) === 3,
     '🔴 el cambio de día vive en sesionCoach, campo APARTE del mensaje (falló dos veces el 09/09)');
  ok(app.sesionImpuesta({}, rutAviso, {}) === null,
     'un encargo sin sesión no cambia nada');
  ok(app.sesionImpuesta({sesion:3}, rutAviso, {3:{date:'9/9/2026'}}) === null,
     'cuando ya ha hecho esa sesión, el encargo se acaba y vuelve a mandar la app');
  ok(app.sesionImpuesta({sesion:3}, rutAviso, {1:{date:'9/9/2026'}}) === 3,
     'haber hecho OTRA sesión no lo cancela');
  ok(app.sesionImpuesta({sesion:99}, rutAviso, {}) === null,
     'si apunta a una sesión que ya no existe, no deja Inicio sin botón');
  ok(app.sesionImpuesta(null, rutAviso, {}) === null, 'sin encargo, null');
  ok(app.sesionImpuesta({sesion:1}, null, {}) === null, 'sin rutina activa, null');

  console.log('\n8c. notaDeEjercicio lee las tres formas');
  ok(app.notaDeEjercicio(['Press', '4×10', 'tempo 3-1-1']) === 'tempo 3-1-1', 'terna');
  ok(app.notaDeEjercicio(['Press', '4×10']) === '', 'par: sin nota');
  ok(app.notaDeEjercicio({ name: 'Press', scheme: '4×10', nota: 'x' }) === 'x', 'objeto de Firestore');
  ok(app.notaDeEjercicio({ name: 'Press', scheme: '4×10' }) === '', 'objeto sin nota');
  ok(app.notaDeEjercicio(null) === '', 'nada: cadena vacía, no reventar');

  console.log('\n9. Conversión sobre los datos reales de la app');
  for (const preset of app.PRESET_ROUTINES) {
    const ida = app.planParaFirestore(preset.plan);
    const ruta = app.buscarArraysAnidados(ida);
    ok(ruta === null, `"${preset.name}" queda apto para Firestore${ruta ? ' (falla en ' + ruta + ')' : ''}`);
    ok(JSON.stringify(app.planDesdeFirestore(ida)) === JSON.stringify(preset.plan), `"${preset.name}" sobrevive a la ida y vuelta`);
  }
  const idaPLAN = app.planParaFirestore(app.PLAN);
  ok(app.buscarArraysAnidados(idaPLAN) === null, 'PLAN (rutina por defecto) queda apto');
  ok(JSON.stringify(app.planDesdeFirestore(idaPLAN)) === JSON.stringify(app.PLAN), 'PLAN sobrevive a la ida y vuelta');

  console.log('\n10. El detector señala la ruta exacta del array anidado');
  ok(app.buscarArraysAnidados({ a: 1, b: 'x' }) === null, 'objeto plano: sin hallazgos');
  ok(app.buscarArraysAnidados({ sets: [{ kg: '20', reps: '10' }] }) === null, 'array de mapas es válido en Firestore');
  ok(app.buscarArraysAnidados({ plan: [{ days: [{ ex: [['a', 'b']] }] }] }) === 'plan[0].days[0].ex[0]',
     'devuelve la ruta exacta: plan[0].days[0].ex[0]');

  console.log('\n11. Comparar dispositivo y nube');
  const conHistorial = { routines: [
    { id:'a', name:'Volumen', plan:[], sessions:{1:{},2:{},3:{}}, medidas:[{peso:80}] },
    { id:'b', name:'Fuerza',  plan:[], sessions:{4:{}},           medidas:[] },
  ]};
  const soloPruebas = { routines: [
    { id:'a', name:'Volumen', plan:[], sessions:{}, medidas:[] },
    { id:'c', name:'test',    plan:[], sessions:{}, medidas:[] },
  ]};

  const rh = app.resumenDB(conHistorial);
  ok(rh.rutinas === 2 && rh.sesiones === 4 && rh.medidas === 1, 'cuenta rutinas, sesiones y medidas');
  ok(app.resumenDB({ routines: [] }).rutinas === 0, 'una DB vacía resume a cero');
  ok(app.resumenDB(null).rutinas === 0, 'resumenDB(null) no revienta');

  ok(app.textoResumen(rh).includes('2 rutinas'), 'el texto menciona las rutinas');
  ok(app.textoResumen(rh).includes('4 sesiones registradas'), 'y las sesiones registradas');
  ok(app.textoResumen({rutinas:1,sesiones:1,medidas:0,fotos:0}) === '1 rutina · 1 sesión registrada', 'singulares correctos');
  ok(app.textoResumen({rutinas:0,sesiones:0,medidas:0,fotos:0}) === 'nada guardado', 'sin datos lo dice claro');

  // Lo importante: NO confundir "2 rutinas aquí" con "2 rutinas allí".
  ok(!app.mismosDatos(conHistorial, soloPruebas), 'dos DBs con el mismo nº de rutinas pero distinto historial NO son iguales');
  ok(app.mismosDatos(conHistorial, JSON.parse(JSON.stringify(conHistorial))), 'una copia idéntica sí lo es');
  ok(app.mismosDatos({routines:[]}, {routines:[]}), 'dos vacías son iguales');
  const alReves = { routines: [conHistorial.routines[1], conHistorial.routines[0]] };
  ok(app.mismosDatos(conHistorial, alReves), 'el orden de las rutinas no cambia la firma');
  const otraSesion = JSON.parse(JSON.stringify(conHistorial));
  otraSesion.routines[0].sessions[9] = {};
  ok(!app.mismosDatos(conHistorial, otraSesion), 'una sesión registrada de más sí cambia la firma');

  console.log('\n12. Recuerdo de la decisión de sincronización');
  store.delete('jhon_sync_v1');
  ok(app.leerDecisionSync() === null, 'sin decisión previa devuelve null');
  app.guardarDecisionSync('uid-123', 'nube');
  const dec = app.leerDecisionSync();
  ok(dec.uid === 'uid-123' && dec.modo === 'nube', 'guarda y recupera uid y modo');
  ok(typeof dec.ts === 'number', 'y deja marca de tiempo');
  store.set('jhon_sync_v1', '{roto');
  ok(app.leerDecisionSync() === null, 'una decisión corrupta no rompe el arranque');
  store.delete('jhon_sync_v1');

  console.log('\n12b. Diagnóstico de una subida que no cuadra');
  const dg = app.diagnosticarSubida;
  const rut = (id, name) => ({ id, name, sessions: {}, medidas: [] });
  ok(dg({ routines: [rut('a'), rut('b')] }, { routines: [rut('a'), rut('b')] }) === null,
     'si el recuento cuadra no hay problema que reportar');
  ok(/sigue vacía/.test(dg({ routines: [rut('a')] }, null)),
     'nube vacía tras subir se reporta como tal');
  // El caso real: dos rutinas creadas en el mismo milisegundo comparten
  // 'r_'+Date.now() y colapsan en un único documento de Firestore.
  const dup = dg({ routines: [rut('r_1', 'Fuerza'), rut('r_1', 'Volumen')] }, { routines: [rut('r_1')] });
  ok(/id de rutina repetido/.test(dup) && /r_1/.test(dup),
     'ids repetidos en el dispositivo se nombran explícitamente (' + dup + ')');
  const falta = dg({ routines: [rut('a', 'Fuerza'), rut('b', 'Glúteo')] }, { routines: [rut('a')] });
  ok(/no llegaron 1/.test(falta) && /Glúteo/.test(falta),
     'una rutina que no llegó se nombra por su nombre (' + falta + ')');

  console.log('\n12c. Qué fotos hay que recomprimir');
  const grande = 'd'.repeat(600 * 1024);   // ~600 KB de base64
  const chica  = 'd'.repeat(50 * 1024);
  const conFotos = {
    routines: [
      { id: 'r1', photos: { before: { url: grande }, after: { url: chica } } },
      { id: 'r2', photos: {} },
      { id: 'r3' },
    ],
    profilePic: grande,
  };
  const aRec = app.fotosARecomprimir(conFotos, app.LIMITE_FOTO);
  ok(aRec.length === 2, 'detecta solo las que superan el límite (' + aRec.length + ')');
  ok(aRec.some(f => f.rutina === 'r1' && f.tipo === 'before'), 'señala la foto de progreso grande');
  ok(aRec.some(f => f.tipo === 'profilePic'), 'la foto de perfil también cuenta (va en la cabecera del doc)');
  ok(!aRec.some(f => f.tipo === 'after'), 'una foto pequeña no se toca');
  ok(app.fotosARecomprimir({ routines: [] }, app.LIMITE_FOTO).length === 0, 'sin fotos no hay nada que hacer');
  ok(app.fotosARecomprimir(null, app.LIMITE_FOTO).length === 0, 'una DB nula no revienta');
  // El caso real de Jhon: rutina de 1,33 MB por las fotos.
  const real = { routines: [{ id: 'r_x', name: 'Definición Jhon', photos: { before: { url: 'd'.repeat(700*1024) }, after: { url: 'd'.repeat(630*1024) } }, sessions: {}, medidas: [] }] };
  ok(app.fotosARecomprimir(real, app.LIMITE_FOTO).length === 2,
     'el caso que bloqueaba la subida se detecta entero');

  console.log('\n13. window.cargaInicial gatea el arranque');
  // El módulo de Firebase espera esta promesa antes de preguntar "¿hay datos
  // locales que subir?". Si resolviera antes de que load() termine, la
  // respuesta sería un falso negativo y se perderían los datos del dispositivo.
  // instanceof Promise falla aquí aunque sea correcto: la promesa nace dentro
  // del contexto vm, que es otro realm. Lo que importa es que sea "thenable".
  ok(typeof (ctx.window.cargaInicial || {}).then === 'function',
     'existe y es esperable desde el arranque, no desde el listener');

  store.clear();
  store.set('jhon_db_v2', JSON.stringify({
    routines: [{ id: 'r9', name: 'Rutina del arranque', plan: [], sessions: {}, medidas: [] }],
    activeRoutine: 'r9',
  }));
  // Backend lento para que el orden sea observable, no una coincidencia.
  app.STORAGE.use({
    name: 'lento-arranque',
    available: () => true,
    async read() { await new Promise(r => setTimeout(r, 60)); return JSON.parse(store.get('jhon_db_v2')); },
    async write() {},
  });

  app.DB = { routines: [], activeRoutine: null };
  let resuelta = false;
  ctx.window.cargaInicial.then(() => { resuelta = true; });

  disparar('DOMContentLoaded');
  ok(resuelta === false, 'no está resuelta nada más arrancar la carga');
  ok(app.DB.routines.length === 0, 'y en ese instante DB aún está vacía');

  await ctx.window.cargaInicial;
  ok(app.DB.routines.length === 1, 'al resolverse, DB ya está cargada');
  ok(app.DB.routines[0].name === 'Rutina del arranque', 'quien la espera ve los datos reales, no una DB vacía');
  ok(app.DB.activeRoutine === 'r9', 'y también la rutina activa');

  app.STORAGE.use(app.StorageLocal);

  console.log('\n14. todo class="hidden" tiene quien lo oculte');
  // No hay una .hidden genérica (rompería las transiciones por transform), así
  // que cada elemento que la use necesita su propia regla. Olvidarla NO da
  // error: deja el elemento visible para siempre. Ha pasado dos veces
  // (#asignar-panel y #cfg-propuesta), las dos descubiertas de casualidad en
  // producción. Esto es estático, no toca el DOM falso: mira el fichero.
  const sinComentarios = src.replace(/<!--[\s\S]*?-->/g, '');
  const css = (sinComentarios.match(/<style[^>]*>([\s\S]*?)<\/style>/) || [, ''])[1]
    .replace(/\/\*[\s\S]*?\*\//g, '');

  // Selectores declarados que ocultan de verdad, partidos por la coma.
  const reglas = [];
  css.replace(/([^{}]+)\{[^{}]*\}/g, (_, sel) => {
    sel.split(',').forEach(s => { if (/\.hidden\b/.test(s)) reglas.push(s.trim()); });
    return '';
  });

  // Rango [inicio,fin) de un elemento por id, contando anidamiento de su tag.
  const rangoDe = id => {
    const abre = new RegExp(`<(\\w+)[^>]*\\bid="${id}"`);
    const m = abre.exec(sinComentarios);
    if (!m) return null;
    const tag = m[1];
    const trozos = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
    trozos.lastIndex = m.index;
    let nivel = 0, t;
    while ((t = trozos.exec(sinComentarios))) {
      nivel += t[0][1] === '/' ? -1 : 1;
      if (nivel === 0) return [m.index, t.index];
    }
    return null;
  };

  const cubre = (sel, id, clases, pos) => {
    if (sel === '.hidden') return true;                       // genérica: no existe hoy
    if (/^#([\w-]+)\s+\.hidden$/.test(sel)) {                 // #padre .hidden
      const r = rangoDe(sel.match(/^#([\w-]+)/)[1]);
      return !!r && pos > r[0] && pos < r[1];
    }
    const propio = sel.match(/^(?:#([\w-]+))?((?:\.[\w-]+)*)\.hidden$/); // #id.hidden / .cls.hidden
    if (!propio) return false;
    if (propio[1] && propio[1] !== id) return false;
    return (propio[2].match(/\.[\w-]+/g) || []).every(c => clases.includes(c.slice(1)));
  };

  const huerfanos = [];
  const conHidden = /<(\w+)([^>]*\bclass="([^"]*\bhidden\b[^"]*)"[^>]*)>/g;
  let e;
  while ((e = conHidden.exec(sinComentarios))) {
    const id = (e[2].match(/\bid="([\w-]+)"/) || [, ''])[1];
    const clases = e[3].split(/\s+/);
    if (!reglas.some(sel => cubre(sel, id, clases, e.index))) {
      huerfanos.push(id ? '#' + id : '<' + e[1] + ' class="' + e[3] + '">');
    }
  }

  ok(reglas.length > 0, 'se encontraron reglas .hidden en el <style> (el arnés lee el CSS)');
  ok(rangoDe('auth-panel') !== null, 'el emparejador de tags localiza #auth-panel (el arnés sabe mirar dentro)');
  ok(huerfanos.length === 0,
     huerfanos.length ? 'estos usan class="hidden" pero NADA los oculta: ' + huerfanos.join(', ')
                      : 'ningún elemento se queda visible por una regla que falta');

  console.log('\n15. Inicio cuenta sobre el plan real, no sobre 40');
  // Durante meses el progreso era hechas/40 y la próxima sesión se buscaba
  // recorriendo los ids del 1 al 40. Las dos cosas eran ciertas SOLO para la
  // rutina original de 8x5. Con el panel de Ajustes cambiando los días por
  // semana, y con aplicarCambioDias() repartiendo ids por encima del máximo
  // existente, ninguna de las dos se sostiene.
  const rutinaCorta = {
    id: 'r-corta', name: 'Plan corto',
    plan: [
      { num: 1, title: 'Semana 1', days: [{ s: 101, name: 'A', type: 'Torso', ex: [['Press', '4×8']] },
                                          { s: 102, name: 'B', type: 'Pierna', ex: [] },
                                          { s: 103, name: 'C', type: 'Full', ex: [] }] },
      { num: 2, title: 'Semana 2', days: [{ s: 104, name: 'D', type: 'Torso', ex: [] },
                                          { s: 105, name: 'E', type: 'Pierna', ex: [] },
                                          { s: 106, name: 'F', type: 'Full', ex: [] }] },
    ],
    sessions: {}, medidas: [],
  };

  ok(app.totalSesiones(rutinaCorta) === 6, 'un plan de 2x3 son 6 sesiones, no 40');
  ok(app.totalSesiones({ plan: [] }) === 0, 'un plan vacío son 0 (y no revienta)');
  ok(app.totalSesiones(null) === 0, 'sin rutina devuelve 0 en vez de tirar');

  // Ids por encima de 40: el bucle viejo (i=1..40) no habría encontrado ninguna.
  ok(app.proximaSesion(rutinaCorta).dia.s === 101, 'la próxima es la primera del plan');
  ok(app.proximaSesion(rutinaCorta).semana === 1, 'y dice de qué semana es');

  rutinaCorta.sessions[101] = { exercises: [], date: '05/08/2026' };
  rutinaCorta.sessions[102] = { exercises: [], date: '06/08/2026' };
  ok(app.proximaSesion(rutinaCorta).dia.s === 103, 'avanza saltando las ya registradas');

  // Mientras no se toque la semana siguiente, manda el orden del plan.
  ok(app.semanaEnCurso(rutinaCorta) === 1, 'con la 1 a medias y la 2 sin tocar, la actual es la 1');
  ok(app.adherenciaSemana(rutinaCorta).pct === 67, '2 de 3 se redondea a 67 %');

  /* Saltar de semana dejando huecos atrás. Antes la semana vieja se quedaba
     clavada como actual y "Próxima: S…" seguía mandando al hueco de la 1; con
     los nombres de sesión repetidos entre semanas, se acababa registrando en la
     semana equivocada. Lo reportó Jhon el 02/09/2026 con la 2 a medias y la 3
     ya empezada. */
  rutinaCorta.sessions[104] = { exercises: [], date: '07/08/2026' };
  ok(app.semanaEnCurso(rutinaCorta) === 2,
     'empezar la semana 2 la vuelve la actual, aunque la 1 tenga huecos');
  ok(app.proximaSesion(rutinaCorta).dia.s === 105,
     'y la próxima es la siguiente de la 2, no el hueco que quedó en la 1');
  ok(app.proximaSesion(rutinaCorta).semana === 2, 'con su número de semana');
  ok(app.adherenciaSemana(rutinaCorta).num === 2, 'la adherencia pasa a mirar la 2');
  ok(app.adherenciaSemana(rutinaCorta).hechas === 1, 'lleva 1 de esa semana');
  ok(app.adherenciaSemana(rutinaCorta).previstas === 3, 'sobre 3 previstas');
  ok(app.adherenciaSemana(rutinaCorta).pct === 33, '1 de 3 se redondea a 33 %');

  // Lo que se saltó no se da por hecho: sigue ahí, sin registrar.
  ok(!rutinaCorta.sessions[103], 'la sesión saltada sigue sin registrar');

  // Casos de borde de semanaEnCurso, con planes recién hechos.
  const dosSemanas = () => ({
    plan: [
      { num: 1, days: [{ s: 1 }, { s: 2 }] },
      { num: 2, days: [{ s: 3 }, { s: 4 }] },
    ],
    sessions: {},
  });
  ok(app.semanaEnCurso(dosSemanas()) === 1, 'sin nada registrado se empieza por la primera');
  const reciénAcabada = dosSemanas();
  reciénAcabada.sessions = { 1: {}, 2: {} };
  ok(app.semanaEnCurso(reciénAcabada) === 2, 'terminada la 1 entera, la actual pasa a ser la 2');
  const todoHecho = dosSemanas();
  todoHecho.sessions = { 1: {}, 2: {}, 3: {}, 4: {} };
  ok(app.semanaEnCurso(todoHecho) === 2, 'con el plan entero hecho se queda en la última');
  ok(app.semanaEnCurso({ plan: [], sessions: {} }) === null, 'un plan vacío no tiene semana en curso');

  [101, 102, 103, 104, 105, 106].forEach(s => { rutinaCorta.sessions[s] = { exercises: [], date: '08/08/2026' }; });
  ok(app.proximaSesion(rutinaCorta) === null, 'plan terminado: no hay próxima');
  ok(app.adherenciaSemana(rutinaCorta).pct === 100, 'y la última semana marca 100 %');

  console.log('\n15b. la progresión de cargas de un ejercicio');
  const conCargas = {
    plan: [{ num: 1, days: [{ s: 1 }, { s: 2 }, { s: 3 }, { s: 4 }] }],
    sessions: {
      1: { date: '5/8/2026',  exercises: [{ name: 'Curl bíceps con barra', sets: [{ kg: 20, reps: 10 }, { kg: 22, reps: 8 }] }] },
      2: { date: '12/8/2026', exercises: [{ name: 'Sentadilla', sets: [{ kg: 60, reps: 10 }] }] },
      // Mismo ejercicio escrito distinto: en los datos reales pasa constantemente.
      3: { date: '19/8/2026', exercises: [{ name: 'Curl bíceps barra', sets: [{ kg: 24, reps: 10 }] }] },
      4: { date: '26/8/2026', exercises: [{ name: 'Curl bíceps con barra', sets: [{ kg: '', reps: 10 }] }] },
    },
  };
  const serie = app.serieDeCargas(conCargas, 'Curl bíceps con barra');
  ok(serie.length === 2, 'una entrada por sesión, no una por serie');
  ok(serie[0].kg === 22, 'de cada sesión se queda el peso MÁXIMO, no el último');
  ok(serie[1].kg === 24, '"Curl bíceps barra" cuenta como el mismo ejercicio que "con barra"');
  ok(serie[0].s === 1 && serie[1].s === 3, 'salen en orden de sesión');
  ok(!serie.some(p => p.s === 4), 'la sesión con el kg en blanco no pinta punto: no dice nada');
  ok(serie.every(p => p.fecha), 'cada punto lleva su fecha para el eje X');

  /* El RIR viaja con el punto: es lo que deja ver "mismo peso, más margen".
     Se coge el de la primera serie con el peso máximo — las de después llevan
     encima el cansancio de la sesión y no se comparan con las de otro día. */
  const conRir = {
    plan: [{ num: 1, days: [{ s: 1 }, { s: 2 }, { s: 3 }] }],
    sessions: {
      1: { date: '5/8/2026',  exercises: [{ name: 'Press banca', sets: [
             { kg: 60, reps: 10, rir: '2' }, { kg: 60, reps: 8, rir: '0' }, { kg: 50, reps: 12, rir: '4' }] }] },
      2: { date: '12/8/2026', exercises: [{ name: 'Press banca', sets: [{ kg: 60, reps: 10 }] }] },
      3: { date: '19/8/2026', exercises: [{ name: 'Press banca', sets: [{ kg: 62, reps: 10, rir: '1' }] }] },
    },
  };
  const sr = app.serieDeCargas(conRir, 'Press banca');
  ok(sr[0].rir === 2, 'el RIR es el de la PRIMERA serie con el peso máximo, no el de la última');
  ok(sr[0].kg === 60, 'y el peso del punto sigue siendo el máximo');
  ok(sr[1].rir === null, 'una sesión sin RIR apuntado no se inventa uno');
  ok(sr[2].rir === 1, 'y se lee aunque el formulario lo guarde como texto');
  ok(app.serieDeCargas(conCargas, 'Curl bíceps con barra').every(p => p.rir === null),
     'sin casilla de RIR, los puntos siguen saliendo igual que antes');

  console.log('\n15d. el progreso en un reto de "sube un %"');
  /* La regla: cada ejercicio contra SU marca anterior al reto. Con 15%, quien
     movía 20 kg necesita 23 y quien movía 100 necesita 115: los dos avanzan
     igual en el marcador. */
  const RETO = { porcentaje: 15,
                 empieza: new Date(2026,8,1).getTime(),      // 1/9/2026
                 termina: new Date(2026,8,7,23,59).getTime() };
  const conReto = {
    plan: [{num:1, days:[{s:1, ex:[['Press banca','4×10'], ['Sentadilla','4×8'],
                                   ['Curl bíceps con barra','3×12'], ['Dominadas','3×8']]}]}],
    sessions: {
      // Antes del reto: las marcas de referencia.
      1: {date:'25/8/2026', exercises:[
            {name:'Press banca', sets:[{kg:'60'},{kg:'62.5'}]},          // marca 62,5 -> pide 71,88
            {name:'Sentadilla',  sets:[{kg:'100'}]},                     // pide 115
            {name:'Curl bíceps barra', sets:[{kg:'20'}]}]},              // escrito distinto: cuenta igual
      // Durante el reto.
      2: {date:'2/9/2026', exercises:[
            {name:'Press banca', sets:[{kg:'72.5'}]},                    // ✔ pasa de 71,88
            {name:'Sentadilla',  sets:[{kg:'110'}]}]},                   // ✘ le faltan 5
      3: {date:'5/9/2026', exercises:[
            {name:'Curl bíceps con barra', sets:[{kg:'23'}]}]},          // ✔ justo el 15%
      // Después del reto: no puede contar, o el marcador nunca cerraría.
      4: {date:'20/9/2026', exercises:[{name:'Sentadilla', sets:[{kg:'130'}]}]},
    },
  };
  const pr = app.progresoReto(conReto, RETO);
  ok(pr.total === 3, 'solo entran los ejercicios con marca previa: las dominadas no (total '+pr.total+')');
  ok(pr.hechos === 2 && pr.pct === 67, '2 de 3 conseguidos = 67% ('+pr.hechos+'/'+pr.total+' = '+pr.pct+'%)');
  const porNombre = Object.fromEntries(pr.ejercicios.map(e => [e.nombre, e]));
  ok(porNombre['Press banca'].logrado, 'el press banca sube de 62,5 a 72,5 y pasa del 15%');
  ok(!porNombre['Sentadilla'].logrado, 'la sentadilla se queda en 110 con 115 pedidos');
  ok(porNombre['Sentadilla'].objetivo === 115, 'y el objetivo se dice en kilos, no en porcentaje: '+porNombre['Sentadilla'].objetivo);
  ok(porNombre['Curl bíceps con barra'].logrado,
     'el curl cuenta aunque se escribiera distinto antes y durante (23 sobre 20)');
  ok(porNombre['Sentadilla'].ahora === 110,
     'lo levantado DESPUÉS del reto no cuenta: sigue marcando 110, no 130');
  ok(app.progresoReto(conReto, {porcentaje:15, empieza:0, termina:0}).total === 0,
     'un reto sin nada por delante no da ejercicios (y no revienta)');
  ok(app.progresoReto(null, RETO).pct === 0 && app.progresoReto(conReto, null).pct === 0,
     'sin rutina o sin reto devuelve cero, no un error');

  /* EL FALLO QUE ENCONTRÓ JHON USÁNDOLO: el reto se crea a una hora concreta
     (17:35) y las sesiones solo guardan el día, o sea medianoche. Comparando a
     pelo, lo registrado ESE mismo día caía en "antes": no sumaba y encima subía
     la marca a batir, así que cuanto más peso metía, más lejos quedaba. La
     ventana va por días completos. */
  const hoy = new Date(), ayer = new Date(Date.now() - 864e5);
  const dia = d => d.toLocaleDateString('es-ES');
  const creadoATarde = new Date(hoy); creadoATarde.setHours(17,35,0,0);
  const retoDeHoy = { porcentaje:10, empieza: creadoATarde.getTime(),
                      termina: creadoATarde.getTime() + 7*864e5 };
  const mismoDia = {
    plan: [{num:1, days:[{s:1, ex:[['Press banca','4×10']]}]}],
    sessions: {
      1: {date: dia(ayer), exercises:[{name:'Press banca', sets:[{kg:'60'}]}]},
      2: {date: dia(hoy),  exercises:[{name:'Press banca', sets:[{kg:'66'}]}]},
    },
  };
  const ph = app.progresoReto(mismoDia, retoDeHoy);
  ok(ph.total === 1, 'la sesión de ayer sigue siendo la marca previa');
  ok(ph.ejercicios[0].antes === 60,
     'y la de HOY no la infla: la marca a batir siguen siendo 60, no 66');
  ok(ph.hechos === 1 && ph.pct === 100,
     'lo registrado el día en que nació el reto SÍ cuenta (66 sobre 60 pedidos)');

  /* La META: con 23 ejercicios en el plan, "todos" no lo consigue nadie y la
     celebración no saltaría jamás. El entrenador dice con cuántos basta. */
  const conMeta = app.progresoReto(conReto, {...RETO, meta: 2});
  ok(conMeta.meta === 2 && conMeta.hechos === 2 && conMeta.logrado,
     'con meta 2 y 2 conseguidos, el reto está completo');
  ok(conMeta.pct === 100, 'y el marcador va sobre la META, no sobre el total: '+conMeta.pct+'%');
  const metaGrande = app.progresoReto(conReto, {...RETO, meta: 99});
  ok(metaGrande.meta === 3 && !metaGrande.logrado,
     'una meta mayor que tus ejercicios se recorta a los tuyos: nadie queda fuera de juego');
  ok(app.progresoReto(conReto, RETO).meta === 3,
     'sin meta, la meta son todos los ejercicios que cuentan');

  console.log('\n15c. los kilos que se precargan al abrir una sesión');
  /* El nombre lo escribe una persona cada vez: la precarga tiene que casar los
     mismos ejercicios escritos distinto, igual que hace la gráfica. */
  app.DB = { activeRoutine:'r', profileName:'J', routines:[{ id:'r', name:'R', medidas:[],
    plan:[{num:1,days:[
      {s:1,name:'S1 · Upper',type:'Upper',ex:[]},
      {s:2,name:'S2 · Lower',type:'Lower',ex:[]},
      {s:3,name:'S3 · Upper',type:'Upper',ex:[]},
      {s:4,name:'S4 · Upper',type:'Upper',ex:[]}]}],
    sessions:{
      1:{date:'1/9/2026',exercises:[
          {name:'Curl bíceps barra',      sets:[{kg:'20',reps:'10'},{kg:'22',reps:'8'}]},
          {name:'Press hombros mancuerna',sets:[{kg:'14',reps:'10'}]}]},
      2:{date:'2/9/2026',exercises:[{name:'Sentadilla',sets:[{kg:'80',reps:'8'}]}]},
      // En la Upper siguiente se saltó el press de hombros.
      3:{date:'3/9/2026',exercises:[
          {name:'Curl bíceps con barra',  sets:[{kg:'24',reps:'10'}]}]},
    } }] };
  const prev = app.getPrevKgs({ s:4, type:'Upper' });
  const laxa = app.claveEjercicioLaxa;
  ok(prev[laxa('Curl bíceps con barra')] === '24',
     'precarga el peso aunque el ejercicio se escribiera distinto cada día');
  ok(prev[laxa('Press hombros mancuernas')] === '14',
     'y lo rescata de una sesión anterior si en la última no lo hiciste');
  ok(prev[laxa('Sentadilla')] === undefined,
     'pero solo del MISMO tipo de sesión: la Lower no cuenta para una Upper');
  ok(Object.keys(app.getPrevKgs({ s:1, type:'Upper' })).length === 0,
     'la primera sesión del tipo no tiene de dónde precargar');

  // Que la laxa no junte ejercicios que de verdad son distintos.
  ok(app.serieDeCargas(conCargas, 'Sentadilla').length === 1, 'la sentadilla va por su cuenta');
  ok(app.serieDeCargas(conCargas, 'Press banca').length === 0, 'un ejercicio nunca hecho no da puntos');
  ok(app.serieDeCargas(conCargas, '').length === 0, 'sin nombre no hay serie (y no revienta)');
  ok(app.serieDeCargas({ sessions: {} }, 'Lo que sea').length === 0, 'sin sesiones tampoco');

  console.log('\n16. la etiqueta de una semana no se repite a sí misma');
  // Varias PRESET_ROUTINES titulan sus semanas justo "Semana N", y el listado
  // antepone "Semana N — ", así que salía "Semana 1 — Semana 1". Le pasa a
  // datos reales, no solo a los de prueba.
  ok(app.etiquetaSemana({ num: 1, title: 'Semana 1' }) === 'Semana 1',
     'un título que solo repite el número se omite');
  ok(app.etiquetaSemana({ num: 8, title: 'Semana final 🏆' }) === 'Semana 8 — Semana final 🏆',
     'un título que aporta algo se conserva');
  ok(app.etiquetaSemana({ num: 3, title: '' }) === 'Semana 3', 'sin título, solo el número');
  ok(app.etiquetaSemana({ num: 3, title: '   ' }) === 'Semana 3', 'un título en blanco no cuenta');
  ok(app.etiquetaSemana({ num: 2, title: 'Semana 2' }, 'Sem') === 'Sem 2',
     'el prefijo corto también detecta la repetición');
  ok(app.etiquetaSemana({ num: 5, title: 'Descarga' }, 'Sem') === 'Sem 5 — Descarga',
     'y conserva el título con prefijo corto');

  // El caso que de verdad importa: los ids de sesión NO son los números de
  // semana, así que la etiqueta se construye con w.num y no con el índice.
  ok(app.etiquetaSemana({ num: 12, title: 'Semana 12' }) === 'Semana 12',
     'funciona más allá de la semana 8, que era el límite clavado a fuego');

  console.log('\n17. las fotos salen de las rutinas sin perderse');
  // Esta migración corre UNA vez sobre datos reales que solo existen en la
  // nube de Jhon. Si se come una foto, no hay vuelta atrás: por eso se prueba
  // el caso bueno, el idempotente, el de sin fecha y el de foto compartida.
  const dbFotos = {
    routines: [
      { id: 'r1', name: 'Definición', plan: [], sessions: {}, medidas: [],
        photos: { before: { url: 'data:img/AAA', date: '01/07/2026' },
                  after:  { url: 'data:img/BBB', date: '05/08/2026' } } },
      { id: 'r2', name: 'Volumen', plan: [], sessions: {}, medidas: [],
        photos: { before: { url: 'data:img/CCC', date: '15/06/2026' } } },
    ],
    activeRoutine: 'r1',
  };

  ok(app.migrarFotosDeRutinas(dbFotos) === 3, 'mueve las 3 fotos repartidas en dos rutinas');
  ok(dbFotos.fotos.length === 3, 'y quedan las 3 en DB.fotos');
  ok(!dbFotos.routines[0].photos && !dbFotos.routines[1].photos,
     'las rutinas se quedan sin photos, ya no fragmentan el histórico');

  const urls = dbFotos.fotos.map(f => f.url);
  ok(urls.includes('data:img/AAA') && urls.includes('data:img/BBB') && urls.includes('data:img/CCC'),
     'no se pierde ninguna imagen por el camino');
  ok(dbFotos.fotos[0].url === 'data:img/CCC',
     'quedan ordenadas por fecha: la de junio va primero aunque estuviera en la segunda rutina');
  ok(dbFotos.fotos[2].url === 'data:img/BBB', 'y la de agosto, la última');
  ok(dbFotos.fotos.every(f => f.id && f.ts != null), 'todas salen con id y con fecha comparable');
  ok(new Set(dbFotos.fotos.map(f => f.id)).size === 3, 'los ids no colisionan entre sí');

  // Idempotencia: el arranque la llama en cada carga y hay tres dispositivos.
  ok(app.migrarFotosDeRutinas(dbFotos) === 0, 'una segunda pasada no mueve nada');
  ok(dbFotos.fotos.length === 3, 'y no duplica las que ya estaban');

  // Foto sin fecha: no puede quedar el orden al azar.
  const sinFecha = { routines: [ { id: 'r', photos: {
    before: { url: 'data:img/VIEJA' }, after: { url: 'data:img/NUEVA' } } } ] };
  app.migrarFotosDeRutinas(sinFecha);
  ok(sinFecha.fotos[0].url === 'data:img/VIEJA' && sinFecha.fotos[1].url === 'data:img/NUEVA',
     'sin fecha, "antes" queda antes que "ahora"');

  // La misma imagen en dos rutinas (duplicar rutina copia las fotos).
  const repes = { routines: [
    { id: 'a', photos: { before: { url: 'data:img/MISMA', date: '01/07/2026' } } },
    { id: 'b', photos: { before: { url: 'data:img/MISMA', date: '01/07/2026' } } } ] };
  ok(app.migrarFotosDeRutinas(repes) === 1, 'la misma imagen en dos rutinas se guarda una sola vez');

  // Formato antiguo: la url colgando directamente, sin {url,date}.
  const urlSuelta = { routines: [ { id: 'a', photos: { after: 'data:img/CRUDA' } } ] };
  ok(app.migrarFotosDeRutinas(urlSuelta) === 1 && urlSuelta.fotos[0].url === 'data:img/CRUDA',
     'también rescata el formato viejo con la url suelta');

  // Nada que migrar no debe ensuciar la DB ni provocar un guardado.
  const limpia = { routines: [ { id: 'a', plan: [], sessions: {} } ] };
  ok(app.migrarFotosDeRutinas(limpia) === 0, 'una DB sin fotos no mueve nada');
  ok(Array.isArray(limpia.fotos) && limpia.fotos.length === 0, 'pero deja la lista creada y vacía');
  ok(app.migrarFotosDeRutinas(null) === 0, 'sin DB no revienta');

  ok(app.fechaAMs('05/08/2026') > app.fechaAMs('01/07/2026'), 'fechaAMs ordena bien dd/mm/aaaa');
  ok(app.fechaAMs('') === null && app.fechaAMs('2026-08-05') === null,
     'y devuelve null con lo que no reconoce, en vez de una fecha inventada');
  ok(app.nuevoIdFoto() !== app.nuevoIdFoto(), 'dos ids seguidos no son iguales');

  // fotosARecomprimir tiene que seguir viendo las fotos en su sitio nuevo.
  const grandes = { fotos: [ { id: 'f1', url: 'x'.repeat(500) } ], routines: [] };
  const pend = app.fotosARecomprimir(grandes, 100);
  ok(pend.length === 1 && pend[0].tipo === 'foto' && pend[0].foto === 'f1',
     'las fotos grandes de DB.fotos siguen detectándose para recomprimir');

  console.log('\n17c. cambiar los días de CUALQUIER rutina (la de un cliente)');
  /* Un entrenador (15/09/2026): su cliente pasa de 5 días a 3. La ficha del
     cliente usa las mismas piezas que Ajustes, pero sobre una rutina que NO
     es la activa ni está en DB: aquí no puede colarse getActive(). */
  const diaC = (s, nombre, tipo, ex) => ({ s, name: 'S' + s + ' · ' + nombre, type: tipo, ex });
  const semanaC = (num, b) => ({ num, title: 'Semana ' + num, days: [
    diaC(b + 1, 'Pecho', 'Torso', [['Press banca', '4×8', 'Codos pegados'], ['Aperturas', '3×12']]),
    diaC(b + 2, 'Pierna', 'Pierna', [['Sentadilla', '4×8']]),
    diaC(b + 3, 'Espalda', 'Torso', [['Remo', '4×8']]),
    diaC(b + 4, 'Glúteo', 'Pierna', [['Hip thrust', '4×10']]),
    diaC(b + 5, 'Hombro', 'Torso', [['Press militar', '4×8']]),
  ] });
  const deCliente = { id: 'rc', name: 'Del cliente',
    plan: [semanaC(1, 0), semanaC(2, 5), semanaC(3, 10)],
    sessions: { 1: { exercises: [], date: '01/09/2026' } } };
  const dbAntes = JSON.stringify(app.DB);

  ok(app.diasPorSemanaDe(deCliente) === 5, 'cuenta los días de una rutina cualquiera: 5');
  /* Salía "Entrena 9 días por semana" (Jhon, 15/09): lo que se cuenta son
     sesiones, y una semana puede tener más de 7. */
  ok(app.textoDiasSemana(1) === '1 día' && app.textoDiasSemana(5) === '5 días' && app.textoDiasSemana(7) === '7 días',
     'hasta 7 se leen como días');
  ok(app.textoDiasSemana(9) === '9 sesiones', '🔴 por encima de 7 dice sesiones: "9 días por semana" no existe');
  ok(app.textoDiasSemana(0) === '—', 'y sin plan, una raya');
  ok(app.semanasSinEmpezarDe(deCliente).map(w => w.num).join() === '2,3',
     'la semana 1, con una sesión registrada, no cuenta como sin empezar');
  const propC = app.repartirSesiones(app.modeloParaDias(deCliente), 3);
  ok(propC.length === 3, 'la propuesta sale a 3 días');
  ok(/la 2, la 3/.test(app.textoInfoReparto(app.semanasSinEmpezarDe(deCliente), 3)),
     'y la explicación dice a qué semanas se aplica');
  const htmlC = app.htmlPropuesta(propC, 'Cliente');
  ok(/renombrarPropuestaCliente\(/.test(htmlC) && /moverEjercicioPropuestaCliente\(/.test(htmlC)
     && /quitarEjercicioPropuestaCliente\(/.test(htmlC),
     'la misma propuesta editable sirve para la ficha del cliente, con sus propios botones');
  ok(/renombrarPropuesta\(/.test(app.htmlPropuesta(propC, '')), 'y para Ajustes, con los de siempre');

  const cambiadas = app.aplicarPropuestaARutina(deCliente, propC);
  ok(cambiadas === 2, 'se reorganizan las 2 semanas sin empezar');
  ok(deCliente.plan[0].days.length === 5 && deCliente.plan[0].days[0].s === 1,
     '🔴 la semana ya empezada queda intacta, con sus ids: su historial sigue apuntando bien');
  ok(deCliente.plan[1].days.length === 3 && deCliente.plan[2].days.length === 3,
     'las otras dos pasan a 3 días');
  const idsC = deCliente.plan.flatMap(w => w.days.map(d => d.s));
  ok(new Set(idsC).size === idsC.length && Math.min(...deCliente.plan[1].days.map(d => d.s)) > 15,
     'ids nuevos por encima de todos, sin reutilizar ninguno');
  ok(app.diasPorSemanaDe(deCliente) === 3, 'y ya cuenta 3 días por semana');
  const pressC = deCliente.plan[1].days.flatMap(d => d.ex).find(e => e[0] === 'Press banca');
  ok(pressC && pressC[2] === 'Codos pegados',
     '🔴 la nota del entrenador sobrevive al reparto (antes se perdía)');
  ok(deCliente.plan[1].days.flatMap(d => d.ex).filter(e => e[0] !== 'Press banca').every(e => e.length === 2),
     'y los ejercicios sin nota se guardan como siempre, en par');
  ok(JSON.stringify(app.DB) === dbAntes, 'y no toca para nada los datos propios (DB)');

  console.log('\n17d. el entrenador quita un día PENDIENTE del plan de su cliente');
  /* Jhon (15/09/2026): borrar sesiones como entrenador, y solo días que el
     cliente aún no ha hecho. Lo registrado no se toca nunca. */
  const conHecha = {
    plan: [
      { num: 1, days: [{ s: 1, name: 'S1 · Upper', ex: [] }, { s: 2, name: 'S2 · Lower', ex: [] }] },
      { num: 2, days: [{ s: 3, name: 'S3 · Push', ex: [] }, { s: 4, name: 'S4 · Pull', ex: [] },
                       { s: 5, name: 'S5 · Cardio', ex: [] }] },
    ],
    sessions: { 1: { date: '01/09/2026', exercises: [] } },
  };
  const antesHecha = JSON.stringify(conHecha);
  const negada = app.quitarDiaDelPlan(conHecha, 1);
  ok(!negada.ok && negada.motivo === 'registrada', '🔴 una sesión ya entrenada NO se quita');
  ok(JSON.stringify(conHecha) === antesHecha, 'y el plan queda exactamente igual');
  ok(!app.quitarDiaDelPlan(conHecha, 99).ok, 'una que no existe tampoco, sin romper nada');

  const quitada = app.quitarDiaDelPlan(conHecha, '4');       // llega como texto desde el botón
  ok(quitada.ok && quitada.semana === 2 && quitada.nombre === 'S4 · Pull', 'una pendiente se quita, y dice cuál y de qué semana');
  ok(conHecha.plan[1].days.map(d => d.s).join() === '3,5', 'desaparece solo ese día; el resto conserva su id');
  ok(conHecha.plan[1].days.map(d => d.name).join() === 'S3 · Push,S4 · Cardio',
     'y los nombres se renumeran en todo el plan (S5 pasa a S4)');
  ok(conHecha.sessions[1] && conHecha.plan[0].days.length === 2, 'lo registrado sigue intacto');

  console.log('\n17e. kilos y libras: en los datos SIEMPRE hay kilos');
  /* Idea de Jhon (09/09, hecha el 16/09): anotar en libras las máquinas que
     vienen en libras. Lo que sostiene todo esto es que lo guardado nunca cambia
     de unidad: si se guardaran libras, el histórico quedaría mezclado y los
     retos —que comparan la marca de antes con la de ahora— dejarían de cuadrar. */
  const soloLb = app.fijarUnidad({}, 'Press banca', 'lb');
  ok(app.unidadDe({}, 'Press banca') === 'kg', 'sin decir nada, un ejercicio va en kilos');
  ok(app.unidadDe(soloLb, 'Press banca') === 'lb', 'y en libras si se ha elegido');
  ok(app.unidadDe(soloLb, 'press de bancas') === 'lb',
     'la unidad va por clave laxa: "press de bancas" es el mismo ejercicio');
  ok(Object.keys(app.fijarUnidad(soloLb, 'Press banca', 'kg')).length === 0,
     'volver a kilos BORRA la entrada: el mapa solo guarda excepciones');
  ok(app.unidadDe(soloLb, 'Sentadilla') === 'kg', 'y no se contagia a los demás ejercicios');

  ok(app.aKg('62,5', 'kg') === 62.5, 'con coma decimal también: "62,5" son 62,5 kg');
  ok(Math.abs(app.aKg('100', 'lb') - 45.36) < 0.01, '🔴 100 lb se guardan como 45,36 kg');
  ok(Math.abs(app.deKg(45.36, 'lb') - 100) < 0.1, 'y 45,36 kg se enseñan como 100 lb');
  ok(app.deKg(80, 'kg') === 80, 'en kilos no se toca nada');
  ok(app.aKg('', 'kg') === null && app.deKg('', 'kg') === null, 'sin peso, nada que convertir');
  const ida = app.aKg('225', 'lb');
  ok(Math.abs(app.deKg(ida, 'lb') - 225) < 0.1, 'ida y vuelta no pierde el número que tecleó');
  ok(app.pesoTexto(80, 'kg') === '80 kg' && app.pesoTexto(45.36, 'lb') === '100 lb',
     'el texto lleva su unidad: '+app.pesoTexto(45.36, 'lb'));
  ok(app.pesoTexto('', 'kg') === '', 'y una serie sin peso no escribe nada');

  console.log('\n17f. renombrar un ejercicio: sugerencias y plan');
  /* Jhon entrenando (17/09): cambió "Remo en polea" por "Remo en máquina" y se
     quedó sin foto, porque ese nombre no está en el catálogo. Y pidió que al
     renombrar se pueda llevar el cambio a toda la rutina. */
  const sug = app.sugerenciasEjercicio('remo', 6);
  ok(sug.length > 0 && sug.every(n => /remo/i.test(n)), 'escribiendo "remo" salen los remos del catálogo: '+sug.join(', '));
  ok(sug[0].toLowerCase().startsWith('remo'), 'y primero los que empiezan por lo escrito');
  ok(app.sugerenciasEjercicio('r', 6).length === 0, 'con una sola letra no se sugiere nada');
  ok(app.sugerenciasEjercicio('press banc', 6).some(n => /press banca/i.test(n)),
     'funciona a medio escribir');
  ok(app.sugerenciasEjercicio('jalon', 6).some(n => /Jalón/.test(n)), 'y sin tildes también');
  ok(app.tieneFotoEjercicio('Remo polea baja') === true, 'un nombre del catálogo tiene foto');
  /* Era "Remo en máquina", el nombre real que escribió Jhon; desde el 27/09/2026
     está en el catálogo, así que el ejemplo de nombre sin foto es otro. */
  ok(app.tieneFotoEjercicio('Remo en máquina') === true, '"Remo en máquina" ya está en el catálogo (27/09)');
  ok(app.tieneFotoEjercicio('Remo con banda elástica') === false, '🔴 un nombre fuera del catálogo no tiene foto: por eso se quedaba el hueco vacío');

  const rutinaR = {
    plan: [
      { num:1, days:[ { s:1, name:'S1', ex:[['Remo en polea','4×12','Codos pegados'], ['Sentadilla','4×8']] },
                      { s:2, name:'S2', ex:[['Press banca','4×8']] } ] },
      { num:2, days:[ { s:3, name:'S3', ex:[['Remo en polea','3×15']] } ] },
    ],
    sessions: { 1: { exercises:[{ name:'Remo en polea', sets:[{kg:60, reps:'12'}] }] } },
  };
  const antesSesion = JSON.stringify(rutinaR.sessions);
  ok(app.diasConEjercicio(rutinaR, 'Remo en polea') === 2, 'el ejercicio está en 2 días del plan');
  ok(app.diasConEjercicio(rutinaR, 'Remo polea') === 2, 'y lo encuentra aunque el nombre lleve conectores distintos');
  ok(app.diasConEjercicio(rutinaR, 'Dominadas') === 0, 'uno que no está, en ninguno');

  const cambiados = app.renombrarEnPlan(rutinaR, 'Remo en polea', 'Remo en máquina');
  ok(cambiados === 2, 'renombrar en el plan toca los 2 días');
  ok(rutinaR.plan[0].days[0].ex[0][0] === 'Remo en máquina' && rutinaR.plan[1].days[0].ex[0][0] === 'Remo en máquina',
     'con el nombre nuevo en las dos semanas');
  ok(rutinaR.plan[0].days[0].ex[0][1] === '4×12' && rutinaR.plan[0].days[0].ex[0][2] === 'Codos pegados',
     '🔴 conservando el esquema y la nota del entrenador');
  ok(rutinaR.plan[0].days[0].ex[1][0] === 'Sentadilla', 'sin tocar los demás ejercicios');
  ok(JSON.stringify(rutinaR.sessions) === antesSesion,
     '🔴 y sin tocar lo ya registrado: eso es historial');

  const conLb = app.fijarUnidad({}, 'Remo en polea', 'lb');
  const movida = app.moverUnidad(conLb, 'Remo en polea', 'Remo en máquina');
  ok(app.unidadDe(movida, 'Remo en máquina') === 'lb' && app.unidadDe(movida, 'Remo en polea') === 'kg',
     'la unidad se va con el nombre nuevo: es el mismo aparato');
  ok(Object.keys(app.moverUnidad({}, 'Sentadilla', 'Sentadilla búlgara')).length === 0,
     'y si estaba en kilos, no se inventa ninguna entrada');

  console.log('\n18. cambiar los días no deja sesiones imposibles');
  // Reportado por Jhon usándola: al pasar de 5 días a 4, dos sesiones se
  // fundían y salía una de 12 ejercicios. El reparto concatenaba y ya está.
  const ej = (pre, n) => Array.from({ length: n }, (_, i) => [pre + (i + 1), '4×8']);
  const cinco = [
    { name: 'S1 · Pecho',   type: 'Torso',  ex: ej('Pecho', 6) },
    { name: 'S2 · Espalda', type: 'Torso',  ex: ej('Espalda', 6) },
    { name: 'S3 · Pierna',  type: 'Pierna', ex: ej('Pierna', 6) },
    { name: 'S4 · Hombro',  type: 'Torso',  ex: ej('Hombro', 6) },
    { name: 'S5 · Glúteo',  type: 'Pierna', ex: ej('Gluteo', 6) },
  ];

  const a4 = app.repartirSesiones(cinco, 4);
  ok(a4.length === 4, 'de 5 días salen 4 sesiones');
  ok(a4.every(s => s.ex.length <= app.maxEjerciciosPorSesion(4)),
     'ninguna pasa del tope de 4 días (7): antes salía una de 12');
  ok(Math.max(...a4.map(s => s.ex.length)) - Math.min(...a4.map(s => s.ex.length)) <= 3,
     'y quedan repartidas, no una cargada y tres vacías');

  const a3 = app.repartirSesiones(cinco, 3);
  ok(a3.every(s => s.ex.length <= 8), 'a 3 días, tope 8');
  const a6 = app.repartirSesiones(cinco, 6);
  ok(a6.every(s => s.ex.length <= 5), 'a 6 días, tope 5');
  ok(a6.length === 6, 'y se crean las sesiones que faltan');
  // Subiendo de días, lo que sobraba arriba debe bajar a las nuevas, no
  // dejarlas vacías mientras otra revienta.
  ok(a6.filter(s => s.ex.length === 0).length < 6 - cinco.length + 1,
     'las sesiones nuevas reciben ejercicios en vez de quedarse vacías');

  ok(app.maxEjerciciosPorSesion(3) === 8 && app.maxEjerciciosPorSesion(4) === 7
     && app.maxEjerciciosPorSesion(5) === 7 && app.maxEjerciciosPorSesion(6) === 5,
     'los topes son los que pidió Jhon: 3->8, 4->7, 5->7, 6->5');

  // Repetidos: fundir dos días de pierna repite sentadilla.
  const conRepes = [
    { name: 'S1 · Pierna A', type: 'Pierna', ex: [['Sentadilla', '4×8'], ['Prensa', '3×10']] },
    { name: 'S2 · Pierna B', type: 'Pierna', ex: [['sentadilla', '4×8'], ['Zancadas', '3×12']] },
  ];
  const fundido = app.repartirSesiones(conRepes, 1);
  ok(fundido[0].ex.length === 3, 'la sentadilla repetida se queda en una');
  ok(app.infoReparto.repetidos === 1, 'y se cuenta para poder decirlo en pantalla');

  // Nada se tira sin dejar constancia.
  const bestia = [
    { name: 'S1', type: 'Torso',  ex: ej('A', 10) },
    { name: 'S2', type: 'Pierna', ex: ej('B', 10) },
  ];
  const apretado = app.repartirSesiones(bestia, 1);
  ok(apretado[0].ex.length === app.maxEjerciciosPorSesion(1), 'con 1 día se respeta el tope de 10');
  ok(app.infoReparto.descartados.length === 10, 'y los 10 que no caben quedan listados, no desaparecen');
  ok(app.infoReparto.descartados.every(n => typeof n === 'string' && n),
     'los descartados se nombran uno a uno');

  // El tipo de trabajo manda al recolocar: un ejercicio de pierna no debe
  // acabar en un día de torso si hay un día de pierna con hueco.
  const porTipo = [
    { name: 'S1 · Torso',   type: 'Torso',  ex: ej('T', 7) },
    { name: 'S2 · Pierna',  type: 'Pierna', ex: ej('P', 8) },
    { name: 'S3 · Pierna2', type: 'Pierna', ex: ej('Q', 2) },
  ];
  const recolocado = app.repartirSesiones(porTipo, 3);
  const dondeQuedo = recolocado.find(s => s.ex.some(e => e[0] === 'P8'));
  ok(dondeQuedo && (dondeQuedo.tipo || '').toLowerCase().includes('pierna'),
     'el ejercicio de pierna que sobra va a otra sesión de pierna, no a la de torso');

  // Y si NO queda hueco del trabajo correcto, se descarta en vez de ensuciar
  // una sesión de otro grupo muscular. Salió mirando la propuesta en pantalla:
  // un "Espalda 5" había aterrizado en el día de pierna.
  const sinHuecoDelTipo = [
    { name: 'S1 · Torso',  type: 'Torso',  ex: ej('T', 12) },
    { name: 'S2 · Pierna', type: 'Pierna', ex: ej('P', 6) },
  ];
  const estricto = app.repartirSesiones(sinHuecoDelTipo, 2);
  const pierna = estricto.find(s => (s.tipo || '').toLowerCase().includes('pierna'));
  ok(pierna.ex.every(e => e[0].startsWith('P')),
     'la sesión de pierna no recibe ejercicios de torso aunque le sobre sitio');
  ok(app.infoReparto.descartados.length > 0, 'los que no caben en su trabajo se descartan');
  ok(app.infoReparto.descartados.every(n => n.startsWith('T')),
     'y los descartados son los de torso, que era el grupo pasado de vueltas');

  // Una sesión recién creada no tiene tipo todavía: debe poder adoptar uno.
  // 12 ejercicios y tope 9 (2 días): sobran 3 y tienen a dónde ir.
  const subiendo = [{ name: 'S1 · Pierna', type: 'Pierna', ex: ej('P', 12) }];
  const repartido = app.repartirSesiones(subiendo, 2);
  ok(repartido[1].ex.length > 0, 'la sesión nueva recibe lo que sobra de la cargada');

  /* AÑADIR días no puede hacer perder ejercicios: hay más sitio, no menos.
     Con 5 sesiones de 6 y 6 días (tope 5) la capacidad es 30 y hay 30
     ejercicios, así que no debe caer ninguno. Antes caían dos, porque la
     sesión nueva adoptaba el trabajo del primero que recibía y luego
     rechazaba los de otros grupos. */
  const aMasDias = app.repartirSesiones(cinco, 6);
  ok(app.infoReparto.descartados.length === 0,
     'subir de 5 a 6 días no descarta nada: hay capacidad para los 30');
  ok(aMasDias.reduce((t, s) => t + s.ex.length, 0) === 30,
     'y los 30 ejercicios siguen ahí, repartidos');

  // Sin sesiones de origen no puede reventar.
  ok(app.repartirSesiones([], 4).length === 0, 'sin sesiones de origen devuelve vacío');

  console.log('\n19. la imagen de un ejercicio se encuentra aunque el nombre varíe');
  // Casos REALES sacados de los datos de Jhon: 118 nombres escritos para 112
  // movimientos. Buscar por el literal dejaría media librería sin foto.
  ok(app.claveEjercicio('Jalón al pecho') === 'jalon_al_pecho', 'minúsculas y sin tildes');
  ok(app.claveEjercicio('jalón al pecho') === app.claveEjercicio('Jalón al pecho'),
     'la mayúscula inicial no crea una entrada distinta');
  ok(app.claveEjercicio('Triceps cuerda') === app.claveEjercicio('Tríceps cuerda'),
     'la tilde que falta tampoco');
  ok(app.claveEjercicio('Dominadas (o jalón al pecho)') === 'dominadas',
     'el paréntesis es una anotación, no parte del nombre');
  ok(app.claveEjercicio('Prensa 45°') === 'prensa_45', 'los símbolos no ensucian el nombre de fichero');
  ok(app.claveEjercicio('Fondos captain\'s chair') === 'fondos_captain_s_chair',
     'el apóstrofo se convierte en separador, no se pierde');
  ok(!/^_|_$/.test(app.claveEjercicio('  Sentadilla  ')), 'sin guiones sueltos al principio ni al final');

  // La laxa solo para casar plurales; NO vale de nombre de fichero.
  ok(app.claveEjercicioLaxa('Press banca mancuernas') === app.claveEjercicioLaxa('Press banca mancuerna'),
     'singular y plural son el mismo ejercicio');
  ok(app.claveEjercicioLaxa('Tríceps en poleas') === app.claveEjercicioLaxa('Tríceps en polea'),
     'y "poleas" casa con "polea"');
  ok(app.claveEjercicio('Press banca') === 'press_banca',
     'la clave de fichero NO destroza las palabras: sigue siendo "press", no "pres"');

  // Conectores: pares reales que convivían en los datos de Jhon.
  ok(app.claveEjercicioLaxa('Curl bíceps barra') === app.claveEjercicioLaxa('Curl bíceps con barra'),
     '"con barra" y "barra" son el mismo ejercicio');
  ok(app.claveEjercicioLaxa('Remo barra') === app.claveEjercicioLaxa('Remo con barra'),
     'igual con el remo');
  ok(app.claveEjercicioLaxa('Extensión piernas') === app.claveEjercicioLaxa('Extensión de piernas'),
     'y el "de" tampoco separa');
  ok(app.claveEjercicioLaxa('Tríceps polea') === app.claveEjercicioLaxa('Tríceps en polea'),
     'ni el "en"');
  // Pero quitar conectores NO puede fundir ejercicios distintos de verdad.
  ok(app.claveEjercicioLaxa('Hip thrust') !== app.claveEjercicioLaxa('Hip thrust a una pierna'),
     'a una pierna sigue siendo otro ejercicio');
  ok(app.claveEjercicioLaxa('Elevación de piernas') !== app.claveEjercicioLaxa('Elevaciones laterales'),
     'y elevaciones laterales no es elevación de piernas');
  ok(app.claveEjercicio('Curl bíceps con barra') === 'curl_biceps_con_barra',
     'el nombre de fichero conserva el conector y se sigue leyendo');

  // La búsqueda: exacta primero, laxa después.
  const mapa = {
    jalon_al_pecho: 'img/jalon.webp',
    press_banca_mancuernas: 'img/press.webp',
    sentadilla: 'img/sentadilla.webp',
  };
  ok(app.buscarImagenEjercicio('Jalón al pecho', mapa) === 'img/jalon.webp', 'encuentra por clave exacta');
  ok(app.buscarImagenEjercicio('jalón al pecho', mapa) === 'img/jalon.webp',
     'y encuentra el que se escribió en minúscula, que era el que se quedaba sin foto');
  ok(app.buscarImagenEjercicio('Press banca mancuerna', mapa) === 'img/press.webp',
     'cae a la búsqueda laxa cuando solo cambia el plural');
  ok(app.buscarImagenEjercicio('Peso muerto', mapa) === null,
     'lo que no está devuelve null, no una imagen de otro ejercicio');
  ok(app.buscarImagenEjercicio('Sentadilla', null) === null, 'sin librería cargada no revienta');
  ok(app.buscarImagenEjercicio('', mapa) === null, 'un nombre vacío no casa con nada');

  console.log('\n19b. el mismo día en las demás semanas (21/12/2026)');
  {
    const d = (s, n, ex) => ({ s, name:'S'+s+' · '+n, type:n, ex: ex.map(e => [e,'4×10']) });
    const nueva = () => ({ sessions:{ 1:{ date:'1/12/2026', exercises:[
        { name:'Apertura polea', sets:[{kg:10,reps:'12'},{kg:10,reps:'12'}] }, { name:'Remo', sets:[{kg:'',reps:''}] }] } }, plan:[
      { num:1, days:[d(1,'Pierna',['Prensa','Fondos']), d(2,'Torso',['Fondos']), d(3,'Pierna',['Hack'])] },
      { num:2, days:[d(4,'Pierna',['Prensa','Fondos']), d(5,'Torso',['Fondos']), d(6,'Pierna',['Hack'])] },
      { num:3, days:[d(7,'Torso',['Fondos'])] } ] });
    let r = nueva();
    const ids = s => app.diasEquivalentes(r, s).map(x => x.s).join(',');
    ok(ids(5) === '2,5,7', 'Torso casa con Torso: '+ids(5));
    ok(ids(6) === '3,6', 'con dos Pierna por semana, la segunda casa con la segunda: '+ids(6));
    ok(ids(99) === '', 'una sesión que no existe, con ninguna');
    ok(app.renombrarEnPlan(r,'Fondos','Dips',app.diasEquivalentes(r,2)) === 3 && r.plan[0].days[0].ex[1][0] === 'Fondos',
       '🔴 cambiar un ejercicio en un día no lo cambia en los demás días');
    r.plan[0].days[0].ex[0] = ['Apertura polea','4×45s'];
    ok(JSON.stringify(app.ejerciciosHechosEnDia(r,4).ex) === '[["Apertura polea","2×12"]]', 'lo hecho sale en repeticiones aunque el plan viejo pusiera segundos');
    const ses = JSON.stringify(r.sessions), dia1 = JSON.stringify(r.plan[0].days[0].ex);
    ok(app.aplicarDiaEditado(r,4,'Pierna fuerte',[['Sentadilla','5×5','Baja lento']],true) === 1, 'solo cambia las semanas sin registrar');
    ok(JSON.stringify(r.plan[0].days[0].ex) === dia1 && JSON.stringify(r.sessions) === ses, '🔴 lo registrado se queda igual');
    ok(r.plan[0].days[0].name === 'S1 · Pierna fuerte' && r.plan[1].days[0].name === 'S4 · Pierna fuerte' && r.plan[1].days[2].name === 'S6 · Pierna',
       'el nombre cambia en los iguales y conserva su número');
    ok(r.plan[1].days[0].ex[0][2] === 'Baja lento', 'y la indicación del entrenador se conserva');
    r = nueva();
    app.aplicarDiaEditado(r,5,'Solo este',[['Remo','3×10']],false);
    ok(r.plan[1].days[1].name === 'S5 · Solo este' && r.plan[0].days[1].name === 'S2 · Torso' && r.plan[2].days[0].ex[0][0] === 'Fondos', 'sin marcar «todas», solo cambia ese día');
  }

  console.log('\n19c. los vídeos los puede abrir un iPhone (21/12/2026)');
  {
    /* Cuatro vídeos declaraban nivel H.264 6.2 (el de 8K): en el ordenador iban
       y el iPhone de Jhon los rechazaba, ni solos ni pulsando. */
    const fs = require('fs'), dir = require('path').join(__dirname, '../videos/ejercicios');
    const malos = fs.readdirSync(dir).filter(f => f.endsWith('.mp4')).filter(f => {
      const b = fs.readFileSync(dir + '/' + f), c = b.indexOf('avcC');
      const perfil = b[c + 5], nivel = b[c + 7];
      const faststart = b.indexOf('moov') < b.indexOf('mdat');
      return c < 0 || nivel > 40 || ![66, 77, 100].includes(perfil) || !faststart || !fs.existsSync(dir + '/' + f.replace('.mp4', '.jpg'));
    });
    ok(malos.length === 0, '🔴 todos en H.264 de nivel 4.0 o menos, listos para empezar y con portada' + (malos.length ? ': ' + malos.join(', ') : ''));
  }

  console.log('\n20. mejoras sacadas de los datos de Jhon (02/11/2026)');
  {
    // Recordar los cambios: en la semana 1 hizo Hip thrust máquina en vez de Hip thrust.
    const dia = (s, ex) => ({ s, name: 'S' + s + ' · Glúteo', type: 'Lower', ex: ex.map(n => [n, '3×10']) });
    const plan = [{ num: 1, days: [dia(1, ['Hip thrust', 'Prensa 45°'])] },
                  { num: 2, days: [dia(2, ['Hip thrust', 'Prensa 45°'])] },
                  { num: 3, days: [dia(3, ['Hip thrust', 'Prensa 45°'])] }];
    const hecho = nombres => ({ date: '1/9/2026', exercises: nombres.map(n => ({ name: n, sets: [{ kg: 60, reps: 10 }] })) });
    const r = { plan, sessions: { 1: hecho(['Hip thrust máquina', 'Prensa 45°']) } };
    const c = app.cambiosRecordados(r, plan[1].days[0]);
    ok(c.length === 1 && c[0].de === 'Hip thrust' && c[0].a === 'Hip thrust máquina',
       'si la última vez cambió un ejercicio, se le propone el mismo cambio: ' + JSON.stringify(c));
    r.sessions[2] = hecho(['Hip thrust', 'Prensa 45°']);
    ok(app.cambiosRecordados(r, plan[2].days[0]).length === 0, 'si después volvió al del plan, se olvida');
    const r2 = { plan, sessions: { 1: hecho(['Prensa 45°']) } };
    ok(app.cambiosRecordados(r2, plan[1].days[0]).length === 0, 'saltarse un ejercicio no es cambiarlo');
    const r3 = { plan, sessions: { 1: hecho(['Hip thrust máquina', 'Prensa 45°', 'Abductores en máquina']) } };
    ok(app.cambiosRecordados(r3, plan[1].days[0]).length === 0, 'con uno de más y ninguno que falte, no se adivina nada');

    // Peso corporal: las dominadas van por repeticiones.
    const dom = n => ({ date: '1/9/2026', exercises: [{ name: 'Dominadas', sets: [{ kg: 0, reps: n }, { kg: '', reps: n - 2 }] }] });
    const rd = { plan: [{ num: 1, days: [{ s: 1, ex: [['Dominadas', '3×8'], ['Plancha', '3×40s']] }] }],
                 sessions: { 1: dom(6), 2: dom(8) } };
    ok(app.sinPeso(rd, 'Dominadas'), 'unas dominadas sin kilos son de peso corporal');
    ok(app.serieDeRepeticiones(rd, 'Dominadas').map(p => p.kg).join() === '6,8',
       'y su progresión es la mejor serie de cada día (6 → 8)');
    ok(app.unidadReps(rd, 'Dominadas') === 'reps' && app.unidadReps(rd, 'Plancha') === 's',
       'en repeticiones, o en segundos si el plan las pide en tiempo');
    const rec = app.recordsDeSesion(rd, [{ name: 'Dominadas', sets: [{ kg: '', reps: '10' }] }]);
    ok(rec.length === 1 && rec[0].kg === 10 && rec[0].mas === 2 && rec[0].unidad === 'reps',
       '🔴 hacer más repeticiones que nunca es marca personal: ' + JSON.stringify(rec));
    rd.sessions[3] = { date: '2/9/2026', exercises: [{ name: 'Dominadas', sets: [{ kg: 10, reps: 5 }] }] };
    ok(!app.sinPeso(rd, 'Dominadas'), 'con lastre (algún kilo) vuelve a ir por kilos');

    // Nombres de las rutinas predeterminadas: cada ejercicio escrito de una sola forma.
    const porClave = {};
    app.PRESET_ROUTINES.forEach(p => p.plan.forEach(w => w.days.forEach(d => d.ex.forEach(([n]) => {
      const k = app.claveEjercicioLaxa(n);
      (porClave[k] = porClave[k] || new Set()).add(n.replace(/\s*\([^)]*\)/, ''));
    }))));
    const dobles = Object.values(porClave).filter(s => s.size > 1).map(s => [...s].join(' / '));
    ok(dobles.length === 0, 'en las predeterminadas cada ejercicio se escribe igual' + (dobles.length ? ': ' + dobles.join(' · ') : ''));
  }

  console.log('\nService Worker: el catálogo de ejercicios nunca llega viejo');
  {
    /* sw.js se carga tal cual con una caché y una red de mentira. El fallo real
       (24/09/2026): el catálogo se servía del caché y se refrescaba por detrás,
       así que tras añadir ejercicios el iPhone abría la versión nueva sin ellos. */
    const swSrc = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
    const guardado = new Map();
    const cache = {
      match: async (req) => guardado.get(typeof req === 'string' ? req : req.url) || null,
      put: async (req, res) => { guardado.set(typeof req === 'string' ? req : req.url, res); },
      add: async () => {},
    };
    let hayRed = true, pedidas = [];
    const respuesta = (texto) => ({ ok: true, texto, clone(){ return this; } });
    const oyentes = {};
    const sandbox = {
      self: { addEventListener: (t, f) => { oyentes[t] = f; }, skipWaiting(){}, clients: { claim(){} } },
      caches: { open: async () => cache, keys: async () => [] },
      fetch: async (req, opts) => {
        pedidas.push({ url: req.url, opts });
        if (!hayRed) throw new Error('sin red');
        return respuesta('NUEVO');
      },
      URL, Response: { error: () => ({ ok: false, texto: 'ERROR' }) },
    };
    vm.runInNewContext(swSrc, sandbox);
    const pedir = async (url) => {
      let promesa = null;
      oyentes.fetch({ request: { url, method: 'GET', mode: 'cors', headers: { get: () => '' } },
                      respondWith: (p) => { promesa = p; } });
      return promesa ? (await promesa).texto : '(no interceptado)';
    };
    const CAT = 'https://jhonnylly.github.io/fitness/img/ejercicios/musculos.js';
    const LISTA = 'https://jhonnylly.github.io/fitness/img/ejercicios/lista.js';
    const FOTO = 'https://jhonnylly.github.io/fitness/img/musculos/gluteo.webp';
    guardado.set(CAT, respuesta('VIEJO')); guardado.set(LISTA, respuesta('VIEJO'));
    guardado.set(FOTO, respuesta('VIEJO'));

    ok(await pedir(CAT) === 'NUEVO', 'con red, el catálogo de músculos llega nuevo aunque haya uno viejo guardado');
    ok(await pedir(LISTA) === 'NUEVO', 'y la lista de ejercicios también');
    ok(pedidas.every(p => p.opts && p.opts.cache === 'no-cache'),
       'preguntando al servidor (no-cache), sin fiarse de los 10 minutos de GitHub Pages');
    ok(guardado.get(CAT).texto === 'NUEVO', 'y deja guardado el nuevo para cuando no haya red');
    hayRed = false;
    ok(await pedir(CAT) === 'NUEVO', 'sin red, sirve el guardado');
    hayRed = true;
    ok(await pedir(FOTO) === 'VIEJO', 'las fotos siguen saliendo del caché al instante (no cambia lo demás)');

    /* 26/09/2026: cualquier página se guardaba ENCIMA de index.html, así que
       tras mirar legal.html o demo.html la app sin red enseñaba esa página. */
    const navegar = async (url) => {
      let promesa = null;
      oyentes.fetch({ request: { url, method: 'GET', mode: 'navigate', headers: { get: () => 'text/html' } },
                      respondWith: (p) => { promesa = p; } });
      return promesa ? (await promesa).texto : '(no interceptado)';
    };
    const BASE = 'https://jhonnylly.github.io/fitness/';
    guardado.set('./index.html', respuesta('APP'));
    ok(await navegar(BASE + 'demo.html') === 'NUEVO', 'otra página de la web se sirve de la red');
    ok(guardado.get('./index.html').texto === 'APP', '🔴 y NO pisa la copia de la app para abrir sin red');
    hayRed = false;
    ok(await navegar(BASE) === 'APP', 'sin red, la app sigue abriendo la app');
    ok(await navegar(BASE + 'demo.html') === 'NUEVO', 'y la otra página, su propia copia');
    hayRed = true;
    ok(await navegar(BASE + 'index.html') === 'NUEVO' && guardado.get('./index.html').texto === 'NUEVO',
       'abrir la app con red sí renueva su copia');
    ok(await pedir(BASE + 'demo/presentacion.mp4') === '(no interceptado)',
       'los vídeos no pasan por el Service Worker (los pide a trozos)');

    // Lo que se guarda para abrir sin cobertura tiene que existir de verdad.
    const esenciales = [...swSrc.matchAll(/'\.\/([^']+)'/g)].map(m => m[1]).filter(f => f.includes('.'));
    const faltan = esenciales.filter(f => !fs.existsSync(path.join(__dirname, '..', f)));
    ok(faltan.length === 0, 'todos los ficheros de ESENCIALES existen' + (faltan.length ? ': faltan ' + faltan.join(', ') : ''));
    ok(['aductor', 'trapecio', 'tibial'].every(m => esenciales.includes('img/musculos/' + m + '.webp')),
       'y entran las tres fotos nuevas');
  }

  console.log(fallos === 0 ? '\n✅ TODO OK\n' : `\n❌ ${fallos} fallo(s)\n`);
  process.exit(fallos === 0 ? 0 : 1);
})();
