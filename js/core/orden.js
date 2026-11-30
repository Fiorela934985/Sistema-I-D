/* Sistema I+D — Orden de todas las pantallas (una sola regla para todo el sistema):
   · Arriba, en la cinta: las secciones del módulo, la VISTA de la pantalla (sus sub-secciones) y sus ACCIONES
     (Nuevo…, Excel, PDF, Publicar…), además de las Herramientas para crear.
   · En la pantalla queda solo la barra de búsqueda y filtros, y debajo los datos.
   Los botones originales siguen existiendo (se ocultan): la cinta los "espeja" y les pasa el clic, así no cambia
   ninguna regla ni ningún dato. */
'use strict';

/* Sub-secciones internas que pasan a la cinta como grupo "Vista" */
var ESP_VISTA = '#roturas-subtabs, #per-tabs, #pred-tabs, #em-tabs, #cal-vista';
/* Acciones de cabecera que pasan a la cinta como grupo "Acciones" */
var ESP_ACC = '.content-header .btn-add, .ch-actions .btn-add, .fmt-cab-acc .btn-add, .tc-barra .btn-add, #etqp-imprimir, .rr-toolbar-actions .btn-add, #btn-generar-rr, .gx-herr .gx-btn[data-plan-modo], .gx-herr .gx-btn[data-gx-exp]';

function espVisible(el){
  if(!el || !el.parentElement || el.style.display === 'none') return false;
  if(el.closest('[hidden]') || el.closest('.sid-modal')) return false;
  if(el.dataset.perm && !can(el.dataset.perm)) return false;
  var p = el.parentElement;
  while(p && !p.classList.contains('panel')){ if(getComputedStyle(p).display === 'none' && !p.matches(ESP_VISTA) && !p.classList.contains('orden-vacia')) return false; p = p.parentElement; }
  return true;
}
function espTexto(el){ return (el.textContent || '').replace(/\s+/g, ' ').trim().replace(/^\+\s*/, ''); }
function espIcono(t){
  var n = normalizar(t);
  if(/excel|xlsx|csv/.test(n)) return 'excel';
  if(/pdf|pptx|imprimir|reporte/.test(n)) return 'imprimir';
  if(/actualizar/.test(n)) return 'refrescar';
  if(/publicar|enviar|reportar/.test(n)) return 'enviar';
  if(/comparar|grafico/.test(n)) return 'resultados';
  if(/generador|plan/.test(n)) return 'plan';
  if(/conversacion/.test(n)) return 'asistente';
  if(/importar/.test(n)) return 'subir';
  return 'mas';
}
function icoNuevo(t){
  var n = normalizar(t);
  var m = [[/diseno/, 'disenos'], [/proyecto/, 'proyectos'], [/actividad/, 'actividades'], [/importar|ensayo de thermo/, 'subir'], [/rr|informe/, 'informe'], [/documento/, 'docs'], [/usuario/, 'usuarios'], [/plan/, 'plan'], [/reportar/, 'tnc'], [/ensayo/, 'metodos'], [/conversacion/, 'asistente']];
  for(var i = 0; i < m.length; i++) if(m[i][0].test(n)) return m[i][1];
  return 'mas';
}
function espPanel(){ return document.querySelector('.panel.active'); }
function espVistas(){
  var p = espPanel(); if(!p) return [];
  return Array.prototype.filter.call(p.querySelectorAll(ESP_VISTA), espVisible);
}
function espAcciones(){
  var p = espPanel(); if(!p) return [];
  var vistos = {};
  return Array.prototype.filter.call(p.querySelectorAll(ESP_ACC), function(el){
    if(!espVisible(el) || el.closest(ESP_VISTA)) return false;
    var k = normalizar(espTexto(el)); if(!k || vistos[k]) return false;
    vistos[k] = true; return true;
  });
}
/* Grupos extra para la cinta: los arma renderModbar */
function gruposEspejo(herramientas){
  var yaEstan = (herramientas || []).map(function(a){ return normalizar(a.l); });
  if((herramientas || []).some(function(a){ return a.crear === 'thermo'; })) yaEstan.push(normalizar('Importar ensayo'));
  var out = [];
  espVistas().forEach(function(sg, k){
    var bs = Array.prototype.filter.call(sg.querySelectorAll('button'), function(b){ return b.style.display !== 'none' && (!b.dataset.perm || can(b.dataset.perm)); });
    if(bs.length < 2) return;
    out.push({g:'Vista', items:bs.map(function(b, j){
      var t = espTexto(b);
      return {at:'data-esp="v:' + k + ':' + j + '"', ico:ICO[/registro|manual/i.test(t) ? 'mas' : (/formato|matriz|tabla|catalogo|catálogo/i.test(t) ? 'tabla' : 'vista')], l:t,
        activo:b.classList.contains('active') || b.classList.contains('activo') || b.classList.contains('on') || b.getAttribute('aria-selected') === 'true'};
    })});
  });
  var acc = espAcciones().filter(function(el){ return yaEstan.indexOf(normalizar(espTexto(el))) === -1; });
  var esNuevo = function(el){ return /^(\+|nuevo|nueva|importar|reportar|registro)/i.test((el.textContent || '').trim()) || /^(\+ )?actividad$/i.test(espTexto(el)); };
  var item = function(el){ var t = espTexto(el); return {at:'data-esp="a:' + espAcciones().indexOf(el) + '"' + (el.disabled ? ' disabled' : ''), ico:ICO[esNuevo(el) ? icoNuevo(t) : espIcono(t)], l:t, mas:esNuevo(el)}; };
  var nuevos = acc.filter(esNuevo), otras = acc.filter(function(el){ return !esNuevo(el); });
  if(nuevos.length) out.push({g:'Nuevo', items:nuevos.map(item), cls:'rb-acc'});
  if(otras.length) out.push({g:'Acciones', items:otras.map(item)});
  return out;
}
document.addEventListener('click', function(e){
  var b = e.target.closest('[data-esp]');
  if(!b) return;
  var p = b.dataset.esp.split(':'), el = null;
  if(p[0] === 'v'){ var sg = espVistas()[Number(p[1])]; if(sg) el = Array.prototype.filter.call(sg.querySelectorAll('button'), function(x){ return x.style.display !== 'none' && (!x.dataset.perm || can(x.dataset.perm)); })[Number(p[2])]; }
  else el = espAcciones()[Number(p[1])];
  if(el) el.click();
  setTimeout(renderModbar, 60);
  setTimeout(renderModbar, 400);
});
/* Cualquier clic dentro de la pantalla puede cambiar su vista o sus acciones: la cinta se pone al día */
document.addEventListener('click', function(e){
  if(e.target.closest('main.content .panel') && !e.target.closest('[data-esp]')){ clearTimeout(window._tEsp); window._tEsp = setTimeout(renderModbar, 120); }
});

/* Íconos que usan la Vista y las Acciones */
Object.assign(ICO, {
  mas:'<path d="M12 5v14M5 12h14"/>',
  vista:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
  tabla:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
  excel:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 12l6 6M15 12l-6 6"/>',
  imprimir:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  refrescar:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  enviar:'<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  subir:'<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>',
  correo:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'
});

/* La cinta suma Vista y Acciones de la pantalla abierta */
var _renderModbarOrden = renderModbar;
renderModbar = function(){
  _renderModbarOrden();
  var bar = document.getElementById('modbar');
  if(!bar) return;
  var h = hubActual().hub;
  var herr = (h.acc || []).filter(function(a){ return !a.perm || can(a.perm); });
  ordenarCabeceras();
  var extra = gruposEspejo(herr);
  if(!extra.length) return;
  var html = extra.map(function(g){ return rbGrupo(g.g, g.items, g.cls || (g.g === 'Acciones' ? 'rb-esp-acc' : 'rb-esp-vista')); }).join('');
  var ancla = bar.querySelector('.rb-acc');
  if(ancla) ancla.insertAdjacentHTML('beforebegin', html); else bar.querySelector('.rb-cinta').insertAdjacentHTML('beforeend', html);
};
document.body.classList.add('con-espejo');
/* Una cabecera que quedó sin nada visible (todo pasó a la cinta) no ocupa espacio */
function ordenarCabeceras(){
  var p = espPanel(); if(!p) return;
  p.querySelectorAll('.content-header, .fmt-cab, .ch-actions, .plan-cab').forEach(function(h){
    h.classList.remove('orden-vacia');
    var algo = Array.prototype.some.call(h.querySelectorAll('select, input, button, a, .badge-pill, .doc-formato, .tag-pill, .chip-falta, b, .cal-toolbar'), function(x){ return x.offsetWidth > 0; });
    h.classList.toggle('orden-vacia', !algo);
  });
}

/* ================= Ajustes puntuales de orden ================= */
/* Materiales: se dibuja al entrar (antes quedaba en blanco) */
PANEL_HOOKS.componentes = function(){ if(typeof renderComponentesPanel === 'function') renderComponentesPanel(); };

/* Planificación: el Resumen muestra el plan; los correos tienen su propia sección */
if(typeof planVista !== 'undefined' && planVista === 'hub') planVista = 'plan';
var _mostrarVistaPlanOrden = mostrarVistaPlan;
mostrarVistaPlan = function(v){
  if(v === 'hub') v = 'plan';
  var correos = v === 'correos';
  _mostrarVistaPlanOrden(correos ? 'hub' : v);
  if(correos) planVista = 'correos';
  document.getElementById('panel-planificacion').classList.toggle('pv-correos', correos);
  document.getElementById('panel-planificacion').classList.toggle('pv-resumen', v === 'hub');
  renderModbar();
};
var _irATabOrden = irATab;
irATab = function(t){
  if(t.p === 'planificacion' && t.v === 'correos'){ planVista = 'correos'; }
  _irATabOrden(t);
};

/* Actividades: tablero vacío con mensaje */
if(typeof renderTablero === 'function'){
  var _renderTableroOrden = renderTablero;
  renderTablero = function(){
    _renderTableroOrden();
    var t = document.querySelector('#plan-vista-actividades .tablero');
    if(t && !t.children.length) t.outerHTML = '<div class="orden-vacio">' + svgIco(ICO.actividades) + '<b>Sin actividades esta semana</b><span>Usa «Actividad» en la cinta para asignar trabajo al equipo.</span></div>';
  };
}
