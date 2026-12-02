/* Sistema I+D — Asignación del diseño: hoja del técnico (solo Material, D y Batch Prueba), las dos salidas después de
   elegir réplicas y días (asignación / etiquetas) y el proyecto fijado en el menú. Va después de proyecto-espacios.js */
'use strict';

/* ---------- hoja del técnico ---------- */
function hojaBatchTexto(v){ return n(v) > 0 ? n(v).toFixed(3) : '—'; }
function hojaTecnicoHtml(d){
  var mix = (d.mix || []).filter(function(m){ return m.nombre; }), total = mix.reduce(function(s, m){ return s + n(m.batch); }, 0), reps = (d.replicaObjs || []).length || Number(d.replicas) || 0;
  var dato = function(l, v){ return v ? '<span><small>' + l + '</small><b>' + esc(v) + '</b></span>' : ''; };
  return '<div class="hj-cab"><b>' + esc(diseñoTitulo(d)) + '</b><small>' + esc(d.codigo) + ' · ' + esc(proyectoNombre(d.proyectoId) || '') + '</small></div>' +
    '<div class="hj-datos">' + dato('Asignado a', nombreDe(d.asignadoA)) + dato(d.tipoRotura === 'Cubos' ? 'Cubos' : 'Probetas', reps ? reps + (reps === 1 ? ' réplica' : ' réplicas') : '') + dato('Días', (d.diasRotura || []).join(', ')) + dato('Batch', d.batchLitros ? d.batchLitros + ' L' : '') + '</div>' +
    '<table class="data-table hj-tabla"><thead><tr><th>Material</th><th>D</th><th class="num">Batch Prueba (kg)</th></tr></thead><tbody>' +
    (mix.map(function(m){ return '<tr><td>' + esc(m.nombre) + '</td><td>' + esc(dosisTexto(m.dosis) || '—') + '</td><td class="num"><b>' + hojaBatchTexto(m.batch) + '</b></td></tr>'; }).join('') || '<tr><td colspan="3">Sin materiales</td></tr>') +
    '</tbody><tfoot><tr><td>Total</td><td></td><td class="num"><b>' + hojaBatchTexto(total) + '</b></td></tr></tfoot></table>';
}
function imprimirHoja(d){
  var f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px;';
  document.body.appendChild(f);
  f.contentDocument.write('<meta charset="utf-8"><title>' + esc(d.codigo) + '</title><style>body{font:13px Arial;color:#111;margin:24px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #999;padding:7px 10px;text-align:left}.num{text-align:right}.hj-cab b{font-size:18px;display:block}.hj-datos{display:flex;gap:26px;margin-top:12px}.hj-datos small{display:block;color:#555}</style>' + hojaTecnicoHtml(d));
  f.contentDocument.close();
  setTimeout(function(){ f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function(){ f.remove(); }, 3000); }, 150);
}
var hojaCodigo = '';
function ventanaHoja(){
  if(document.getElementById('hoja-modal')) return;
  document.body.insertAdjacentHTML('beforeend', '<div id="hoja-modal" class="sid-modal"><div class="modal-card"><div class="modal-header"><h3 id="hoja-titulo"></h3><button class="modal-close" data-close="hoja-modal">×</button></div><div class="modal-body" id="hoja-cuerpo"></div><div class="modal-actions" id="hoja-acc"></div></div></div>');
  document.getElementById('hoja-modal').addEventListener('click', function(e){
    var b = e.target.closest('[data-hoja]'), d = disenoPorCodigo(hojaCodigo);
    if(!b || !d) return;
    var a = b.dataset.hoja;
    if(a === 'imprimir'){ imprimirHoja(d); return; }
    cerrarModal('hoja-modal');
    if(a === 'hoja') abrirHoja(d);
    else if(a === 'elaborar') abrirElaboracion(d, null, false);
    else if(a === 'etiquetas') abrirEtiquetas(d.codigo);
    else if(a === 'roturas') irAProyecto(proyectoNombre(d.proyectoId), 'roturas');
  });
}
function porElaborar(d){ return (d.replicaObjs || []).filter(function(r){ return !r.codigo; }).length; }
function abrirHoja(d){
  ventanaHoja();
  hojaCodigo = d.codigo;
  document.getElementById('hoja-titulo').textContent = 'Diseño asignado';
  document.getElementById('hoja-cuerpo').innerHTML = hojaTecnicoHtml(d);
  document.getElementById('hoja-acc').innerHTML = '<button class="btn-add ghost" data-hoja="imprimir">Imprimir hoja</button>' + (porElaborar(d) ? '<button class="btn-add" data-hoja="elaborar" data-perm="roturas:registrar">Registrar elaboración</button>' : '');
  abrirModal('hoja-modal');
}
/* Después de elegir réplicas y días: dos salidas */
function abrirSalidas(d){
  ventanaHoja();
  hojaCodigo = d.codigo;
  var reps = d.replicaObjs || [], falta = porElaborar(d);
  document.getElementById('hoja-titulo').textContent = diseñoTitulo(d);
  document.getElementById('hoja-cuerpo').innerHTML = '<div class="sal">' +
    '<div class="sal-c"><b>Asignación</b><p>' + esc(nombreDe(d.asignadoA) || 'Sin asignar') + '</p><small>Ya le aparece en su Inicio</small><button class="btn-add" data-hoja="hoja">Ver hoja del técnico</button></div>' +
    '<div class="sal-c v"><b>Etiquetas</b><p>' + reps.length + (reps.length === 1 ? ' réplica' : ' réplicas') + ' · ' + esc((d.diasRotura || []).join(', ')) + ' días</p><small>' + (falta ? 'El código nace al elaborar' : 'Códigos listos') + '</small>' +
      (falta < reps.length ? '<button class="btn-add verde" data-hoja="etiquetas">Imprimir etiquetas</button>' : '<button class="btn-add verde" data-hoja="elaborar" data-perm="roturas:registrar">Elaborar e imprimir</button>') + '</div></div>';
  document.getElementById('hoja-acc').innerHTML = '<button class="btn-add ghost" data-hoja="roturas">Ver roturas</button><button class="btn-add ghost" data-close="hoja-modal">Cerrar</button>';
  abrirModal('hoja-modal');
}
/* El técnico abre la hoja, no la tabla completa del diseño */
var _verDiseno = openDesignModal;
openDesignModal = function(d){ if(usuarioActual && usuarioActual.rol === 'tecnico') abrirHoja(d); else _verDiseno(d); };
var _matResumen = materialesResumen;
materialesResumen = function(d){
  if(!usuarioActual || usuarioActual.rol !== 'tecnico') return _matResumen(d);
  return (d.mix || []).filter(function(m){ return n(m.batch) > 0; }).map(function(m){ return esc(m.nombre) + ' <b>' + hojaBatchTexto(m.batch) + '</b>'; }).join(' · ') || '—';
};
document.addEventListener('click', function(e){
  var h = e.target.closest('[data-ver-hoja]');
  if(h){ var d = disenoPorCodigo(h.dataset.verHoja); if(d) abrirHoja(d); }
});

/* ---------- proyecto fijado en el menú ---------- */
var proyFijado = load('sid_proy_fijado', '');
function fijarEnMenu(nombre){
  proyFijado = proyFijado === nombre ? '' : nombre;
  save('sid_proy_fijado', proyFijado);
  toast(proyFijado ? 'Proyecto fijado en el menú' : 'Proyecto quitado del menú');
  pintarFijado();
  if(panelActual === 'proyectos') renderProyectosPanel();
}
var ICO_PIN = '<path d="M12 17v5"/><path d="M9 3h6l-1 7 4 4v2H6v-2l4-4z"/>';
function pintarFijado(){
  var nav = document.getElementById('mod-tabs'), f = proyFijado && PROYECTO_CATALOGO.indexOf(proyFijado) > -1 ? fichaDeProyecto(proyFijado) : null;
  var b = document.getElementById('mt-fijado');
  if(!f || !nav){ if(b) b.remove(); return; }
  if(!b){ b = document.createElement('button'); b.id = 'mt-fijado'; b.className = 'mt-fijado'; b.type = 'button'; b.addEventListener('click', function(){ abrirExpediente(proyFijado); }); nav.parentNode.insertBefore(b, nav.nextSibling); }
  b.innerHTML = svgIco(ICO_PIN) + '<span>' + esc(f.nombre) + '</span>';
  b.setAttribute('data-tip', 'Proyecto fijado: ' + f.nombre);
  b.classList.toggle('activo', fmtProy() === f.nombre);
}
var _hubNav = renderHubNav;
renderHubNav = function(){ _hubNav(); if(usuarioActual) pintarFijado(); modoProyecto(); };
/* Con un proyecto abierto no hay barra de submenús: queda su espacio y el botón para retroceder */
function modoProyecto(){
  var en = !!fmtProy();
  document.body.classList.toggle('en-proyecto', en);
  document.body.classList.toggle('con-espejo', !en);
}
document.addEventListener('click', function(e){ if(e.target.closest('[data-proy-volver]')){ cerrarExpediente(); renderModbar(); window.scrollTo(0, 0); } });

/* ---------- proyecto: configuración, fijar y por dónde comenzar ---------- */
document.addEventListener('click', function(e){
  var c = e.target.closest('[data-proy-conf]'), p = e.target.closest('[data-proy-fijar]');
  if(!c && !p) return;
  e.stopPropagation(); e.preventDefault();
  if(p){ fijarEnMenu(p.dataset.proyFijar); return; }
  if(exigir('proyectos:editar')) abrirAsistenteProyecto(fichaDeProyecto(c.dataset.proyConf));
}, true);
function botonesProyecto(nombre){
  var on = proyFijado === nombre;
  return '<button type="button" class="pb-i' + (on ? ' on' : '') + '" data-proy-fijar="' + esc(nombre) + '" data-tip="' + (on ? 'Quitar del menú' : 'Fijar en el menú') + '" aria-label="' + (on ? 'Quitar del menú' : 'Fijar en el menú') + '">' + svgIco(ICO_PIN) + '</button>' +
    '<button type="button" class="pb-i" data-proy-conf="' + esc(nombre) + '" data-perm="proyectos:editar" data-tip="Configuración y ensayos" aria-label="Configuración y ensayos">' + svgIco(ICO.ajustes) + '</button>';
}
var _renderExpA = renderExpediente;
renderExpediente = function(){
  _renderExpA();
  var cab = document.querySelector('#proy-expediente .exp-sub'), f = expedienteProyecto && fichaDeProyecto(expedienteProyecto);
  ['exp-editar', 'exp-nuevo-diseno'].forEach(function(id){ var x = document.getElementById(id); if(x) x.style.display = 'none'; });
  if(!cab || !f || cab.querySelector('.pb-i')) return;
  modoProyecto();
  document.querySelector('#proy-expediente .exp-nombre').insertAdjacentHTML('beforebegin', '<button type="button" class="pv-volver" data-proy-volver aria-label="Retroceder a Proyectos">' + svgIco(ICO.izq) + 'Retroceder</button>');
  var tabs = tabsDeProyecto(f), hay = function(id){ return tabs.some(function(t){ return t.id === id; }); };
  var prueba = ['agregados', 'fresco', 'quimicos', 'roturas'].filter(hay)[0];
  cab.insertAdjacentHTML('beforeend', '<span class="pb">' + botonesProyecto(f.nombre) + '</span>' +
    (hay('disenos') ? '<button type="button" class="pb-c" data-comenzar="diseno" data-perm="disenos:crear">Diseño de mezcla</button>' : '') +
    (prueba ? '<button type="button" class="pb-c v" data-comenzar="' + prueba + '" data-perm="resultados:registrar">Pruebas de laboratorio</button>' : ''));
  pintarFijado();
};
document.getElementById('proy-expediente').addEventListener('click', function(e){
  var b = e.target.closest('[data-comenzar]');
  if(!b) return;
  if(b.dataset.comenzar === 'diseno'){ if(exigir('disenos:crear')) showSubTab('calcular'); }
  else { expedienteTab = b.dataset.comenzar; renderExpediente(); }
});

/* ---------- Inicio: el buscador va debajo del saludo ---------- */
(function(){
  var s = document.getElementById('tb-search'), ms = document.getElementById('mi-semana');
  if(!s || !ms) return;
  var caja = document.createElement('div');
  caja.id = 'ini-buscar';
  ms.parentNode.insertBefore(caja, ms);
  caja.appendChild(s);
  document.getElementById('tb-search-input').placeholder = 'Buscar proyecto, diseño o código';
  /* Queda debajo del saludo: se saca antes de redibujar el Inicio y se vuelve a poner */
  var _render = renderMiSemana;
  renderMiSemana = function(){
    var foco = document.activeElement && document.activeElement.id === 'tb-search-input';
    ms.parentNode.insertBefore(caja, ms);
    _render();
    var t = ms.querySelector('.me-hero-t');
    if(t) t.appendChild(caja);
    if(foco) document.getElementById('tb-search-input').focus();
  };
})();
