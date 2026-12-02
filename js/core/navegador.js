/* Sistema I+D — Navegación por procesos (ISO/IEC 17025).
   El menú lateral muestra solo los módulos; cada módulo tiene sus secciones como pestañas dentro de la pantalla.
   Al pasar el cursor por un módulo del menú se abre un panel con sus secciones para ir directo. */
'use strict';

function svgIco(d){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
var ICO = {
  inicio:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  proyectos:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="M8 13h8"/>',
  ensayos:'<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/>',
  resultados:'<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6" rx="1"/><rect x="12" y="8" width="3" height="10" rx="1"/><rect x="17" y="5" width="3" height="13" rx="1"/>',
  calidad:'<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
  recursos:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  analisis:'<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  admin:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/>',
  disenos:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 7h8M8 12h8M8 17h4"/>',
  fresco:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  thermo:'<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/><path d="M11.5 9v7"/>',
  roturas:'<path d="M12 2l3 6-5 4 6 2-8 8 2-7-5-2 4-4-3-5z"/>',
  etiquetas:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  cargas:'<path d="M3 3v18h18"/><path d="M7 15l4-6 3 4 5-8"/>',
  informe:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15l2 2 4-4"/>',
  tnc:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  docs:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h6"/>',
  traza:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 3"/>',
  personal:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/><path d="M19 8v6M22 11h-6"/>',
  equipos:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M12 11v5M9.5 13.5h5"/>',
  insumos:'<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  mezcla:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="12" cy="17" r="3"/>',
  plan:'<path d="M3 6h10M3 12h16M3 18h7"/>',
  resumen:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  actividades:'<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
  calendario:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  indicadores:'<path d="M3 3v18h18"/><path d="M7 15l4-6 3 4 5-8"/>',
  base:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  prediccion:'<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  asistente:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  usuarios:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
  metodos:'<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/>',
  yo:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  izq:'<path d="M15 18l-6-6 6-6"/>',
  der:'<path d="M9 18l6-6-6-6"/>',
  ajustes:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};

/* Menú principal del prompt maestro (sección 4), en el orden del proceso del laboratorio.
   Una sola regla: cada cosa tiene un solo lugar. Lo que se crea, se crea en la cinta de la pantalla donde vive. */
var HUBS = [
  {id:'inicio', l:'Inicio', ico:'inicio', acc:[{l:'Lectura de poza', fn:'poza', ico:'thermo', perm:'resultados:registrar'}],
    extra:[{g:'Semana', items:[{l:'Anterior', fn:'semAnt', ico:'izq'}, {l:'Esta semana', fn:'semHoy', ico:'calendario'}, {l:'Siguiente', fn:'semSig', ico:'der'}]}], tabs:[
    {l:'Mío', p:'inicio', v:'mio', ico:'yo', g:'Mi semana'},
    {l:'Todo el equipo', p:'inicio', v:'equipo', ico:'usuarios', g:'Mi semana'}]},
  {id:'proyectos', l:'Proyectos', ico:'proyectos', tabs:[
    {l:'Proyectos', p:'proyectos', v:'archivo', ico:'proyectos', g:'Proyectos', iso:'7.1', isoT:'Revisión de solicitudes, ofertas y contratos'}]},
  {id:'formatos', l:'Formatos', ico:'disenos', tabs:[
    {l:'Diseños', p:'disenos', s:'tabla', alt:['calcular', 'historico'], ico:'disenos', g:'Diseño', iso:'7.5', isoT:'Registros técnicos · D-CC-F-148'},
    {l:'Estado fresco', p:'disenos', s:'fresco', ico:'fresco', g:'Estado fresco', iso:'7.2', isoT:'Selección, verificación y validación de métodos'},
    {l:'Thermocrete', p:'thermocrete', ico:'thermo', g:'Estado fresco', iso:'7.2', isoT:'Tiempo de fragua por curva térmica'},
    {l:'Roturas', p:'roturas', ico:'roturas', g:'Estado endurecido', badge:'nav-roturas-badge', iso:'7.5', isoT:'Registros técnicos'},
    {l:'Cargas y promediados', p:'reporte-rr', v:'cargas', ico:'cargas', g:'Resultados', iso:'7.7', isoT:'Aseguramiento de la validez de los resultados'},
    {l:'Informes RR', p:'reporte-rr', v:'informes', ico:'informe', g:'Resultados', iso:'7.8', isoT:'Informe de resultados'},
    {l:'Etiquetas', p:'etiquetas', ico:'etiquetas', g:'Muestras', iso:'7.4', isoT:'Manipulación de los ítems de ensayo'}]},
  {id:'planificacion', l:'Planificación', ico:'calendario', tabs:[
    {l:'Plan de trabajo', p:'planificacion', v:'plan', ico:'plan', g:'Planificación', iso:'7.1', isoT:'Planificación del trabajo'},
    {l:'Asignar actividades', p:'planificacion', v:'actividades', ico:'actividades', g:'Planificación', iso:'6.2', isoT:'Asignación del personal'},
    {l:'Calendario', p:'calendario', ico:'calendario', g:'Planificación'},
    {l:'Correos', p:'planificacion', v:'correos', ico:'correo', g:'Notificaciones'}]},
  {id:'recursos', l:'Recursos', ico:'recursos', tabs:[
    {l:'Personal', p:'personal', ico:'personal', g:'Personal', iso:'6.2', isoT:'Personal'},
    {l:'Equipos', p:'equipos', v:'equipos', ico:'equipos', g:'Inventario', iso:'6.4', isoT:'Equipamiento'},
    {l:'Insumos', p:'equipos', v:'materiales', ico:'insumos', g:'Inventario', iso:'6.6', isoT:'Productos suministrados externamente'},
    {l:'Materiales de diseño', p:'componentes', ico:'mezcla', g:'Diseño'}]},
  {id:'calidad', l:'Calidad', ico:'calidad', tabs:[
    {l:'Documentos', p:'documentos', ico:'docs', g:'Calidad', iso:'8.3', isoT:'Control de documentos'},
    {l:'Trabajo no conforme', p:'no-conforme', ico:'tnc', g:'Calidad', iso:'7.10', isoT:'Trabajo no conforme'}]},
  {id:'auditoria', l:'Auditoría', ico:'traza', tabs:[
    {l:'Auditoría', p:'historial', ico:'traza', g:'Registro de cambios', iso:'8.4', isoT:'Control de registros'}]},
  {id:'inteligencia', l:'Inteligencia', ico:'analisis', tabs:[
    {l:'Indicadores', p:'reportes', ico:'indicadores', g:'Inteligencia', iso:'8.9', isoT:'Revisión por la dirección'},
    {l:'Base histórica', p:'base-historica', ico:'base', g:'Inteligencia'},
    {l:'Predicción', p:'prediccion', ico:'prediccion', g:'Inteligencia'},
    {l:'Asistente I+D', p:'asistente', ico:'asistente', g:'Inteligencia'}]},
  {id:'admin', l:'Administración', ico:'admin', tabs:[
    {l:'Usuarios y roles', p:'usuarios', ico:'usuarios', g:'Administración', iso:'6.2', isoT:'Autorizaciones del personal'},
    {l:'Ensayos y métodos', p:'ensayos-metodos', ico:'metodos', g:'Administración', iso:'7.2', isoT:'Selección y validación de métodos'},
    {l:'Ajustes', p:'ajustes', ico:'ajustes', g:'Administración'}]}
];
var HUB_EXTRA = {archivador:'proyectos'};
var hubUltima = load('sid_hub_ultima', {});

/* Sin proyecto activo global: cada proyecto se trabaja en su propio espacio (Proyectos › abrir) */
function fichaActiva(){ return null; }
function etapasActivas(){ return null; }
function tabPermitida(t){
  if(usuarioActual && !can('ver:' + t.p)) return false;
  return true;
}
function vistaDePanel(p){
  if(p === 'planificacion') return typeof planVista !== 'undefined' ? planVista : 'hub';
  if(p === 'reporte-rr') return typeof rrVista !== 'undefined' ? rrVista : 'cargas';
  if(p === 'equipos') return eqVista;
  if(p === 'proyectos') return 'archivo';
  if(p === 'inicio') return typeof msAlcance !== 'undefined' && msAlcance === 'equipo' ? 'equipo' : 'mio';
  return '';
}
function tabCoincide(t){
  if(t.p !== panelActual) return false;
  if(t.s){ var s = typeof subTabDisenos !== 'undefined' ? subTabDisenos : 'tabla'; if(s !== t.s && (t.alt || []).indexOf(s) === -1) return false; }
  if(t.v && vistaDePanel(t.p) !== t.v) return false;
  return true;
}
function hubActual(){
  for(var i = 0; i < HUBS.length; i++){
    for(var k = 0; k < HUBS[i].tabs.length; k++) if(tabCoincide(HUBS[i].tabs[k])) return {hub:HUBS[i], tab:HUBS[i].tabs[k]};
  }
  var id = HUB_EXTRA[panelActual];
  for(var j = 0; j < HUBS.length; j++){
    if(HUBS[j].id === id || HUBS[j].tabs.some(function(t){ return t.p === panelActual; })) return {hub:HUBS[j], tab:null};
  }
  return {hub:HUBS[0], tab:null};
}
function irATab(t){
  var btn = document.querySelector('#side-nav .nav-item[data-panel="' + t.p + '"]' + (t.s ? '[data-sub="' + t.s + '"]' : ''));
  if(btn) btn.click();
  else {
    if(t.p === 'componentes' && typeof activeCompCat !== 'undefined') activeCompCat = null;
    showPanel(t.p);
    if(t.p === 'componentes' && typeof renderComponentesPanel === 'function') renderComponentesPanel();
  }
  if(t.v){
    if(t.p === 'planificacion') mostrarVistaPlan(t.v);
    else if(t.p === 'reporte-rr') mostrarVistaRR(t.v);
    else if(t.p === 'equipos') mostrarVistaEquipos(t.v);
    else if(t.p === 'proyectos') mostrarVistaProy(t.v);
    else if(t.p === 'inicio'){ msAlcance = t.v; msExpandido = {}; renderMiSemana(); }
  }
  renderModbar();
}
function irAHub(id){
  var h = HUBS.filter(function(x){ return x.id === id; })[0];
  if(!h) return;
  var tabs = h.tabs.filter(tabPermitida);
  var t = tabs[hubUltima[id]] && tabs[hubUltima[id]] || tabs[0];
  if(t) irATab(t);
}
function badgeDe(t){
  var b = t.badge ? document.getElementById(t.badge) : null;
  return b && b.style.display !== 'none' && Number(b.textContent) > 0 ? Number(b.textContent) : 0;
}

/* ---------- menú lateral (solo celular) y pestañas de módulos en la barra superior ---------- */
function renderHubNav(){
  var nav = document.getElementById('hub-nav');
  var top = document.getElementById('mod-tabs');
  var act = hubActual().hub.id;
  var html = '', secAnt = null, tops = '';
  HUBS.forEach(function(h){
    if(!h.tabs.some(tabPermitida)) return;
    if(h.sec && h.sec !== secAnt){ html += '<div class="hub-sec">' + esc(h.sec) + '</div>'; secAnt = h.sec; }
    var n = h.tabs.reduce(function(a, t){ return a + (tabPermitida(t) ? badgeDe(t) : 0); }, 0);
    html += '<button class="hub-item' + (h.id === act ? ' activo' : '') + '" data-hub="' + h.id + '" aria-label="' + esc(h.l) + '">' + svgIco(ICO[h.ico]) +
      '<span class="hub-l">' + esc(h.l) + '</span>' + (n ? '<span class="hub-badge">' + n + '</span>' : '') + '</button>';
    tops += '<button class="mt-item' + (h.id === act ? ' activo' : '') + '" data-hub="' + h.id + '">' + svgIco(ICO[h.ico]) + '<span>' + esc(h.l) + '</span>' + (n ? '<b>' + n + '</b>' : '') + '</button>';
  });
  if(nav) nav.innerHTML = html;
  if(top){ top.innerHTML = tops; ajustarModTabs(); }
}
/* Si los módulos no caben en la barra, los inactivos quedan solo con su ícono */
function ajustarModTabs(){
  var top = document.getElementById('mod-tabs');
  if(!top) return;
  top.classList.remove('compacto');
  if(top.scrollWidth > top.clientWidth + 1) top.classList.add('compacto');
}
window.addEventListener('resize', function(){ clearTimeout(window._tModTabs); window._tModTabs = setTimeout(ajustarModTabs, 120); });

/* Al pasar el cursor por un módulo de la barra superior se despliegan sus secciones */
var hubFly = document.createElement('div');
hubFly.className = 'hub-fly';
document.body.appendChild(hubFly);
var hubFlyT = null, hubFlyId = '';
function mostrarHubFly(btn){
  var h = HUBS.filter(function(x){ return x.id === btn.dataset.hub; })[0];
  if(!h || window.innerWidth <= 980) return;
  var tabs = h.tabs.filter(tabPermitida);
  if(tabs.length < 2){ ocultarHubFly(); return; }
  hubFlyId = h.id;
  var cur = hubActual();
  hubFly.innerHTML = '<div class="hf-tit">' + esc(h.l) + '</div>' + tabs.map(function(t){
    var i = h.tabs.indexOf(t), n = badgeDe(t);
    return '<button class="hf-item' + (cur.tab === t ? ' activo' : '') + '" data-hf="' + h.id + ':' + i + '">' + svgIco(ICO[t.ico] || ICO[h.ico]) + '<span>' + esc(t.l) + '</span>' +
      (n ? '<b class="hf-n">' + n + '</b>' : (t.iso ? '<em>' + t.iso + '</em>' : '')) + '</button>';
  }).join('');
  var r = btn.getBoundingClientRect();
  var lado = btn.classList.contains('hub-item');
  hubFly.classList.toggle('lado', lado);
  hubFly.style.left = (lado ? r.right + 10 : Math.max(8, Math.min(r.left, window.innerWidth - 256))) + 'px';
  hubFly.style.top = (lado ? Math.min(r.top - 8, window.innerHeight - 60 - tabs.length * 40) : r.bottom + 6) + 'px';
  hubFly.classList.add('show');
}
function ocultarHubFly(){ hubFly.classList.remove('show'); hubFlyId = ''; }
document.addEventListener('mouseover', function(e){
  var b = e.target.closest('#mod-tabs .mt-item, #hub-nav .hub-item');
  if(b){ clearTimeout(hubFlyT); if(hubFlyId !== b.dataset.hub) hubFlyT = setTimeout(function(){ mostrarHubFly(b); }, 260); return; }
  if(e.target.closest('.hub-fly')){ clearTimeout(hubFlyT); return; }
  clearTimeout(hubFlyT);
  if(hubFlyId) hubFlyT = setTimeout(ocultarHubFly, 220);
});
document.addEventListener('click', function(e){
  var b = e.target.closest('#hub-nav .hub-item, #mod-tabs .mt-item');
  if(b){ ocultarHubFly(); irAHub(b.dataset.hub); cerrarMenuMovil(); return; }
  var f = e.target.closest('[data-hf]');
  if(f){
    var p = f.dataset.hf.split(':'), h = HUBS.filter(function(x){ return x.id === p[0]; })[0];
    ocultarHubFly(); irATab(h.tabs[Number(p[1])]); cerrarMenuMovil();
  }
});

/* ---------- cinta (ribbon): grupos con botones de ícono y texto; en Proyectos, la fila de todos los proyectos ---------- */
var RB_FN = {
  semAnt:function(){ msLunes = addDaysISO(msLunes, -7); renderMiSemana(); },
  semHoy:function(){ msLunes = lunesDe(todayISO()); renderMiSemana(); },
  semSig:function(){ msLunes = addDaysISO(msLunes, 7); renderMiSemana(); },
  poza:function(){ abrirRegistroPoza(); }
};
var cintaOculta = load('sid_cinta_oculta', false);
document.body.classList.toggle('cinta-oculta', cintaOculta);
function cwBtn(o, cls){
  return '<button class="cw-btn ' + (cls || '') + (o.activo ? ' activo' : '') + '" ' + o.at + (o.tip ? ' data-tip="' + esc(o.tip) + '"' : '') + (o.l ? '' : ' aria-label="' + esc(o.tip || '') + '"') + '>' +
    (o.ico ? svgIco(o.ico) : '') + (o.l ? '<span>' + esc(o.l) + '</span>' : '') + (o.n ? '<em>' + o.n + '</em>' : '') + '</button>';
}
function cwGrupo(nombre, html, cls){ return '<div class="cw-g ' + (cls || '') + '"><div class="cw-b">' + html + '</div><small>' + esc(nombre) + '</small></div>'; }
function cwProyectos(){
  var fichas = (PROYECTO_CATALOGO || []).map(function(x){ return fichaDeProyecto(x); }).filter(Boolean);
  var abierto = panelActual === 'proyectos' ? expedienteProyecto : null;
  return '<div class="cw-gal"><button data-cw-mover="-1" aria-label="Proyectos anteriores">' + svgIco(ICO.izq) + '</button><div class="cw-gal-f" id="cw-gal">' +
    '<button class="cw-p todos' + (!abierto ? ' activo' : '') + '" data-cw-proy="">' + svgIco(ICO.resumen) + '<b>Todos</b></button>' +
    fichas.map(function(f){
      return '<button class="cw-p' + (f.nombre === abierto ? ' activo' : '') + '" data-cw-proy="' + esc(f.nombre) + '" data-tip="' + esc(f.nombre) + '"><b>' + esc(f.nombre) + '</b><small>' + esc(f.codigo || '') + '</small></button>';
    }).join('') + '</div><button data-cw-mover="1" aria-label="Más proyectos">' + svgIco(ICO.der) + '</button></div>';
}
var cwHubAnt = '', cwProyAnt = null;
function renderModbar(){
  var bar = document.getElementById('modbar');
  if(!bar) return;
  var cur = hubActual(), h = cur.hub, t = cur.tab;
  var tabs = h.tabs.filter(tabPermitida);
  if(t){ hubUltima[h.id] = h.tabs.indexOf(t); save('sid_hub_ultima', hubUltima); }
  var herr = (h.acc || []).filter(function(a){ return !a.perm || can(a.perm); });
  if(typeof ordenarCabeceras === 'function') ordenarCabeceras();
  var esp = typeof gruposEspejo === 'function' ? gruposEspejo(herr) : [];
  var de = function(g){ return esp.filter(function(x){ return x.g === g; }); };
  var html = '';
  /* Secciones del módulo, agrupadas por proceso. En Proyectos, la galería ya es la lista de proyectos. */
  var grupos = [];
  (h.id === 'proyectos' ? tabs.filter(function(x){ return x.v !== 'archivo'; }) : tabs).forEach(function(x){
    var g = x.g || h.l, ult = grupos[grupos.length - 1];
    if(!ult || ult.g !== g) grupos.push(ult = {g:g, items:[]});
    ult.items.push(x);
  });
  if(h.id === 'proyectos'){ html += cwGrupo('', cwProyectos(), 'gal'); }
  grupos.forEach(function(g){
    var repite = g.g === h.l || g.items.some(function(x){ return x.l.indexOf(g.g) === 0; });
    html += cwGrupo(repite ? '' : g.g, g.items.map(function(x){
      var tip = x.iso ? 'ISO/IEC 17025 ' + x.iso + (x.isoT ? ' · ' + x.isoT : '') : '';
      return cwBtn({at:'data-mbt="' + h.id + ':' + h.tabs.indexOf(x) + '"', ico:ICO[x.ico] || ICO[h.ico], l:x.l, activo:x === t, n:badgeDe(x), tip:tip});
    }).join(''));
  });
  de('Vista').forEach(function(g){ html += cwGrupo('Vista', g.items.map(function(b){ return cwBtn(b); }).join('')); });
  (h.extra || []).forEach(function(g){
    if(g.g === 'Semana' && typeof msLunes !== 'undefined') html += cwGrupo('Semana', cwBtn({at:'data-rb-fn="semAnt"', ico:ICO.izq, tip:'Semana anterior'}, 'chico') +
      cwBtn({at:'data-rb-fn="semHoy"', ico:ICO.calendario, l:rangoSemanaTexto(msLunes), tip:'Ir a esta semana'}, 'sem') + cwBtn({at:'data-rb-fn="semSig"', ico:ICO.der, tip:'Semana siguiente'}, 'chico'));
  });
  var nuevos = herr.map(function(a){ return {at:'data-rb-fn="' + a.fn + '"', ico:ICO[a.ico], l:a.l}; });
  de('Nuevo').forEach(function(g){ nuevos = nuevos.concat(g.items); });
  if(nuevos.length) html += cwGrupo('Nuevo', nuevos.map(function(b){ return cwBtn(b, 'nuevo'); }).join(''));
  var acc = de('Acciones').map(function(g){ return g.items.map(function(b){ return cwBtn(b); }).join(''); }).join('');
  if(acc) html += cwGrupo('Acciones', acc);
  var gal = document.getElementById('cw-gal'), x0 = gal ? gal.scrollLeft : 0, fila = bar.querySelector('.cw-fila'), f0 = fila && cwHubAnt === h.id ? fila.scrollLeft : 0;
  bar.innerHTML = '<div class="cw"><div class="cw-fila">' + html + '</div><button class="cw-min" data-cw-min data-tip="' + (cintaOculta ? 'Mostrar la cinta' : 'Ocultar la cinta') + '" aria-label="Mostrar u ocultar la cinta">' + svgIco(ICO.izq) + '</button></div>';
  bar.querySelector('.cw-fila').scrollLeft = f0;
  gal = document.getElementById('cw-gal');
  if(gal){
    gal.scrollLeft = x0;
    var a = gal.querySelector('.cw-p.activo');
    if(a && (cwProyAnt !== expedienteProyecto || cwHubAnt !== h.id)) gal.scrollLeft = a.offsetLeft - gal.offsetLeft - (gal.clientWidth - a.offsetWidth) / 2;
    cwProyAnt = expedienteProyecto;
  }
  cwHubAnt = h.id;
  renderHubNav();
  ajustarCinta();
}
/* Lo que queda fijo debajo de la cinta (p. ej. la barra de Nuevo diseño) usa esta altura */
function ajustarCinta(){
  var bar = document.getElementById('modbar');
  document.documentElement.style.setProperty('--lm-top', (document.querySelector('.topbar').offsetHeight + bar.offsetHeight) + 'px');
}
function alternarCinta(v){ cintaOculta = v; save('sid_cinta_oculta', v); document.body.classList.toggle('cinta-oculta', v); renderModbar(); }
window.addEventListener('resize', function(){ clearTimeout(window._tCw); window._tCw = setTimeout(ajustarCinta, 120); });
document.addEventListener('dblclick', function(e){ if(e.target.closest('#mod-tabs .mt-item')) alternarCinta(!cintaOculta); });
document.addEventListener('click', function(e){
  if(e.target.closest('[data-cw-min]')){ alternarCinta(!cintaOculta); return; }
  var mv = e.target.closest('[data-cw-mover]');
  if(mv){ var gl = document.getElementById('cw-gal'); gl.scrollBy({left:Number(mv.dataset.cwMover) * gl.clientWidth * .8, behavior:'smooth'}); return; }
  var pr = e.target.closest('[data-cw-proy]');
  if(pr){ if(pr.dataset.cwProy) abrirExpediente(pr.dataset.cwProy, expedienteProyecto ? expedienteTab : 'resumen'); else mostrarVistaProy('archivo'); renderModbar(); window.scrollTo({top:0}); return; }
  var b = e.target.closest('[data-mbt]');
  if(b){ var p = b.dataset.mbt.split(':'), h = HUBS.filter(function(x){ return x.id === p[0]; })[0]; irATab(h.tabs[Number(p[1])]); return; }
  var f = e.target.closest('[data-rb-fn]');
  if(f){ if(RB_FN[f.dataset.rbFn]) RB_FN[f.dataset.rbFn](); renderModbar(); return; }
});

/* ---------- proyecto activo: el espacio de trabajo se arma con lo elegido en el proyecto ---------- */
function elegirProyectoGlobal(nombre){
  if(nombre) fijarProyectoFlujo(nombre);
  else { proyectoFlujo = null; save('sid_proyecto_flujo', null); }
  if(typeof tcFiltro !== 'undefined'){ tcFiltro.proy = nombre || ''; tcSel = null; }
  if(typeof ultimaVistaFlujo !== 'undefined') ultimaVistaFlujo = '';
  var cal = document.getElementById('cal-proyecto'); if(cal && !nombre) cal.value = '';
  document.querySelectorAll('.fmt-filtros [data-ff="proyecto"]').forEach(function(x){ x.value = ''; x.dispatchEvent(new Event('change', {bubbles:true})); });
  renderProyectoSel();
  var cur = hubActual();
  if(panelActual === 'proyectos'){ if(nombre) abrirExpediente(nombre, 'resumen'); else cerrarExpediente(); }
  else if(cur.tab && !tabPermitida(cur.tab)) irAHub(cur.hub.id);
  else { if(PANEL_HOOKS[panelActual]) PANEL_HOOKS[panelActual](); if(typeof actualizarFlujo === 'function') actualizarFlujo(); }
  renderModbar();
  toast(nombre ? 'Espacio de trabajo: ' + nombre : 'Todos los proyectos');
}
function renderProyectoSel(){
  var b = document.getElementById('ps-btn');
  if(!b) return;
  var f = fichaActiva();
  document.body.classList.toggle('con-proyecto', !!f);
  b.innerHTML = svgIco(ICO.proyectos) + '<span class="ps-txt"><small>Proyecto</small><b>' + esc(f ? f.nombre : 'Todos') + '</b></span><i class="ps-chev"></i>';
}
function etapasTexto(f){ var e = etapasDelChecklist(f); return ETAPAS_ENSAYO.filter(function(x){ return e[x.id]; }).map(function(x){ return x.label; }).join(' · '); }
function renderProyectoPop(q){
  var pop = document.getElementById('ps-pop');
  var nq = normalizar(q || '');
  var lista = PROYECTO_CATALOGO.map(function(n){ return fichaDeProyecto(n); }).filter(function(f){ return f && (!nq || normalizar(f.nombre + ' ' + (f.codigo || '')).indexOf(nq) > -1); });
  pop.querySelector('.ps-lista').innerHTML = (nq ? '' : '<button class="ps-op' + (!proyectoFlujo ? ' activo' : '') + '" data-ps=""><b>Todos los proyectos</b><small>Vista general del laboratorio</small></button>') +
    lista.map(function(f){
      var nd = disenos.filter(function(d){ return proyectoNombre(d.proyectoId) === f.nombre && !d.anulado; }).length;
      return '<button class="ps-op' + (f.nombre === proyectoFlujo ? ' activo' : '') + '" data-ps="' + esc(f.nombre) + '"><b>' + esc(f.nombre) + '</b><small><span class="mono">' + esc(f.codigo || '') + '</span>' + ' · ' + nd + ' diseño' + (nd === 1 ? '' : 's') + '</small></button>';
    }).join('') + (lista.length ? '' : '<p class="nota-sm" style="padding:8px 12px;">Sin coincidencias.</p>');
}
document.addEventListener('click', function(e){
  var wrap = document.getElementById('ps-wrap');
  if(wrap && e.target.closest('#ps-btn')){
    var abrir = !wrap.classList.contains('abierto');
    wrap.classList.toggle('abierto', abrir);
    if(abrir){ var q = document.getElementById('ps-q'); q.value = ''; renderProyectoPop(''); setTimeout(function(){ q.focus(); }, 30); }
  } else if(wrap){
    var op = e.target.closest('[data-ps]');
    if(op){ wrap.classList.remove('abierto'); elegirProyectoGlobal(op.dataset.ps || null); return; }
    if(!wrap.contains(e.target)) wrap.classList.remove('abierto');
  }
  var um = document.getElementById('tb-user-wrap');
  if(um){
    if(e.target.closest('[data-salir]')){ um.classList.remove('abierto'); document.getElementById('btn-logout').click(); }
    else if(e.target.closest('[data-perfil]')){ um.classList.remove('abierto'); abrirPerfil(); }
    else if(e.target.closest('.tb-user')){
      var u = usuarioActual;
      if(u) document.getElementById('tb-user-quien').innerHTML = '<b>' + esc(u.nombre || u.usuario) + '</b><span>' + esc(rolLabel(u.rol)) + '</span>';
      um.classList.toggle('abierto');
    }
    else if(!um.contains(e.target)) um.classList.remove('abierto');
  }
});
document.addEventListener('input', function(e){ if(e.target.id === 'ps-q') renderProyectoPop(e.target.value); });
document.addEventListener('keydown', function(e){
  if((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('tb-user')){ e.preventDefault(); e.target.click(); }
  if(e.key === 'Escape'){ var um = document.getElementById('tb-user-wrap'); if(um) um.classList.remove('abierto'); }
  if(e.key === 'Escape'){ var w = document.getElementById('ps-wrap'); if(w) w.classList.remove('abierto'); }
  if(e.key === 'Enter' && e.target.id === 'ps-q'){ var op = document.querySelector('#ps-pop [data-ps]'); if(op) op.click(); }
});


/* Cada cambio de pantalla, sub-sección o vista actualiza la barra y la cinta */
['showPanel', 'showSubTab', 'mostrarVistaPlan', 'mostrarVistaRR', 'aplicarPermisos'].forEach(function(n){
  var orig = window[n];
  if(typeof orig !== 'function') return;
  window[n] = function(){ var r = orig.apply(this, arguments); renderModbar(); return r; };
});
var _mostrarVistaEquipos = mostrarVistaEquipos;
mostrarVistaEquipos = function(v){ _mostrarVistaEquipos(v); renderModbar(); };
var _abrirExpNav = abrirExpediente;
abrirExpediente = function(n, t){ _abrirExpNav(n, t); renderProyectoSel(); renderModbar(); };

(function montarNavegador(){
  var side = document.getElementById('side-nav');
  side.insertAdjacentHTML('beforebegin', '<nav class="hub-nav" id="hub-nav" aria-label="Módulos"></nav>');
  var bar = document.querySelector('.topbar');
  document.getElementById('tb-menu').insertAdjacentHTML('afterend',
    '<div class="tb-marca"><img src="assets/logo-nexus.png" alt=""><span>Sistema <b>I+D</b></span></div><nav class="mod-tabs" id="mod-tabs" aria-label="Módulos"></nav>');
  var user = bar.querySelector('.tb-user');
  if(user){
    var w = document.createElement('div');
    w.className = 'tb-user-wrap'; w.id = 'tb-user-wrap';
    user.parentNode.insertBefore(w, user); w.appendChild(user);
    user.setAttribute('role', 'button'); user.tabIndex = 0; user.setAttribute('aria-label', 'Mi cuenta');
    user.insertAdjacentHTML('beforeend', '<svg class="tb-user-f" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>');
    w.insertAdjacentHTML('beforeend', '<div class="tb-user-pop"><div class="tb-user-quien" id="tb-user-quien"></div><button data-perfil>' + svgIco(ICO.personal) + 'Ver mi perfil</button><button data-salir><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>Cerrar sesión</button></div>');
  }
  var content = document.querySelector('main.content');
  content.insertAdjacentHTML('afterbegin', '<div class="modbar" id="modbar"></div>');
  var rb = document.getElementById('nav-roturas-badge');
  if(rb && window.MutationObserver) new MutationObserver(function(){ renderModbar(); }).observe(rb, {attributes:true, childList:true, characterData:true, subtree:true});
  renderProyectoSel();
  renderModbar();
})();
