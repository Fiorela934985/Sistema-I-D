/* Sistema I+D — Ruta del proyecto: un solo camino desde los objetivos hasta la entrega.
   1 Planteamiento · 2 Plan de trabajo · 3 Diseños · 4 Ensayos · 5 Resultados vs objetivos · 6 Reportes RR · 7 Informe final · 8 Entrega.
   Cada paso se calcula con los datos (nadie lo marca a mano), dice qué falta y lleva al lugar exacto donde se completa.
   El informe final no se genera con pasos abiertos y la entrega exige el informe final emitido: así el flujo no se desvía. */
'use strict';

var RUTA_PASOS = [
  {id:'plan0', n:'Planteamiento', d:'Objetivos, ensayos, responsable y fechas'},
  {id:'plan', n:'Plan de trabajo', d:'Actividades y fechas del proyecto'},
  {id:'disenos', n:'Diseños', d:'Diseños de mezcla del proyecto'},
  {id:'ensayos', n:'Ensayos', d:'Agregados, elaboración, fresco, roturas y demás ensayos'},
  {id:'resultados', n:'Resultados', d:'Cada objetivo con su resultado'},
  {id:'rr', n:'Reportes RR', d:'Reportes de resistencia emitidos'},
  {id:'final', n:'Informe final', d:'Informe del proyecto emitido'},
  {id:'entrega', n:'Entrega', d:'Proyecto entregado al cliente'}
];
var TAB_DE_FALTA = {agregados:'agregados', diseno:'elaboracion', elaboracion:'elaboracion', fresco:'fresco', endurecido:'roturas', atrasado:'roturas'};
var TAB_DE_ETAPA = {caracterizacion:'agregados', otro:'quimicos', fresco:'fresco', endurecido:'roturas', elaboracion:'elaboracion', diseno:'disenos'};

function nombreEstadoInf(est){ var x = ESTADOS_INFORME[est || 'borrador']; return (x ? x.l : String(est)).toLowerCase(); }
function rrDelProyecto(nombre){ return rrEstudios.filter(function(e){ return !e.anulado && (e.proyecto || proyectoNombre(e.proyectoId)) === nombre; }); }
function finalVigente(nombre){
  return informesFinales.filter(function(f){ return f.proyecto === nombre && !f.anulado; }).sort(function(a, b){ return (b.version || 1) - (a.version || 1) || (b.elaborado_en || '').localeCompare(a.elaborado_en || ''); })[0] || null;
}

/* Estado de cada paso: {id, estado: hecho | actual | pendiente | no-aplica, falta:[texto], info:texto, alerta:bool} */
function rutaProyecto(ficha){
  var r = resumenProyecto(ficha), et = etapasDelChecklist(ficha), pasos = [];
  var tab = function(id){ return tabsDeProyecto(ficha).some(function(t){ return t.id === id; }) ? id : null; };
  var add = function(id, falta, extra){ pasos.push(Object.assign({id:id, falta:falta, hecho:!falta.length}, extra || {})); };

  /* 1 · Planteamiento */
  var f1 = [], obj = ficha.objetivos || [];
  if(!obj.length) f1.push('Objetivos del proyecto');
  if(!(ficha.ensayos || []).length) f1.push('Ensayos a realizar');
  if(!ficha.responsable_id) f1.push('Responsable');
  if(!ficha.fecha_inicio || !ficha.fecha_fin) f1.push('Fecha de inicio y de fin');
  add('plan0', f1, {info:obj.length + ' objetivo' + (obj.length === 1 ? '' : 's') + ' · ' + (ficha.ensayos || []).length + ' ensayos'});

  /* 2 · Plan de trabajo */
  var planes = (typeof planesTrabajo !== 'undefined' ? planesTrabajo : []).filter(function(p){ return !p.anulado && p.proyecto === ficha.nombre; });
  add('plan', planes.length ? [] : ['Crear el plan de trabajo'], {info:planes.length ? 'Plan listo' : ''});

  /* 3 · Diseños (solo si el proyecto lleva diseño) */
  if(et.diseno) add('disenos', r.disenos.length ? [] : ['Registrar el primer diseño de mezcla'], {info:r.disenos.length + ' diseño' + (r.disenos.length === 1 ? '' : 's')});
  else add('disenos', [], {noAplica:true});

  /* 4 · Ensayos: lo que falta en cada diseño + ensayos sueltos sin registro */
  var f4 = [], tab4 = null, atr = 0, cuenta = {};
  r.abiertos.forEach(function(d){
    faltaDiseno(d).forEach(function(x){
      var clave = x.tipo === 'atrasado' ? 'Roturas atrasadas' : x.texto.replace(/^Falta: /, '').replace(/ ·.*$/, '').replace(/ R\d.*$/, '');
      cuenta[clave] = (cuenta[clave] || 0) + 1;
      if(x.atrasado) atr++;
      if(!tab4) tab4 = tab(TAB_DE_FALTA[x.tipo]);
    });
  });
  Object.keys(cuenta).forEach(function(k){ f4.push(k + ' · ' + cuenta[k] + ' diseño' + (cuenta[k] === 1 ? '' : 's')); });
  if(typeof ensayosSimples === 'function') ['caracterizacion', 'diseno', 'elaboracion', 'fresco', 'endurecido', 'otro'].forEach(function(etapa){
    ensayosSimples(ficha, etapa).forEach(function(e){
      if(!registrosDe(ficha.id, e.id).length){ f4.push(e.nombre + ' sin registro'); if(!tab4) tab4 = tab(TAB_DE_ETAPA[etapa]); }
    });
  });
  if(et.diseno && !r.disenos.length) f4.unshift('Primero registra un diseño');
  add('ensayos', f4, {tab:tab4 || tab('disenos') || tab('resultados'), alerta:atr > 0, info:r.disenos.length ? r.cerrados + ' de ' + r.disenos.length + ' diseños completos' : ''});

  /* 5 · Resultados frente a los objetivos */
  var medibles = obj.filter(function(o){ return typeof o !== 'string' && o.ensayo_id; });
  var cumpl = medibles.map(function(o){ return {o:o, c:cumplimientoObjetivo(o, r.disenos)}; });
  var sinDatos = cumpl.filter(function(x){ return x.c.estado === 'sin-datos'; });
  var cumplen = cumpl.filter(function(x){ return x.c.estado === 'cumple'; }).length, noCumplen = cumpl.filter(function(x){ return x.c.estado === 'no-cumple'; }).length;
  add('resultados', !obj.length ? ['Primero define los objetivos'] : sinDatos.map(function(x){ return 'Sin dato: ' + textoObjetivo(x.o); }), {info:!obj.length ? '' : medibles.length ? cumplen + ' cumple' + (cumplen === 1 ? '' : 'n') + (noCumplen ? ' · ' + noCumplen + ' no cumple' + (noCumplen === 1 ? '' : 'n') : '') : 'Objetivos sin valor numérico', alerta:noCumplen > 0, cumpl:cumpl});

  /* 6 · Reportes RR (cuando hay roturas) */
  var rr = rrDelProyecto(ficha.nombre);
  if(et.endurecido){
    var sinEmitir = rr.filter(function(e){ return e.estado !== 'emitido'; });
    add('rr', !rr.length ? ['Crear el reporte RR'] : sinEmitir.map(function(e){ return (e.codigo || e.nombre) + ' en ' + nombreEstadoInf(e.estado); }),
      {info:rr.length ? (rr.length - sinEmitir.length) + ' de ' + rr.length + ' emitidos' : ''});
  } else add('rr', [], {noAplica:true});

  /* 7 · Informe final · 8 · Entrega */
  var fin = finalVigente(ficha.nombre);
  add('final', !fin ? ['Generar el informe final'] : fin.estado !== 'emitido' ? ['Informe final ' + nombreEstadoInf(fin.estado)] : [], {info:fin ? fin.codigo + ' · v' + (fin.version || 1) : '', fin:fin});
  add('entrega', fin && fin.entrega ? [] : ['Registrar la entrega al cliente'], {info:fin && fin.entrega ? isoToDMY(fin.entrega.fecha) + (fin.entrega.a ? ' · ' + fin.entrega.a : '') : '', fin:fin});

  /* El paso actual es el primero con algo pendiente; lo de después queda en espera */
  var actual = -1;
  pasos.forEach(function(p, i){
    p.def = RUTA_PASOS[i];
    if(p.noAplica){ p.estado = 'no-aplica'; return; }
    if(p.hecho){ p.estado = 'hecho'; return; }
    if(actual < 0){ actual = i; p.estado = 'actual'; } else p.estado = 'pendiente';
  });
  var validos = pasos.filter(function(p){ return !p.noAplica; });
  return {pasos:pasos, actual:actual, entregado:actual < 0, hechos:validos.filter(function(p){ return p.hecho; }).length, total:validos.length};
}
/* Lo que impide generar el informe final: pasos 1 a 6 abiertos */
function faltasAntesDelFinal(ruta){ return ruta.pasos.filter(function(p){ return ['final', 'entrega'].indexOf(p.id) === -1 && !p.noAplica && !p.hecho; }); }
function textoSiguiente(ruta){
  if(ruta.entregado) return 'Proyecto entregado';
  var p = ruta.pasos[ruta.actual];
  return p.def.n + ': ' + (p.falta[0] || '');
}

/* ================= Barra de la ruta dentro del proyecto ================= */
var rutaVer = null; /* paso que el usuario abrió para ver; null = el actual */
var rutaAbierta = load('sid_ruta_abierta', false); /* la ruta empieza plegada */
var ICO_OK = '<path d="M5 12l5 5 9-10"/>';
function rutaHtml(ficha){
  var ruta = rutaProyecto(ficha), sel = rutaVer !== null && ruta.pasos[rutaVer] ? rutaVer : (ruta.actual < 0 ? ruta.pasos.length - 1 : ruta.actual);
  var p = ruta.pasos[sel], num = 0;
  var pasosHtml = ruta.pasos.map(function(x, i){
    if(x.noAplica) return '';
    num++;
    return '<button class="rp-paso ' + x.estado + (x.alerta ? ' alerta' : '') + (i === sel ? ' sel' : '') + '" data-rp-ver="' + i + '" aria-label="' + esc(x.def.n) + '">' +
      '<span class="rp-n">' + (x.estado === 'hecho' ? svgIco(ICO_OK) : num) + '</span><span class="rp-t"><b>' + esc(x.def.n) + '</b><small>' + esc(x.estado === 'hecho' ? (x.info || 'Listo') : x.estado === 'actual' ? 'Siguiente' : (x.id === 'final' || x.id === 'entrega' ? 'En espera' : x.falta.length + ' pendiente' + (x.falta.length === 1 ? '' : 's'))) + '</small></span></button>';
  }).join('<i class="rp-linea"></i>');
  var bloqueado = p.estado === 'pendiente' && (p.id === 'final' || p.id === 'entrega');
  var objetivos = p.id === 'plan0' || p.id === 'resultados' ? rutaObjetivosHtml(ficha, ruta) : '';
  var detalle = '<div class="rp-det ' + p.estado + '"><div class="rp-det-t"><span class="rp-det-n">Paso ' + (ruta.pasos.slice(0, sel + 1).filter(function(x){ return !x.noAplica; }).length) + ' de ' + ruta.total + '</span>' +
      '<h4>' + esc(p.def.n) + '</h4><p>' + esc(p.def.d) + (p.info ? ' · <b>' + esc(p.info) + '</b>' : '') + '</p></div>' +
    (p.falta.length ? '<ul class="rp-falta">' + p.falta.slice(0, 4).map(function(f){ return '<li>' + esc(f) + '</li>'; }).join('') + (p.falta.length > 4 ? '<li class="mas">y ' + (p.falta.length - 4) + ' más</li>' : '') + '</ul>' : '<div class="rp-ok">' + svgIco(ICO_OK) + (p.id === 'entrega' ? 'Entregado' : 'Completo') + '</div>') +
    '<div class="rp-acc">' + rutaBoton(ficha, p, bloqueado, ruta) + '</div></div>';
  /* Plegada: una sola línea con el avance y lo que sigue; la flecha despliega los pasos y el detalle */
  var abierta = rutaAbierta, sig = ruta.entregado ? 'Proyecto entregado' : 'Siguiente: ' + ruta.pasos[ruta.actual].def.n + (ruta.pasos[ruta.actual].falta[0] ? ' · ' + ruta.pasos[ruta.actual].falta[0] : '');
  return '<section class="rp' + (abierta ? '' : ' plegada') + '" id="ruta-proyecto"><div class="rp-cab" data-rp-plegar role="button" tabindex="0" aria-expanded="' + abierta + '"><span class="rp-tit">Ruta del proyecto</span><span class="rp-av"><i style="width:' + Math.round(ruta.hechos / Math.max(1, ruta.total) * 100) + '%"></i></span><b class="rp-pct">' + ruta.hechos + '/' + ruta.total + '</b>' +
    '<span class="rp-sig' + (ruta.entregado ? ' fin' : '') + '">' + esc(sig) + '</span><span class="rp-flecha" aria-label="' + (abierta ? 'Ocultar' : 'Ver') + ' la ruta">' + svgIco(ICO.izq) + '</span></div>' +
    (abierta ? '<div class="rp-pasos">' + pasosHtml + '</div>' + objetivos + detalle : '') + '</section>';
}
function rutaObjetivosHtml(ficha, ruta){
  var obj = ficha.objetivos || [];
  if(!obj.length) return '';
  var lista = resumenProyecto(ficha).disenos;
  return '<ol class="rp-obj">' + obj.map(function(o, i){
    var c = cumplimientoObjetivo(o, lista);
    var tag = c.estado === 'cumple' ? '<em class="ok">Cumple' + (isFinite(c.valor) ? ' · ' + fmt(c.valor, 1) : '') + '</em>' : c.estado === 'no-cumple' ? '<em class="mal">No cumple · ' + fmt(c.valor, 1) + '</em>' : c.estado === 'sin-datos' ? '<em>Sin dato</em>' : '';
    return '<li><span>' + (i + 1) + '</span>' + esc(textoObjetivo(o)) + tag + '</li>';
  }).join('') + '</ol>';
}
function rutaBoton(ficha, p, bloqueado, ruta){
  if(bloqueado) return '<span class="rp-espera">Se habilita cuando los pasos anteriores estén completos</span>';
  var b = function(acc, txt, perm, ghost){ return '<button class="btn-add' + (ghost ? ' ghost' : ' verde') + '" data-rp-acc="' + acc + '"' + (perm ? ' data-perm="' + perm + '"' : '') + '>' + txt + '</button>'; };
  if(p.id === 'plan0') return b('ficha', p.hecho ? 'Ver configuración' : 'Completar planteamiento', 'proyectos:editar', p.hecho);
  if(p.id === 'plan') return b('tab:plan', p.hecho ? 'Ver plan' : 'Crear plan de trabajo', null, p.hecho);
  if(p.id === 'disenos') return b('diseno', '+ Diseño de mezcla', 'disenos:crear', p.hecho) + (p.hecho ? b('tab:disenos', 'Ver diseños', null, true) : '');
  if(p.id === 'ensayos') return b('tab:' + (p.tab || 'disenos'), p.hecho ? 'Ver ensayos' : 'Ir a registrar', null, p.hecho);
  if(p.id === 'resultados') return b('tab:resultados', 'Ver resultados', null, p.hecho);
  if(p.id === 'rr') return (p.hecho ? '' : b('nuevo-rr', '+ Nuevo RR', 'rr:editar')) + b('tab:informes', 'Ver reportes', null, true);
  if(p.id === 'final') return p.fin ? b('final-abrir', 'Abrir informe final', null, p.hecho) : b('final-nuevo', 'Generar informe final', 'rr:editar');
  if(p.id === 'entrega') return p.hecho ? b('final-abrir', 'Ver informe entregado', null, true) : b('entregar', 'Registrar entrega', 'informes:aprobar');
  return '';
}

function irATabProyecto(t){ rutaVer = null; expedienteTab = t; expNuevoDiseno = false; renderExpediente(); var c = document.getElementById('exp-contenido'); if(c) c.scrollIntoView({behavior:'smooth', block:'start'}); }
document.addEventListener('keydown', function(e){ if((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-rp-plegar]')){ e.preventDefault(); e.target.click(); } });
document.addEventListener('click', function(e){
  if(e.target.closest('[data-rp-plegar]')){ rutaAbierta = !rutaAbierta; save('sid_ruta_abierta', rutaAbierta); pintarRuta(); return; }
  var v = e.target.closest('[data-rp-ver]');
  if(v){ rutaVer = Number(v.dataset.rpVer); pintarRuta(); return; }
  var a = e.target.closest('[data-rp-acc]');
  if(!a || !expedienteProyecto) return;
  var ficha = fichaDeProyecto(expedienteProyecto), acc = a.dataset.rpAcc;
  if(!ficha) return;
  if(acc.indexOf('tab:') === 0) irATabProyecto(acc.slice(4));
  else if(acc === 'ficha'){ if(exigir('proyectos:editar')) abrirAsistenteProyecto(ficha); }
  else if(acc === 'diseno'){ var c = document.querySelector('[data-comenzar="diseno"]'); if(c) c.click(); else irATabProyecto('disenos'); }
  else if(acc === 'nuevo-rr') abrirNuevoRR(ficha.nombre, true);
  else if(acc === 'final-nuevo') generarInformeFinal(ficha.nombre);
  else if(acc === 'final-abrir'){ var f = finalVigente(ficha.nombre); if(f) abrirInformeFinal(f.id); }
  else if(acc === 'entregar') abrirEntrega(ficha);
});
function pintarRuta(){
  var ficha = expedienteProyecto && fichaDeProyecto(expedienteProyecto), cab = document.querySelector('#proy-expediente .exp-header');
  if(!ficha || !cab) return;
  var vieja = document.getElementById('ruta-proyecto');
  if(vieja) vieja.remove();
  cab.insertAdjacentHTML('afterend', rutaHtml(ficha));
}
var _renderExpRuta = renderExpediente;
renderExpediente = function(){
  var antes = expedienteProyecto;
  _renderExpRuta.apply(this, arguments);
  if(expedienteProyecto !== antes) rutaVer = null;
  /* Modo limpio: al cargar un diseño nuevo solo queda el recuadro de la imagen (sin ruta, pestañas ni radar) */
  var limpio = expedienteTab === 'disenos' && typeof expNuevoDiseno !== 'undefined' && expNuevoDiseno;
  var exp = document.getElementById('proy-expediente');
  if(exp) exp.classList.toggle('exp-limpio', !!limpio);
  if(limpio){ var vieja = document.getElementById('ruta-proyecto'); if(vieja) vieja.remove(); window.scrollTo(0, 0); }
  else pintarRuta();
  /* Con un proyecto abierto, la cinta muestra la tira de proyectos para saltar entre ellos */
  if(typeof renderModbar === 'function' && panelActual === 'proyectos' && !document.getElementById('cw-gal')) renderModbar();
};
var _abrirExpRuta = abrirExpediente;
abrirExpediente = function(nombre){ if(nombre !== expedienteProyecto) rutaVer = null; return _abrirExpRuta.apply(this, arguments); };

/* ================= El informe final no se genera con pasos abiertos ================= */
var _generarFinalRuta = generarInformeFinal;
generarInformeFinal = function(nombre){
  var ficha = fichaDeProyecto(nombre);
  if(!ficha) return;
  var faltan = faltasAntesDelFinal(rutaProyecto(ficha));
  if(!faltan.length) return _generarFinalRuta(nombre);
  var lista = '<ul class="rp-falta">' + faltan.map(function(p){ return '<li><b>' + esc(p.def.n) + ':</b> ' + esc(p.falta.slice(0, 2).join(' · ')) + '</li>'; }).join('') + '</ul>';
  if(!can('informes:aprobar')){ avisoRuta('Todavía no se puede generar el informe final', '<p>Primero completa estos pasos de la ruta:</p>' + lista); return; }
  pedirMotivo('Generar el informe final con pasos abiertos', '<p>La ruta del proyecto todavía tiene pendientes:</p>' + lista + '<p class="nota-sm">Si sigues, el motivo queda en el historial y en el informe.</p>', function(m){
    registrarHistorial('Saltó la ruta', 'Informes', 'Informe final de ' + nombre + ' con pasos abiertos', {proyecto:nombre, motivo:m});
    _generarFinalRuta(nombre);
    var f = finalVigente(nombre);
    if(f && !f.conclusiones){ f.conclusiones = 'Emitido con pasos abiertos. Motivo: ' + m; saveInformesFinales(); abrirInformeFinal(f.id); }
  });
};
function avisoRuta(titulo, html){
  if(!document.getElementById('ruta-aviso')){
    document.body.insertAdjacentHTML('beforeend', '<div id="ruta-aviso" class="sid-modal"><div class="modal-card"><div class="modal-header"><h3 id="ruta-aviso-t"></h3><button class="modal-close" data-close="ruta-aviso">×</button></div><div class="modal-body" id="ruta-aviso-b"></div><div class="modal-actions"><button class="btn-add" data-close="ruta-aviso">Entendido</button></div></div></div>');
  }
  document.getElementById('ruta-aviso-t').textContent = titulo;
  document.getElementById('ruta-aviso-b').innerHTML = html;
  abrirModal('ruta-aviso');
}

/* ================= Entrega: último paso, con el informe final emitido ================= */
function abrirEntrega(ficha){
  if(!exigir('informes:aprobar')) return;
  var fin = finalVigente(ficha.nombre);
  if(!fin || fin.estado !== 'emitido'){ avisoRuta('Falta el informe final', '<p>La entrega se registra cuando el informe final está <b>emitido</b>.</p>'); return; }
  if(!document.getElementById('entrega-modal')){
    document.body.insertAdjacentHTML('beforeend', '<div id="entrega-modal" class="sid-modal"><div class="modal-card"><div class="modal-header"><h3>Entrega del proyecto</h3><button class="modal-close" data-close="entrega-modal">×</button></div>' +
      '<div class="modal-body"><p class="nota-sm" id="entrega-inf"></p><div class="pred-form"><div class="pp-field"><label>Fecha de entrega</label><input type="date" id="entrega-fecha"></div>' +
      '<div class="pp-field"><label>Entregado a</label><input type="text" id="entrega-a" maxlength="120" placeholder="Nombre y área del cliente"></div>' +
      '<div class="pp-field"><label>Medio</label><select id="entrega-medio"><option>Correo</option><option>Impreso</option><option>Reunión</option><option>Carpeta compartida</option></select></div>' +
      '<div class="pp-field"><label>Nota</label><input type="text" id="entrega-nota" maxlength="200" placeholder="Opcional"></div></div></div>' +
      '<div class="modal-actions"><button class="btn-add verde" id="entrega-ok">Registrar entrega</button><button class="btn-add ghost" data-close="entrega-modal">Cancelar</button></div></div></div>');
    document.getElementById('entrega-ok').addEventListener('click', function(){
      var f = finalVigente(expedienteProyecto), fecha = document.getElementById('entrega-fecha').value, a = document.getElementById('entrega-a').value.trim();
      if(!f) return;
      if(!fecha || !a){ toast('Indica la fecha y a quién se entregó'); return; }
      f.entrega = {fecha:fecha, a:a, medio:document.getElementById('entrega-medio').value, nota:document.getElementById('entrega-nota').value.trim(), por:usuarioActual.id, en:new Date().toISOString()};
      saveInformesFinales();
      registrarHistorial('Entregó', 'Proyectos', f.proyecto + ' · ' + f.codigo + ' a ' + a, {proyecto:f.proyecto, ref:f.id, codigo:f.codigo, despues:f.entrega});
      cerrarModal('entrega-modal');
      toast('Proyecto entregado');
      rutaVer = null; renderExpediente();
    });
  }
  document.getElementById('entrega-inf').textContent = fin.codigo + ' · versión ' + (fin.version || 1) + ' · emitido';
  document.getElementById('entrega-fecha').value = todayISO();
  document.getElementById('entrega-fecha').max = todayISO();
  ['entrega-a', 'entrega-nota'].forEach(function(id){ document.getElementById(id).value = ''; });
  abrirModal('entrega-modal');
}

/* ================= En la lista de proyectos: en qué paso va cada uno y qué sigue ================= */
function decorarTarjetasRuta(){
  document.querySelectorAll('#arch-grid [data-arch]').forEach(function(card){
    var ficha = fichaDeProyecto(card.dataset.arch);
    if(!ficha) return;
    var ruta = rutaProyecto(ficha), p = ruta.pasos[ruta.actual], pct = Math.round(ruta.hechos / Math.max(1, ruta.total) * 100);
    var barra = card.querySelector('.pt-av i'), txt = card.querySelector('.pt-av b');
    if(barra) barra.style.width = pct + '%';
    if(txt) txt.textContent = ruta.hechos + '/' + ruta.total;
    card.insertAdjacentHTML('beforeend', '<span class="rp-mini' + (ruta.entregado ? ' fin' : '') + (p && p.alerta ? ' alerta' : '') + '"><b>' + (ruta.entregado ? 'Entregado' : 'Paso ' + (ruta.pasos.slice(0, ruta.actual + 1).filter(function(x){ return !x.noAplica; }).length) + '/' + ruta.total + ' · ' + esc(p.def.n)) + '</b>' +
      (ruta.entregado ? '' : '<small>' + esc(p.falta[0] || '') + '</small>') + '</span>');
  });
}
