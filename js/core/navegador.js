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

/* Módulos en el orden del proceso del laboratorio; cada pestaña indica su cláusula de la norma */
var HUBS = [
  {id:'inicio', l:'Inicio', ico:'inicio', acc:[{l:'Lectura de poza', fn:'poza', ico:'thermo', perm:'resultados:registrar'}, {l:'Nuevo diseño', crear:'diseno', ico:'disenos', perm:'disenos:crear'}, {l:'Registrar rotura', crear:'rotura', ico:'roturas', perm:'roturas:registrar'}, {l:'Actividad', crear:'actividad', ico:'actividades', perm:'actividades:publicar'}],
    extra:[{g:'Semana', items:[{l:'Anterior', fn:'semAnt', ico:'izq'}, {l:'Esta semana', fn:'semHoy', ico:'calendario'}, {l:'Siguiente', fn:'semSig', ico:'der'}]}], tabs:[
    {l:'Mi espacio', p:'inicio', v:'mio', ico:'yo', g:'Vista'},
    {l:'Mi equipo', p:'inicio', v:'equipo', ico:'usuarios', g:'Vista'}]},
  {id:'proyectos', l:'Proyectos', sec:'Laboratorio', ico:'proyectos', acc:[{l:'Nuevo proyecto', crear:'proyecto', ico:'proyectos', perm:'proyectos:editar'}, {l:'Actividad', crear:'actividad', ico:'actividades', perm:'actividades:publicar'}], tabs:[
    {l:'Proyectos', p:'proyectos', ico:'proyectos', g:'Proyecto', iso:'7.1', isoT:'Revisión de solicitudes'},
    {l:'Resumen', p:'planificacion', v:'hub', ico:'resumen', g:'Planificación', iso:'7.1', isoT:'Planificación del trabajo'},
    {l:'Plan de trabajo', p:'planificacion', v:'plan', ico:'plan', g:'Planificación', iso:'7.1', isoT:'Planificación del trabajo'},
    {l:'Actividades', p:'planificacion', v:'actividades', ico:'actividades', g:'Planificación', iso:'6.2', isoT:'Asignación del personal'},
    {l:'Calendario', p:'calendario', ico:'calendario', g:'Planificación'}]},
  {id:'ensayos', l:'Ensayos', ico:'ensayos', acc:[{l:'Nuevo diseño', crear:'diseno', ico:'disenos', perm:'disenos:crear'}, {l:'Importar curva', crear:'thermo', ico:'thermo', perm:'resultados:registrar'}, {l:'Registrar rotura', crear:'rotura', ico:'roturas', perm:'roturas:registrar'}], tabs:[
    {l:'Diseños', p:'disenos', s:'tabla', alt:['calcular', 'historico'], ico:'disenos', g:'Diseño', req:['diseno'], iso:'7.5', isoT:'Registros técnicos'},
    {l:'Estado fresco', p:'disenos', s:'fresco', ico:'fresco', g:'Estado fresco', req:['fresco', 'elaboracion'], iso:'7.2', isoT:'Métodos de ensayo'},
    {l:'Thermocrete', p:'thermocrete', ico:'thermo', g:'Estado fresco', req:['fresco'], iso:'7.2', isoT:'Tiempo de fragua por curva térmica'},
    {l:'Roturas', p:'roturas', ico:'roturas', g:'Estado endurecido', req:['endurecido'], badge:'nav-roturas-badge', iso:'7.5', isoT:'Registros técnicos'},
    {l:'Etiquetas', p:'etiquetas', ico:'etiquetas', g:'Muestras', req:['elaboracion', 'endurecido'], iso:'7.4', isoT:'Manipulación de los ítems de ensayo'}]},
  {id:'resultados', l:'Resultados', ico:'resultados', tabs:[
    {l:'Cargas y promediados', p:'reporte-rr', v:'cargas', ico:'cargas', g:'Resultados', req:['endurecido'], iso:'7.7', isoT:'Aseguramiento de la validez de los resultados'},
    {l:'Informes', p:'reporte-rr', v:'informes', ico:'informe', g:'Informe', iso:'7.8', isoT:'Informe de resultados'}]},
  {id:'calidad', l:'Calidad', sec:'Sistema de gestión', ico:'calidad', tabs:[
    {l:'No conforme', p:'no-conforme', ico:'tnc', g:'Control', iso:'7.10', isoT:'Trabajo no conforme'},
    {l:'Documentos', p:'documentos', ico:'docs', g:'Documentación', iso:'8.3', isoT:'Control de documentos'},
    {l:'Trazabilidad', p:'historial', ico:'traza', g:'Documentación', iso:'8.4', isoT:'Control de registros'}]},
  {id:'recursos', l:'Recursos', ico:'recursos', tabs:[
    {l:'Personal', p:'personal', ico:'personal', g:'Personal', iso:'6.2', isoT:'Personal'},
    {l:'Equipos', p:'equipos', v:'equipos', ico:'equipos', g:'Equipamiento', iso:'6.4', isoT:'Equipamiento'},
    {l:'Insumos', p:'equipos', v:'materiales', ico:'insumos', g:'Equipamiento', iso:'6.6', isoT:'Productos suministrados externamente'},
    {l:'Materiales', p:'componentes', ico:'mezcla', g:'Catálogos'}]},
  {id:'analisis', l:'Análisis', sec:'Mejora', ico:'analisis', tabs:[
    {l:'Indicadores', p:'reportes', ico:'indicadores', g:'Seguimiento', iso:'8.9', isoT:'Revisión por la dirección'},
    {l:'Base histórica', p:'base-historica', ico:'base', g:'Seguimiento'},
    {l:'Predicción', p:'prediccion', ico:'prediccion', g:'Inteligencia'},
    {l:'Asistente', p:'asistente', ico:'asistente', g:'Inteligencia'}]},
  {id:'admin', l:'Administración', sec:'Configuración', ico:'admin', tabs:[
    {l:'Usuarios y roles', p:'usuarios', ico:'usuarios', g:'Acceso', iso:'6.2', isoT:'Autorizaciones del personal'},
    {l:'Ensayos y métodos', p:'ensayos-metodos', ico:'metodos', g:'Métodos', iso:'7.2', isoT:'Selección y validación de métodos'},
    {l:'Ajustes', p:'ajustes', ico:'ajustes', g:'Sistema'}]}
];
var HUB_EXTRA = {archivador:'proyectos'};
var hubUltima = load('sid_hub_ultima', {});

/* Con un proyecto activo, la cinta muestra solo lo que se eligió hacer en ese proyecto (sus etapas de ensayo) */
function fichaActiva(){ return typeof proyectoFlujo !== 'undefined' && proyectoFlujo && typeof fichaDeProyecto === 'function' ? fichaDeProyecto(proyectoFlujo) : null; }
function etapasActivas(){ var f = fichaActiva(); return f && (f.ensayos || []).length ? etapasDelChecklist(f) : null; }
function tabPermitida(t){
  if(usuarioActual && !can('ver:' + t.p)) return false;
  var et = t.req ? etapasActivas() : null;
  return !et || t.req.some(function(x){ return et[x]; });
}
function vistaDePanel(p){
  if(p === 'planificacion') return typeof planVista !== 'undefined' ? planVista : 'hub';
  if(p === 'reporte-rr') return typeof rrVista !== 'undefined' ? rrVista : 'cargas';
  if(p === 'equipos') return eqVista;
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
  hubFly.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 256)) + 'px';
  hubFly.style.top = (r.bottom + 6) + 'px';
  hubFly.classList.add('show');
}
function ocultarHubFly(){ hubFly.classList.remove('show'); hubFlyId = ''; }
document.addEventListener('mouseover', function(e){
  var b = e.target.closest('#mod-tabs .mt-item');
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

/* ---------- cinta del módulo al estilo Office: grupos separados, botón grande + botones chicos apilados ---------- */
var cintaCompacta = load('sid_cinta_compacta', false);
var RB_FN = {
  semAnt:function(){ msLunes = addDaysISO(msLunes, -7); renderMiSemana(); },
  semHoy:function(){ msLunes = lunesDe(todayISO()); renderMiSemana(); },
  semSig:function(){ msLunes = addDaysISO(msLunes, 7); renderMiSemana(); },
  poza:function(){ abrirRegistroPoza(); }
};
function rbBoton(o){
  /* o: {html de atributos, ico, l, activo, n, mas, tam:'g'|'c', tip} */
  return '<button class="rb-btn ' + (o.tam === 'c' ? 'rb-c' : 'rb-gr') + (o.activo ? ' activo' : '') + '" ' + o.at + (o.tip ? ' data-tip="' + esc(o.tip) + '"' : '') + '>' +
    '<span class="rb-i">' + svgIco(o.ico) + (o.n ? '<b>' + o.n + '</b>' : '') + (o.mas ? '<i class="rb-mas">+</i>' : '') + '</span><span class="rb-l">' + esc(o.l) + '</span></button>';
}
/* Un grupo: con 1–2 botones, todos grandes; con más, el primero grande y el resto chicos en columnas de 3 */
function rbGrupo(nombre, botones, cls){
  var html;
  if(botones.length <= 2 || cintaCompacta) html = botones.map(function(b){ b.tam = cintaCompacta ? 'c' : 'g'; return rbBoton(b); }).join('');
  else {
    botones[0].tam = 'g';
    html = rbBoton(botones[0]);
    var resto = botones.slice(1);
    for(var i = 0; i < resto.length; i += 3) html += '<div class="rb-pila">' + resto.slice(i, i + 3).map(function(b){ b.tam = 'c'; return rbBoton(b); }).join('') + '</div>';
  }
  return '<div class="rb-g' + (cls ? ' ' + cls : '') + '"><div class="rb-items">' + html + '</div><span class="rb-gl">' + esc(nombre) + '</span></div>';
}
function renderModbar(){
  var bar = document.getElementById('modbar');
  if(!bar) return;
  var cur = hubActual(), h = cur.hub;
  var tabs = h.tabs.filter(tabPermitida);
  document.body.classList.remove('sin-modbar');
  document.body.classList.toggle('cinta-compacta', !!cintaCompacta);
  if(cur.tab){ hubUltima[h.id] = h.tabs.indexOf(cur.tab); save('sid_hub_ultima', hubUltima); }
  var t = cur.tab;
  var grupos = [];
  tabs.forEach(function(x){
    var nombre = x.g || h.l;
    var g = grupos.filter(function(y){ return y.l === nombre; })[0];
    if(!g){ g = {l:nombre, items:[]}; grupos.push(g); }
    var i = h.tabs.indexOf(x);
    g.items.push({at:'data-mbt="' + h.id + ':' + i + '"', ico:ICO[x.ico] || ICO[h.ico], l:x.l, activo:x === t, n:badgeDe(x), tip:x.iso ? 'ISO/IEC 17025 · ' + x.iso + ' · ' + (x.isoT || '') : ''});
  });
  var html = grupos.map(function(g){ return rbGrupo(g.l, g.items); }).join('');
  (h.extra || []).forEach(function(g){
    var nombre = g.g === 'Semana' && typeof msLunes !== 'undefined' ? 'Semana · ' + rangoSemanaTexto(msLunes) : g.g;
    html += rbGrupo(nombre, g.items.map(function(x){ return {at:'data-rb-fn="' + x.fn + '"', ico:ICO[x.ico], l:x.l}; }));
  });
  var acciones = (h.acc || []).filter(function(a){ return !a.perm || can(a.perm); });
  if(acciones.length) html += rbGrupo('Herramientas', acciones.map(function(a){
    return {at:a.fn ? 'data-rb-fn="' + a.fn + '"' : 'data-rb-crear="' + a.crear + '"', ico:ICO[a.ico], l:a.l, mas:true};
  }), 'rb-acc');
  var fa = fichaActiva();
  var titulo = t ? t.l : panelInfo(panelActual).label;
  bar.innerHTML = '<div class="rb-cab"><span class="rb-cab-ico">' + svgIco(ICO[h.ico]) + '</span><span class="rb-cab-mod">' + esc(h.l) + '</span><span class="rb-cab-sep">›</span><b class="rb-cab-tit">' + esc(titulo) + '</b>' +
      (fa ? '<span class="rb-cab-bar">|</span><span class="rb-cab-proy">' + svgIco(ICO.proyectos) + esc(fa.nombre) + '</span>' : '') +
      '<span class="rb-cab-esp"></span>' +
      (t && t.iso ? '<span class="mb-iso" data-tip="ISO/IEC 17025 · ' + esc(t.isoT || '') + '"><i>17025</i>' + t.iso + '</span>' : '') +
      '<button class="rb-plegar" data-rb-plegar data-tip="' + (cintaCompacta ? 'Mostrar la cinta completa' : 'Contraer la cinta') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (cintaCompacta ? '<path d="M6 9l6 6 6-6"/>' : '<path d="M18 15l-6-6-6 6"/>') + '</svg></button></div>' +
    '<div class="rb-cinta">' + html + '</div>';
  renderHubNav();
}
document.addEventListener('click', function(e){
  var b = e.target.closest('[data-mbt]');
  if(b){ var p = b.dataset.mbt.split(':'), h = HUBS.filter(function(x){ return x.id === p[0]; })[0]; irATab(h.tabs[Number(p[1])]); return; }
  var f = e.target.closest('[data-rb-fn]');
  if(f){ if(RB_FN[f.dataset.rbFn]) RB_FN[f.dataset.rbFn](); renderModbar(); return; }
  var c = e.target.closest('[data-rb-crear]');
  if(c){ var o = document.querySelector('#tb-crear-menu [data-crear="' + c.dataset.rbCrear + '"]'); if(o) o.click(); return; }
  if(e.target.closest('[data-rb-plegar]')){ cintaCompacta = !cintaCompacta; save('sid_cinta_compacta', cintaCompacta); renderModbar(); }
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
  if(!wrap) return;
  if(e.target.closest('#ps-btn')){
    var abrir = !wrap.classList.contains('abierto');
    wrap.classList.toggle('abierto', abrir);
    if(abrir){ var q = document.getElementById('ps-q'); q.value = ''; renderProyectoPop(''); setTimeout(function(){ q.focus(); }, 30); }
  } else {
    var op = e.target.closest('[data-ps]');
    if(op){ wrap.classList.remove('abierto'); elegirProyectoGlobal(op.dataset.ps || null); return; }
    if(!wrap.contains(e.target)) wrap.classList.remove('abierto');
  }
  var um = document.getElementById('tb-user-wrap');
  if(um){
    if(e.target.closest('[data-salir]')){ um.classList.remove('abierto'); document.getElementById('btn-logout').click(); }
    else if(e.target.closest('.tb-user')) um.classList.toggle('abierto');
    else if(!um.contains(e.target)) um.classList.remove('abierto');
  }
});
document.addEventListener('input', function(e){ if(e.target.id === 'ps-q') renderProyectoPop(e.target.value); });
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){ var w = document.getElementById('ps-wrap'); if(w) w.classList.remove('abierto'); }
  if(e.key === 'Enter' && e.target.id === 'ps-q'){ var op = document.querySelector('#ps-pop [data-ps]'); if(op) op.click(); }
});

/* Con proyecto activo, los formatos se filtran a ese proyecto sin pedirlo */
if(typeof leerFiltros === 'function'){
  var _leerFiltrosNav = leerFiltros;
  leerFiltros = function(pre){ var f = _leerFiltrosNav(pre); if(!f.proyecto && proyectoFlujo) f.proyecto = proyectoFlujo; return f; };
}
/* Al entrar a Proyectos con un proyecto activo se abre su espacio de trabajo */
var _irATabBase = irATab;
irATab = function(t){
  _irATabBase(t);
  if(t.p === 'proyectos' && proyectoFlujo && typeof expedienteProyecto !== 'undefined' && !expedienteProyecto) abrirExpediente(proyectoFlujo, 'resumen');
};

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
  document.getElementById('tb-search').insertAdjacentHTML('beforebegin',
    '<div class="ps-wrap" id="ps-wrap"><button class="ps-btn" id="ps-btn" type="button"></button><div class="ps-pop" id="ps-pop">' +
      '<div class="ps-buscar"><input type="search" id="ps-q" placeholder="Buscar proyecto" autocomplete="off"></div><div class="ps-lista"></div></div></div>');
  var user = bar.querySelector('.tb-user');
  if(user){
    var w = document.createElement('div');
    w.className = 'tb-user-wrap'; w.id = 'tb-user-wrap';
    user.parentNode.insertBefore(w, user); w.appendChild(user);
    w.insertAdjacentHTML('beforeend', '<div class="tb-user-pop"><button data-salir><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>Cerrar sesión</button></div>');
  }
  var content = document.querySelector('main.content');
  content.insertAdjacentHTML('afterbegin', '<div class="modbar" id="modbar"></div>');
  var rb = document.getElementById('nav-roturas-badge');
  if(rb && window.MutationObserver) new MutationObserver(function(){ renderModbar(); }).observe(rb, {attributes:true, childList:true, characterData:true, subtree:true});
  renderProyectoSel();
  renderModbar();
})();
