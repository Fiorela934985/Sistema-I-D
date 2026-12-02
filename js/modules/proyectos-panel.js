/* Sistema I+D — Proyectos (prompt maestro, sección 6).
   · Proyectos: lista para seleccionar (uno, varios o todos) y comparación en líneas de los marcados.
   · Archivador: una carpeta por proyecto; dentro, Resumen · Diseños · Ensayos · Muestras · Informes RR · Plan de trabajo.
     Diseños y Ensayos solo aparecen si el proyecto incluye esos ensayos. Los estados se calculan. */
'use strict';

var expedienteProyecto = null;
var expedienteTab = 'resumen';
var expDisenosSub = 'abiertos';
var proyCharts = {};
function destruirProyChart(id){ if(proyCharts[id]){ proyCharts[id].destroy(); delete proyCharts[id]; } }

function ordenIteracion(it){
  var p = partesDeIteracion(it);
  var m = MES_NOMBRES.indexOf(p.mes);
  return (m < 0 ? 99 : m) * 10 + Math.max(0, NUMERAL_ROMANO.indexOf(p.numeral));
}
function tagEstadoDiseno(estado){
  return '<span class="tag-pill ' + (estado === 'Cerrado' ? 'tag-verde' : 'tag-celeste') + '">' + esc(estado) + '</span>';
}
function tagEstadoProyecto(estado){
  return '<span class="tag-pill ' + (estado === 'Cerrado' ? 'tag-verde' : 'tag-celeste') + '">' + esc(estado) + '</span>';
}
function kpiCard(clase, icono, valor, etiqueta){
  return '<div class="kpi-card '+clase+'"><div class="kpi-icon">'+icono+'</div><div><div class="kpi-num">'+valor+'</div><div class="kpi-label">'+etiqueta+'</div></div></div>';
}
var ICO_CARPETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>';
var ICO_ACTIVO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';
var ICO_DISENO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="12" x2="16" y2="12"/></svg>';
var ICO_ALERTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
var ICO_RESIST = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/></svg>';

function nombreDe(id){ var u = id ? usuarioPorId(id) : null; return u ? (u.nombre || u.usuario) : ''; }
function tipoDe(ficha){ var f = Lab.flujo(ficha.tipo_flujo_id); return f ? f.tipo_proyecto : '—'; }
function rangoFechas(ficha){
  if(!ficha.fecha_inicio && !ficha.fecha_fin) return '<span class="chip-falta">Falta: fechas</span>';
  return esc(ficha.fecha_inicio ? isoToDMY(ficha.fecha_inicio) : '?') + ' – ' + esc(ficha.fecha_fin ? isoToDMY(ficha.fecha_fin) : '?');
}

/* ================= PROYECTOS: seleccionar (lista + comparación) · ARCHIVADOR: carpetas ================= */
var proyVista = 'archivo';
var archEstado = '';
var proySel = load('sid_proy_sel', null);
function guardarProySel(){ save('sid_proy_sel', proySel); }
function fichasFiltradas(){
  var txt = normalizar(document.getElementById('proy-buscar').value);
  var resp = document.getElementById('proy-f-responsable').value;
  var est = document.getElementById('proy-f-estado').value;
  var anio = document.getElementById('proy-f-anio').value;
  return fichasProyecto.filter(function(f){
    if(f.anulado) return false;
    if(txt && normalizar(f.nombre + ' ' + f.codigo).indexOf(txt) === -1) return false;
    if(resp && f.responsable_id !== resp) return false;
    if(est && resumenProyecto(f).estado !== est) return false;
    if(anio && String(f.fecha_inicio || f.creado_en || '').slice(0, 4) !== anio) return false;
    return true;
  }).sort(function(a, b){ return (b.fecha_inicio || '').localeCompare(a.fecha_inicio || '') || a.nombre.localeCompare(b.nombre); });
}
function poblarFiltrosProyectos(){
  var selR = document.getElementById('proy-f-responsable'), vR = selR.value;
  var resp = {}; fichasProyecto.forEach(function(f){ if(f.responsable_id) resp[f.responsable_id] = nombreDe(f.responsable_id); });
  selR.innerHTML = '<option value="">Todos los responsables</option>' + Object.keys(resp).map(function(id){ return '<option value="'+esc(id)+'"'+(id===vR?' selected':'')+'>'+esc(resp[id])+'</option>'; }).join('');
  var selA = document.getElementById('proy-f-anio'), vA = selA.value;
  var anios = {}; fichasProyecto.forEach(function(f){ var a = String(f.fecha_inicio || f.creado_en || '').slice(0, 4); if(/^\d{4}$/.test(a)) anios[a] = true; });
  selA.innerHTML = '<option value="">Todos los años</option>' + Object.keys(anios).sort().reverse().map(function(a){ return '<option'+(a===vA?' selected':'')+'>'+a+'</option>'; }).join('');
}
function mostrarVistaProy(v){
  proyVista = v === 'lista' ? 'lista' : 'archivo';
  expedienteProyecto = null;
  if(panelActual !== 'proyectos') showPanel('proyectos'); else renderProyectosPanel();
}
function renderProyectosPanel(){
  asegurarFichas();
  var lista = document.getElementById('proy-vista-principal'), arch = document.getElementById('proy-archivo'), exp = document.getElementById('proy-expediente');
  if(expedienteProyecto){ proyVista = 'archivo'; lista.style.display = 'none'; arch.style.display = 'none'; renderExpediente(); return; }
  exp.style.display = 'none';
  Object.keys(proyCharts).forEach(destruirProyChart);
  lista.style.display = proyVista === 'lista' ? 'block' : 'none';
  arch.style.display = proyVista === 'archivo' ? 'block' : 'none';
  if(proyVista === 'lista'){ poblarFiltrosProyectos(); renderListaProyectos(); }
  else renderArchivoProyectos();
}
function colorProy(nombre){ var i = (proySel || []).indexOf(nombre); return i > -1 ? PALETA[i % PALETA.length] : ''; }
function renderListaProyectos(){
  var lista = fichasFiltradas();
  if(!proySel) proySel = lista.slice(0, 4).map(function(f){ return f.nombre; });
  var visibles = lista.filter(function(f){ return proySel.indexOf(f.nombre) > -1; });
  var todos = lista.length && visibles.length === lista.length;
  document.getElementById('proy-grupos').innerHTML = '<div class="card pt-card">' + (lista.length ?
    '<table class="data-table pt-tabla"><thead><tr><th class="pt-chk"><label class="pt-todos" data-tip="Seleccionar todos"><input type="checkbox" id="proy-todos"' + (todos ? ' checked' : '') + '>Todos</label></th>' +
      '<th>Proyecto</th><th>Responsable</th><th>Inicio</th><th>Avance</th><th>Estado</th><th></th></tr></thead><tbody>' +
    lista.map(function(f){
      var r = resumenProyecto(f), on = proySel.indexOf(f.nombre) > -1, col = colorProy(f.nombre);
      return '<tr class="' + (on ? 'sel' : '') + '"><td class="pt-chk"><input type="checkbox" data-psel="' + esc(f.nombre) + '"' + (on ? ' checked' : '') + (on ? ' style="accent-color:' + col + '"' : '') + '></td>' +
        '<td><div class="pt-nom">' + (on ? '<i style="background:' + col + '"></i>' : '<i></i>') + '<span><b>' + esc(f.nombre) + '</b><small class="mono">' + esc(f.codigo || '') + '</small></span></div></td>' +
        '<td>' + (f.responsable_id ? esc(nombreDe(f.responsable_id)) : '—') + '</td>' +
        '<td class="mono">' + (f.fecha_inicio ? isoToDMY(f.fecha_inicio) : '—') + '</td>' +
        '<td><div class="pt-av"><span><i style="width:' + r.avancePct + '%"></i></span><b>' + r.avancePct + '%</b></div></td>' +
        '<td>' + tagEstadoProyecto(r.estado) + (r.atrasadas ? ' <span class="pt-atr" data-tip="Roturas atrasadas">' + r.atrasadas + '</span>' : '') + '</td>' +
        '<td><button class="pt-abrir" data-proy="' + esc(f.nombre) + '" data-tip="Abrir proyecto">' + svgIco(ICO.der) + '</button></td></tr>';
    }).join('') + '</tbody></table>' : '<div class="empty-note">No hay proyectos con ese filtro.</div>') + '</div>';
  renderComparacionProyectos(lista);
}
/* Comparación en líneas rectas: etapas del flujo (o indicadores) de los proyectos marcados */
var radarModo = 'etapas';
var EJES_ETAPAS = ['Agregados', 'Diseño', 'Elaboración', 'Estado fresco', 'Estado endurecido', 'Informes'];
function valoresEtapas(f){
  var ds = resumenProyecto(f).disenos;
  var pct = function(paso){
    if(!ds.length) return 0;
    return Math.round(ds.filter(function(d){ var e = estadoPaso(d, paso); return e === 'hecho' || e === 'no-aplica'; }).length / ds.length * 100);
  };
  var rr = rrEstudios.filter(function(e){ return (e.proyecto || proyectoNombre(e.proyectoId)) === f.nombre; });
  return [pct('agregados'), pct('diseno'), pct('elaboracion'), pct('fresco'), pct('endurecido'), rr.length ? Math.round(rr.filter(function(e){ return e.estado === 'emitido' || e.generado; }).length / rr.length * 100) : 0];
}
function renderComparacionProyectos(lista){
  var cont = document.getElementById('proy-radar');
  var nombres = lista.map(function(f){ return f.nombre; });
  var sel = proySel.filter(function(n){ return nombres.indexOf(n) > -1; });
  cont.innerHTML = '<div class="rad-cab"><b>Radar de proyectos</b><div class="rad-tabs"><button class="' + (radarModo === 'etapas' ? 'activo' : '') + '" data-radar-modo="etapas">Etapas</button><button class="' + (radarModo === 'indicadores' ? 'activo' : '') + '" data-radar-modo="indicadores">Indicadores</button></div></div>' +
    (sel.length ? '<div class="rad-graf"><canvas id="chart-radar-proyectos"></canvas></div>' +
      '<div class="pcmp-ley">' + sel.map(function(n){ return '<span><i style="background:' + colorProy(n) + '"></i>' + esc(n) + '</span>'; }).join('') + '</div>'
      : '<div class="orden-vacio">' + svgIco(ICO.indicadores) + '<b>Marca proyectos en la lista</b></div>');
  destruirProyChart('radar');
  if(!sel.length || typeof Chart === 'undefined') return;
  var datos = radarModo === 'etapas' ? sel.map(function(n){ return {nombre:n, valores:valoresEtapas(fichaDeProyecto(n))}; }) : ejesRadar(sel.map(metricasProyecto));
  var hex = function(c, a){ var h = c.replace('#', ''); if(h.length === 3) h = h.split('').map(function(x){ return x + x; }).join(''); return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')'; };
  proyCharts.radar = new Chart(document.getElementById('chart-radar-proyectos'), {
    type:'radar',
    data:{labels:(radarModo === 'etapas' ? EJES_ETAPAS : EJES_RADAR).map(function(x){ return x.toUpperCase(); }), datasets:datos.map(function(x){
      var col = colorProy(x.nombre);
      return {label:x.nombre, data:x.valores, borderColor:col, backgroundColor:hex(col, sel.length > 3 ? .08 : .16), tension:0, borderWidth:2.5, borderJoinStyle:'miter',
        pointRadius:3.5, pointHoverRadius:6, pointBackgroundColor:'#fff', pointBorderColor:col, pointBorderWidth:2, fill:true};
    })},
    options:{responsive:true, maintainAspectRatio:false, animation:{duration:400},
      elements:{line:{tension:0}},
      scales:{r:{min:0, max:100, angleLines:{color:'rgba(120,140,150,.28)'}, grid:{circular:false, color:'rgba(120,140,150,.28)'},
        ticks:{stepSize:25, backdropColor:'transparent', color:'#5d6b75', font:{size:10, weight:'600'}, z:2},
        pointLabels:{color:'#5d6b75', font:{size:10, weight:'700'}, padding:10}}},
      plugins:{legend:{display:false}, tooltip:{callbacks:{label:function(c){ return ' ' + c.dataset.label + ': ' + c.parsed.r + '%'; }}}}}
  });
}
document.getElementById('proy-radar').addEventListener('click', function(e){
  var m = e.target.closest('[data-radar-modo]');
  if(m){ radarModo = m.dataset.radarModo; renderComparacionProyectos(fichasFiltradas()); }
});
document.getElementById('proy-vista-principal').addEventListener('change', function(e){
  if(e.target.id === 'proy-todos'){
    var nombres = fichasFiltradas().map(function(f){ return f.nombre; });
    proySel = proySel.filter(function(n){ return nombres.indexOf(n) === -1; });
    if(e.target.checked) proySel = proySel.concat(nombres);
    guardarProySel(); renderListaProyectos(); return;
  }
  var n = e.target.dataset.psel;
  if(n === undefined) return;
  proySel = proySel.filter(function(x){ return x !== n; });
  if(e.target.checked) proySel.push(n);
  guardarProySel(); renderListaProyectos();
});
['proy-buscar','proy-f-responsable','proy-f-estado','proy-f-anio'].forEach(function(id){
  document.getElementById(id).addEventListener(id === 'proy-buscar' ? 'input' : 'change', renderListaProyectos);
});
document.getElementById('proy-vista-principal').addEventListener('click', function(e){
  var b = e.target.closest('.pt-abrir[data-proy]');
  if(b){ abrirExpediente(b.dataset.proy); return; }
  var tr = e.target.closest('.pt-tabla tbody tr');
  if(tr && !e.target.closest('input, button')){ var cb = tr.querySelector('[data-psel]'); cb.checked = !cb.checked; cb.dispatchEvent(new Event('change', {bubbles:true})); }
});

/* Proyectos: una carpeta por proyecto */
function renderArchivoProyectos(){
  var q = normalizar(document.getElementById('arch-buscar').value);
  var todas = fichasProyecto.filter(function(f){ return !f.anulado; });
  var res = todas.map(function(f){ return {f:f, r:resumenProyecto(f)}; });
  var ab = res.filter(function(x){ return x.r.estado === 'Abierto'; }).length;
  var atr = res.filter(function(x){ return x.r.atrasadas; }).length;
  document.getElementById('arch-resumen').innerHTML =
    '<div class="arch-k"><span class="me-kpi-i celeste">' + svgIco(ICO.proyectos) + '</span><span><small>Proyectos</small><b>' + todas.length + '</b></span></div>' +
    '<div class="arch-k"><span class="me-kpi-i verde">' + svgIco(ICO.actividades) + '</span><span><small>Abiertos</small><b>' + ab + '</b></span></div>' +
    '<div class="arch-k"><span class="me-kpi-i gris">' + svgIco(ICO.base) + '</span><span><small>Cerrados</small><b>' + (todas.length - ab) + '</b></span></div>' +
    '<div class="arch-k"><span class="me-kpi-i ' + (atr ? 'rojo' : 'gris') + '">' + svgIco(ICO.tnc) + '</span><span><small>Con roturas atrasadas</small><b>' + atr + '</b></span></div>';
  document.querySelectorAll('[data-arch-est]').forEach(function(b){ b.classList.toggle('activo', b.dataset.archEst === archEstado); });
  var lista = res.filter(function(x){ return (!q || normalizar(x.f.nombre + ' ' + x.f.codigo).indexOf(q) > -1) && (!archEstado || x.r.estado === archEstado); })
    .sort(function(a, b){ return (b.f.fecha_inicio || '').localeCompare(a.f.fecha_inicio || '') || a.f.nombre.localeCompare(b.f.nombre); });
  document.getElementById('arch-grid').innerHTML = lista.length ? lista.map(function(x){
    var f = x.f, r = x.r;
    var nRR = rrDeProyecto(f.nombre, r.disenos).length;
    var nEv = typeof evidenciasDeProyecto === 'function' ? evidenciasDeProyecto(f.nombre).length : 0;
    var prox = r.proximaRotura;
    return '<button class="arch-carpeta' + (r.estado === 'Cerrado' ? ' cerrado' : '') + '" data-arch="' + esc(f.nombre) + '"><span class="arch-cab"><span class="arch-ico">' + svgIco(ICO.proyectos) + '</span>' + tagEstadoProyecto(r.estado) + '</span>' +
      '<span class="arch-t"><b>' + esc(f.nombre) + '</b><small><span class="mono">' + esc(f.codigo || '') + '</span>' + (f.responsable_id ? ' · ' + esc(nombreDe(f.responsable_id)) : '') + '</small></span>' +
      '<span class="arch-n"><span><b>' + r.disenos.length + '</b>Diseños</span><span><b>' + nRR + '</b>Informes RR</span><span><b>' + nEv + '</b>Evidencias</span></span>' +
      '<span class="arch-pie"><span class="pt-av"><span><i style="width:' + r.avancePct + '%"></i></span><b>' + r.avancePct + '%</b></span>' +
        (r.atrasadas ? '<em class="arch-alerta">' + r.atrasadas + ' rotura' + (r.atrasadas === 1 ? '' : 's') + ' atrasada' + (r.atrasadas === 1 ? '' : 's') + '</em>' : (prox ? '<em>Próxima rotura ' + isoToDMY(prox.fechaEnsayo).slice(0, 5) + '</em>' : '<em>' + (f.fecha_inicio ? 'Desde ' + isoToDMY(f.fecha_inicio) : '') + '</em>')) + '</span></button>';
  }).join('') : '<div class="me-vacio">Sin proyectos</div>';
}
document.getElementById('arch-estado').addEventListener('click', function(e){
  var b = e.target.closest('[data-arch-est]');
  if(b){ archEstado = b.dataset.archEst; renderArchivoProyectos(); }
});
document.getElementById('arch-buscar').addEventListener('input', renderArchivoProyectos);
document.getElementById('arch-grid').addEventListener('click', function(e){
  var c = e.target.closest('[data-arch]');
  if(c) abrirExpediente(c.dataset.arch);
});

/* ================= CARPETA DEL PROYECTO (dentro del Archivador) ================= */
var EXP_TABS = [
  {id:'resumen', label:'Resumen', ico:'resumen'},
  {id:'disenos', label:'Diseños', ico:'disenos', requiere:['diseno']},
  {id:'ensayos', label:'Ensayos', ico:'fresco', requiere:['fresco','endurecido']},
  {id:'muestras', label:'Muestras', ico:'etiquetas'},
  {id:'informes', label:'Informes RR', ico:'informe'},
  {id:'plan', label:'Plan de trabajo', ico:'plan'}
];
/* Nombres viejos de pestañas que todavía usan otros módulos */
var EXP_TAB_ALIAS = {resultados:'ensayos', comparativo:'ensayos', evidencias:'muestras', reportes:'informes', historial:'resumen', archivo:'disenos'};
function tabsDeProyecto(ficha){
  var et = etapasDelChecklist(ficha);
  return EXP_TABS.filter(function(t){ return !t.requiere || t.requiere.some(function(x){ return et[x]; }); });
}
function abrirExpediente(nombre, tab){
  if(!nombre){ toast('El diseño no tiene proyecto asignado'); return; }
  expedienteProyecto = nombre;
  proyVista = 'archivo';
  expedienteTab = EXP_TAB_ALIAS[tab] || tab || 'resumen';
  if(panelActual !== 'proyectos') showPanel('proyectos'); else renderProyectosPanel();
}
function cerrarExpediente(){
  expedienteProyecto = null;
  Object.keys(proyCharts).forEach(destruirProyChart);
  renderProyectosPanel();
}
function rrDeProyecto(nombre, lista){
  var codigos = {}; lista.forEach(function(d){ codigos[d.codigo] = true; if(d.recetaId) codigos[d.recetaId] = true; });
  return rrEstudios.filter(function(e){
    return (e.proyectoId && proyectoNombre(e.proyectoId) === nombre) || e.tipos.some(function(t){ return codigos[t.origenDisenoCodigo]; });
  });
}
function renderExpediente(){
  var ficha = fichaDeProyecto(expedienteProyecto);
  if(!ficha){ expedienteProyecto = null; renderProyectosPanel(); return; }
  var r = resumenProyecto(ficha);
  var tabs = tabsDeProyecto(ficha);
  if(!tabs.some(function(t){ return t.id === expedienteTab; })) expedienteTab = 'resumen';
  document.getElementById('proy-vista-principal').style.display = 'none';
  document.getElementById('proy-archivo').style.display = 'none';
  var wrap = document.getElementById('proy-expediente');
  wrap.style.display = 'block';
  var nEv = typeof evidenciasDeProyecto === 'function' ? evidenciasDeProyecto(ficha.nombre).length : 0;
  var cuenta = {disenos:r.disenos.length, informes:rrDeProyecto(ficha.nombre, r.disenos).length, muestras:nEv || undefined, resumen:(ficha.objetivos || []).length ? (ficha.objetivos || []).length + ' obj.' : undefined};
  wrap.innerHTML =
    '<div class="arch-ruta"><button id="exp-volver">' + svgIco(ICO.izq) + 'Proyectos</button><span>›</span><b>' + esc(ficha.nombre) + '</b></div>' +
    '<div class="exp-header">' +
      '<div><span class="exp-kicker mono">' + esc(ficha.codigo || '') + '</span><h2>' + esc(ficha.nombre) + '</h2>' +
        '<div class="exp-sub">' + tagEstadoProyecto(r.estado) + ' <span>' + (ficha.responsable_id ? esc(nombreDe(ficha.responsable_id)) : '—') + ' · ' + rangoFechas(ficha) + '</span>' +
        '<span class="pt-av exp-av"><span><i style="width:' + r.avancePct + '%"></i></span><b>' + r.avancePct + '%</b></span></div></div>' +
      '<div class="ch-actions">' +
        '<button class="btn-add ghost" id="exp-editar" data-perm="proyectos:editar">' + EDIT_ICON + ' Editar proyecto</button>' +
        '<button class="btn-add ghost" id="exp-exportar" data-perm="datos:exportar">Exportar</button>' +
        (etapasDelChecklist(ficha).diseno ? '<button class="btn-add" id="exp-nuevo-diseno" data-perm="disenos:crear">+ Diseño en este proyecto</button>' : '') +
      '</div>' +
    '</div>' +
    '<div class="arch-tiles">' + tabs.map(function(t){
      return '<button class="arch-tile' + (t.id === expedienteTab ? ' activo' : '') + '" data-exp-tab="' + t.id + '"><span class="arch-tile-i">' + svgIco(ICO[t.ico]) + '</span><span>' + t.label + '</span>' +
        (cuenta[t.id] !== undefined ? '<em>' + cuenta[t.id] + '</em>' : '') + '</button>';
    }).join('') + '</div>' +
    '<div id="exp-contenido"></div>';
  renderExpedienteTab(ficha, r);
}
function renderExpedienteTab(ficha, r){
  Object.keys(proyCharts).forEach(destruirProyChart);
  var c = document.getElementById('exp-contenido');
  var m = metricasProyecto(ficha.nombre);
  if(expedienteTab === 'resumen') c.innerHTML = expResumenHtml(ficha, r);
  else if(expedienteTab === 'muestras'){ c.innerHTML = expMuestrasHtml(ficha, r); cargarMiniaturas(c); }
  else if(expedienteTab === 'disenos') c.innerHTML = expDisenosHtml(ficha, r);
  else if(expedienteTab === 'ensayos'){ c.innerHTML = expFrescoHtml(r) + expResultadosHtml(m) + '<div id="cmp-wrap" style="margin-top:16px;"></div>'; dibujarExpResultados(m); renderComparativo(m); }
  else if(expedienteTab === 'informes') c.innerHTML = expReportesHtml(m);
  else if(expedienteTab === 'plan') c.innerHTML = expPlanHtml(ficha);
}

/* ---- Resumen ---- */
function expResumenHtml(ficha, r){
  var obj = ficha.objetivos || [];
  var objHtml = obj.length ? '<ol class="obj-num">' + obj.map(function(o, i){
    var c = cumplimientoObjetivo(o, r.disenos);
    var tag = c.estado === 'cumple' ? ' <span class="tag-pill tag-verde">Cumple</span>' : c.estado === 'no-cumple' ? ' <span class="tag-pill tag-rojo">No cumple</span>' : '';
    return '<li><span class="obj-n">Objetivo ' + (i + 1) + '</span><span>' + esc(textoObjetivo(o)) + tag + (isFinite(c.valor) ? ' <b class="mono">→ ' + fmt(c.valor, 1) + '</b>' : '') + '</span></li>';
  }).join('') + '</ol>' : '<div class="me-vacio">Sin objetivos</div>';
  var porGrupo = {fisico:[], quimico:[]};
  ficha.ensayos.map(Lab.ensayo).filter(Boolean).forEach(function(e){ porGrupo[grupoDeEtapa(e.etapa)].push(e); });
  var ensHtml = ['fisico', 'quimico'].map(function(g){
    if(!porGrupo[g].length) return '';
    return '<div class="exp-ens"><span>' + (g === 'fisico' ? 'Físicos' : 'Químicos') + '</span><div class="chips-fila">' + porGrupo[g].map(function(e){ return '<span class="chip-campo" data-tip="' + esc(e.nombre + (e.metodo ? ' · ' + e.metodo : '')) + '">' + esc(e.nombre) + '</span>'; }).join('') + '</div></div>';
  }).join('');
  var prox = r.pendientes.slice(0, 6);
  return '<div class="exp-resumen">' +
    '<div class="card"><div class="sec-n"><i>1</i>Objetivos</div>' + objHtml + '</div>' +
    '<div class="card"><div class="sec-n"><i>2</i>Ensayos</div>' + (ensHtml || '<div class="me-vacio">Sin ensayos</div>') + '</div>' +
    '<div class="card"><div class="sec-n"><i>3</i>Avance</div><div class="avance-grande"><b>' + r.avancePct + '%</b><span>' + r.cerrados + ' de ' + r.disenos.length + ' diseños cerrados</span></div>' +
      '<div class="pc-bar"><div class="pc-bar-fill" style="width:' + r.avancePct + '%"></div></div>' +
      (r.atrasadas ? '<p class="txt-rojo" style="margin:8px 0 0;font-size:.82rem;">' + r.atrasadas + ' roturas atrasadas</p>' : '') + '</div>' +
    '<div class="card"><div class="sec-n"><i>4</i>Próximas roturas</div>' + (prox.length ? '<table class="data-table compacta"><tbody>' + prox.map(function(c){
      var atr = c.fechaEnsayo < todayISO();
      return '<tr><td class="mono' + (atr ? ' txt-rojo' : '') + '">' + isoToDMY(c.fechaEnsayo).slice(0, 5) + '</td><td class="mono">' + esc(c.codigo || '') + '</td><td>' + c.dia + ' d</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="me-vacio">Sin roturas pendientes</div>') + '</div>' +
  '</div>';
}

/* ---- Muestras: probetas y cubos con su código, y evidencias ---- */
function expMuestrasHtml(ficha, r){
  var codigos = {}; r.disenos.forEach(function(d){ codigos[d.codigo] = true; });
  var lotes = {}; r.disenos.forEach(function(d){ if(d.loteAgregadoId) (lotes[d.loteAgregadoId] = lotes[d.loteAgregadoId] || []).push(d.codigo); });
  var lotesHtml = Object.keys(lotes).length ? '<div class="card" style="margin-bottom:16px;"><div class="section-num">Lotes de agregado recibidos</div><div class="table-scroll"><table class="data-table"><thead><tr><th>Lote</th><th>Fino</th><th>Grueso</th><th>Procedencia</th><th>Muestreo</th><th>Diseños</th></tr></thead><tbody>' +
    Object.keys(lotes).map(function(id){ var l = lotePorId(id) || {}; return '<tr><td class="mono"><b>'+esc(l.codigo || id)+'</b></td><td>'+esc(l.fino || '—')+'</td><td>'+esc(l.grueso || '—')+'</td><td>'+esc(l.procedencia || '—')+'</td><td>'+(l.fecha ? isoToDMY(l.fecha) : '—')+'</td><td class="mono">'+esc(lotes[id].join(', '))+'</td></tr>'; }).join('') +
    '</tbody></table></div></div>' : '';
  var porCodigo = {};
  roturaCargas.filter(function(c){ return !c.anulada && (codigos[c.disenoCodigoDiseno] || c.proyecto === ficha.nombre); }).forEach(function(c){
    var k = c.codigo || c.replicaNombre;
    if(!porCodigo[k]) porCodigo[k] = {codigo:c.codigo, producto:c.producto || c.replicaNombre, tipo:c.tipo, elab:c.fechaElaboracion, hora:c.horaElaboracion, edades:[], hechas:0};
    porCodigo[k].edades.push(c.dia);
    if(c.estado === 'completado') porCodigo[k].hechas++;
  });
  var filas = Object.keys(porCodigo).map(function(k){ return porCodigo[k]; }).sort(function(a,b){ return String(a.codigo).localeCompare(String(b.codigo)); });
  return lotesHtml + '<div class="card"><div class="ev-toolbar"><span class="section-num" style="margin:0;">Probetas y cubos</span><button class="btn-add ghost" data-etiquetas-proyecto>'+TAG_ICON+' Etiquetas QR</button></div>' +
    (filas.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>Código</th><th>Producto</th><th>Tipo</th><th>Elaboración</th><th>Edades</th><th>Roturas</th></tr></thead><tbody>' + filas.map(function(m){
      return '<tr><td class="mono"><b>'+esc(m.codigo || '—')+'</b></td><td>'+esc(m.producto)+'</td><td>'+esc(m.tipo || '')+'</td><td>'+(m.elab ? isoToDMY(m.elab) : '—')+(m.hora ? ' '+esc(m.hora) : ' <span class="chip-falta">Falta: hora</span>')+'</td>' +
        '<td>'+m.edades.sort(function(a,b){ return a-b; }).map(function(d){ return '<span class="chip-edad">'+d+' d</span>'; }).join('')+'</td><td>'+m.hechas+'/'+m.edades.length+'</td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="nota-sm">Sin especímenes.</p>') + '</div>' +
    '<div class="card" style="margin-top:16px;"><div class="ev-toolbar"><span class="section-num" style="margin:0;">Evidencias fotográficas</span>' +
      '<button class="btn-add" id="exp-evidencia-2" data-perm="evidencias:subir">'+CAMERA_ICON+' Subir evidencia</button></div><div id="exp-galeria">'+galeriaEvidenciasHtml(evidenciasDeProyecto(ficha.nombre))+'</div></div>';
}

/* ---- Diseños: Abiertos y Cerrados, con chips de "Falta" y semáforo ---- */
function filaDisenoHtml(d){
  var rm = resistenciaMaxima(d);
  return '<tr><td>'+semaforoDotHtml(semaforoChecklist(d))+'</td><td class="mono">'+esc(d.codigo)+'</td><td><b class="nombre-tecnico">'+esc(diseñoTitulo(d))+'</b><div class="chips-fila">'+chipsFaltaHtml(d)+'</div></td>' +
    '<td>'+esc(d.iteracionId || '—')+'</td><td>'+esc(d.fecha || '—')+'</td><td>'+(isFinite(rm) ? fmt(rm, 1) : '—')+'</td>' +
    '<td class="acciones-fila"><button class="btn-icon" data-exp-act="flujo" data-codigo="'+esc(d.codigo)+'" title="Flujo del diseño (5 pasos)">'+FLUJO_ICON+'</button>' +
    '<button class="btn-icon" data-exp-act="view" data-codigo="'+esc(d.codigo)+'" title="Ver diseño">'+EYE_ICON+'</button>' +
    '<button class="btn-icon" data-exp-act="resultados" data-codigo="'+esc(d.codigo)+'" data-perm="resultados:registrar" title="Estado fresco">'+RESULTS_ICON+'</button>' +
    '<button class="btn-icon" data-exp-act="informe" data-codigo="'+esc(d.codigo)+'" title="Informe">'+CHART_ICON+'</button>' +
    '<button class="btn-icon" data-exp-act="etiquetas" data-codigo="'+esc(d.codigo)+'" title="Etiquetas">'+TAG_ICON+'</button></td></tr>';
}
function tablaDisenosHtml(lista, vacio){
  if(!lista.length) return '<div class="empty-note">'+vacio+'</div>';
  lista = lista.slice().sort(function(a,b){ return ordenIteracion(b.iteracionId) - ordenIteracion(a.iteracionId) || (b.ts||0) - (a.ts||0); });
  return '<div class="table-scroll"><table class="data-table"><thead><tr><th></th><th>Código</th><th>Diseño</th><th>Iteración</th><th>Fecha</th><th>Máx. kg/cm²</th><th></th></tr></thead><tbody>' +
    lista.map(filaDisenoHtml).join('') + '</tbody></table></div>';
}
function expDisenosHtml(ficha, r){
  var cerrados = r.disenos.filter(function(d){ return estadoCalculado(d) === 'Cerrado'; });
  return '<div class="card"><div class="ev-toolbar"><div class="view-toggle" id="exp-dis-sub">' +
      '<button class="view-toggle-btn'+(expDisenosSub==='abiertos'?' active':'')+'" data-dis-sub="abiertos">Abiertos ('+r.abiertos.length+')</button>' +
      '<button class="view-toggle-btn'+(expDisenosSub==='cerrados'?' active':'')+'" data-dis-sub="cerrados">Cerrados ('+cerrados.length+')</button></div></div>' +
    (expDisenosSub === 'abiertos' ? tablaDisenosHtml(r.abiertos, 'No hay diseños abiertos.') : tablaDisenosHtml(cerrados, 'Todavía no hay diseños cerrados.')) + '</div>';
}

/* ---- Ensayos: estado fresco y endurecido ---- */
function expFrescoHtml(r){
  var filas = [];
  r.disenos.forEach(function(d){
    ((d.resultados && d.resultados.replicas) || []).forEach(function(rep, i){
      var s0 = (rep.slump || [])[0] || {};
      if(!(s0.slump || s0.tempc || rep.pesoUnitario || rep.aire)) return;
      var nombreRep = (d.replicaObjs && d.replicaObjs[i] && d.replicaObjs[i].nombre) || (diseñoTitulo(d) + '-R' + (i + 1));
      filas.push('<tr><td class="mono">'+esc(d.codigo)+'</td><td>'+esc(nombreRep)+'</td><td>'+esc(s0.slump || '—')+'</td><td>'+esc(s0.tempc || '—')+'</td><td>'+esc(s0.tempa || '—')+'</td><td>'+esc(rep.pesoUnitario || '—')+'</td><td>'+esc(rep.aire || '—')+'</td><td>'+esc(rep.cohesividad || '—')+'</td></tr>');
    });
  });
  return '<div class="card" style="margin-bottom:16px;"><div class="section-num">Estado fresco</div>' + (filas.length ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>Código</th><th>Réplica</th><th>Slump 0\' (pulg)</th><th>T° concreto</th><th>T° ambiente</th><th>Peso unitario</th><th>Aire %</th><th>Cohesividad</th></tr></thead><tbody>' + filas.join('') + '</tbody></table></div>'
    : '<p class="nota-sm">Sin resultados.</p>') + '</div>';
}
function expResultadosHtml(m){
  var edades = {};
  m.disenos.forEach(function(d){ Object.keys(resistenciaPorEdad(d)).forEach(function(e){ edades[e] = true; }); });
  var lista = Object.keys(edades).map(Number).sort(function(a,b){ return a-b; });
  if(!lista.length) return '<div class="card"><div class="section-num">Estado endurecido</div><p class="nota-sm">Sin roturas registradas.</p></div>';
  var filas = m.disenos.map(function(d){
    var r = resistenciaPorEdad(d);
    if(!Object.keys(r).length) return '';
    var fcv = n(d.fc);
    return '<tr><td class="mono">'+esc(d.codigo)+'</td><td><b>'+esc(diseñoTitulo(d))+'</b></td><td>'+esc(d.iteracionId||'-')+'</td><td>'+(fcv||'-')+'</td>' +
      lista.map(function(e){
        var v = r[e];
        var ok = isFinite(v) && fcv && e >= 28 ? (v >= fcv ? ' class="ok"' : ' class="bajo"') : '';
        return '<td'+ok+'>'+(isFinite(v) ? fmt(v,1) : '-')+'</td>';
      }).join('') + '</tr>';
  }).join('');
  return '<div class="chart-card"><h4>Estado endurecido: resistencia vs. edad <span class="chart-sub">(promedio de M1–M3 de todas las réplicas, kg/cm²)</span></h4><div class="dash-chart-wrap alto"><canvas id="chart-exp-resultados"></canvas></div></div>' +
    '<div class="card" style="margin-top:16px;"><div class="table-scroll"><table class="data-table"><thead><tr><th>Código</th><th>Diseño</th><th>Iteración</th><th>f\'c</th>' +
    lista.map(function(e){ return '<th>'+e+' d</th>'; }).join('') + '</tr></thead><tbody>'+filas+'</tbody></table></div>' +
    '</div>';
}
function dibujarExpResultados(m){
  if(typeof Chart === 'undefined' || !document.getElementById('chart-exp-resultados')) return;
  var datasets = m.disenos.map(function(d, i){
    var r = resistenciaPorEdad(d);
    var pts = Object.keys(r).map(Number).sort(function(a,b){ return a-b; }).map(function(e){ return {x:e, y:+r[e].toFixed(1)}; });
    var col = PALETA[i % PALETA.length];
    return pts.length ? {label:diseñoTitulo(d), data:pts, borderColor:col, backgroundColor:col, tension:.3, pointRadius:3} : null;
  }).filter(Boolean);
  proyCharts.expRes = new Chart(document.getElementById('chart-exp-resultados'), {
    type:'line', data:{datasets:datasets},
    options:{responsive:true, maintainAspectRatio:false, scales:{x:{type:'linear', title:{display:true, text:'Edad (días)'}}, y:{title:{display:true, text:'kg/cm²'}}},
      plugins:{legend:{position:'bottom', labels:{boxWidth:10, font:{size:10}}}}}
  });
}

/* ---- Comparativo entre iteraciones (dentro de Ensayos) ---- */
var cmpSeleccion = {};
function renderComparativo(m){
  destruirProyChart('cmp');
  var wrap = document.getElementById('cmp-wrap');
  if(!wrap) return;
  var porIter = {};
  m.disenos.forEach(function(d){ if(d.iteracionId) (porIter[d.iteracionId] = porIter[d.iteracionId] || []).push(d); });
  var iters = Object.keys(porIter).sort(function(a,b){ return ordenIteracion(a) - ordenIteracion(b); });
  if(iters.length < 2){ wrap.innerHTML = ''; return; }
  var sel = cmpSeleccion[m.nombre] || iters.slice(-4);
  sel = sel.filter(function(it){ return iters.indexOf(it) > -1; });
  cmpSeleccion[m.nombre] = sel;
  var edadesSet = {};
  var resumen = iters.map(function(it){
    var lista = porIter[it];
    var porEdad = {};
    lista.forEach(function(d){
      var r = resistenciaPorEdad(d);
      Object.keys(r).forEach(function(e){ (porEdad[e] = porEdad[e] || []).push(r[e]); edadesSet[e] = true; });
    });
    var res = {};
    Object.keys(porEdad).forEach(function(e){ res[e] = promedio(porEdad[e]); });
    return {iter:it, n:lista.length, cerrados: lista.filter(function(d){ return estadoCalculado(d) === 'Cerrado'; }).length,
      amc: promedio(lista.map(function(d){ return n(d.amcEfectiva) || NaN; })), cemento: promedio(lista.map(contenidoCemento)),
      costo: promedio(lista.map(function(d){ return n(d.cvdTotal) || NaN; })), res: res};
  });
  var edades = Object.keys(edadesSet).map(Number).sort(function(a,b){ return a-b; });
  var mejorPorEdad = {};
  edades.forEach(function(e){
    var vals = resumen.filter(function(r){ return sel.indexOf(r.iter) > -1 && isFinite(r.res[e]); }).map(function(r){ return r.res[e]; });
    mejorPorEdad[e] = vals.length ? Math.max.apply(null, vals) : NaN;
  });
  wrap.innerHTML =
    '<div class="card"><div class="section-num">Comparativo de iteraciones</div><div class="radar-picker">' +
      iters.map(function(it){ var on = sel.indexOf(it) > -1; return '<label class="chip-check'+(on?' on':'')+'"><input type="checkbox" data-cmp="'+esc(it)+'"'+(on?' checked':'')+'> '+esc(it)+' <span class="mono">('+porIter[it].length+')</span></label>'; }).join('') +
    '</div></div>' +
    '<div class="chart-card" style="margin-top:16px;"><h4>Resistencia promedio por edad <span class="chart-sub">(cada línea es una iteración)</span></h4><div class="dash-chart-wrap alto"><canvas id="chart-cmp"></canvas></div></div>' +
    '<div class="card" style="margin-top:16px;"><div class="table-scroll"><table class="data-table"><thead><tr><th>Iteración</th><th>Diseños</th><th>Cerrados</th><th>a/mc prom.</th><th>Cemento prom. (kg/m³)</th><th>CVD prom. (S/.)</th>' +
      edades.map(function(e){ return '<th>'+e+' d (kg/cm²)</th>'; }).join('') + '</tr></thead><tbody>' +
      resumen.filter(function(r){ return sel.indexOf(r.iter) > -1; }).map(function(r){
        return '<tr><td><b>'+esc(r.iter)+'</b></td><td>'+r.n+'</td><td>'+r.cerrados+'</td><td>'+fmt(r.amc,2)+'</td><td>'+fmt(r.cemento,0)+'</td><td>'+fmt(r.costo,2)+'</td>' +
          edades.map(function(e){ var v = r.res[e]; var mejor = isFinite(v) && v === mejorPorEdad[e] && sel.length > 1; return '<td'+(mejor?' class="ok"':'')+'>'+(isFinite(v)?fmt(v,1):'-')+'</td>'; }).join('') + '</tr>';
      }).join('') +
    '</tbody></table></div></div>';
  if(typeof Chart !== 'undefined'){
    proyCharts.cmp = new Chart(document.getElementById('chart-cmp'), {
      type:'line',
      data:{datasets: resumen.filter(function(r){ return sel.indexOf(r.iter) > -1; }).map(function(r, i){
        var col = PALETA[i % PALETA.length];
        return {label:r.iter, data: Object.keys(r.res).map(Number).sort(function(a,b){ return a-b; }).map(function(e){ return {x:e, y:+r.res[e].toFixed(1)}; }),
          borderColor:col, backgroundColor:col, tension:.3, pointRadius:4, borderWidth:2.5};
      })},
      options:{responsive:true, maintainAspectRatio:false, scales:{x:{type:'linear', title:{display:true, text:'Edad (días)'}}, y:{title:{display:true, text:'kg/cm²'}}},
        plugins:{legend:{position:'bottom', labels:{boxWidth:10}}}}
    });
  }
}

/* ---- Informes RR del proyecto ---- */
function expReportesHtml(m){
  var lista = rrDeProyecto(m.nombre, m.disenos);
  return '<div class="card"><div class="ev-toolbar"><b class="exp-tit">Informes RR</b><button class="btn-add" data-rr-nuevo-proy data-perm="rr:editar">+ Nuevo RR</button></div>' +
    (lista.length ? '<div class="proy-grid">' + lista.map(function(e){
      return '<article class="proy-card"><div class="pc-head"><h4>'+esc(e.nombre)+'</h4>'+(e.generado?'<span class="tag-pill tag-verde">Generado</span>':'<span class="tag-pill tag-gris">Borrador</span>')+'</div>' +
        '<div class="pc-meta"><span>'+e.tipos.length+' diseños · '+e.edades.length+' edades</span><span>'+esc(e.fecha||'')+'</span></div>' +
        '<div class="pc-foot"><span class="mono">'+esc(e.tipos.slice(0,2).map(function(t){ return t.nombre; }).join(', '))+(e.tipos.length>2?'…':'')+'</span><button class="btn-add" data-abrir-rr="'+esc(e.id)+'">Abrir</button></div></article>';
    }).join('') + '</div>' : '<div class="me-vacio">Sin informes RR</div>') + '</div>';
}

function exportarExpediente(ficha){
  var r = resumenProyecto(ficha), m = metricasProyecto(ficha.nombre);
  var resumen = [['Proyecto', ficha.nombre], ['Código', ficha.codigo], ['Tipo', tipoDe(ficha)], ['Responsable', nombreDe(ficha.responsable_id)],
    ['Equipo', (ficha.equipo || []).map(nombreDe).join(', ')], ['Inicio', ficha.fecha_inicio ? isoToDMY(ficha.fecha_inicio) : ''], ['Fin estimado', ficha.fecha_fin ? isoToDMY(ficha.fecha_fin) : ''],
    ['Estado', r.estado], ['Avance', r.avancePct + '%'], ['Diseños', r.disenos.length], ['Cerrados', r.cerrados], ['Roturas atrasadas', r.atrasadas],
    ['Exportado', fechaHora(Date.now()) + ' por ' + (usuarioActual ? usuarioActual.usuario : '')]];
  var obj = [['Objetivo','Cumplimiento','Valor']].concat((ficha.objetivos || []).map(function(o){ var c = cumplimientoObjetivo(o, r.disenos); return [textoObjetivo(o), c.estado, isFinite(c.valor) ? +c.valor.toFixed(1) : '']; }));
  var ens = [['Código','Ensayo','Etapa','Norma / método','Versión']].concat(ficha.ensayos.map(Lab.ensayo).filter(Boolean).map(function(e){ return [e.codigo, e.nombre, etapaLabel(e.etapa), e.metodo, e.version]; }));
  var dis = [['Código','Diseño','Iteración','Fecha','f\'c','a/mc','CVD (S/.)','Estado','Falta']].concat(r.disenos.map(function(d){
    return [d.codigo, diseñoTitulo(d), d.iteracionId||'', d.fecha||'', n(d.fc)||'', n(d.amcEfectiva)||'', n(d.cvdTotal)||'', estadoCalculado(d), faltaDiseno(d).map(function(f){ return f.texto; }).join('; ')];
  }));
  var filasBH = baseHistoricaFilas().filter(function(f){ return f.proyecto === m.nombre; });
  var res = [BH_COLUMNAS.map(function(c){ return c.t; })].concat(filasBH.map(function(f){ return BH_COLUMNAS.map(function(c){ return f[c.k]; }); }));
  var his = [['Fecha','Usuario','Acción','Módulo','Detalle','Motivo']].concat(historialDeProyecto(m.nombre).map(function(h){ return [fechaHora(h.ts), h.usuario, h.accion, h.entidad, h.detalle, h.motivo || '']; }));
  if(exportarExcel('Proyecto - ' + ficha.nombre + '.xlsx', [{nombre:'Resumen', filas:resumen}, {nombre:'Objetivos', filas:obj}, {nombre:'Ensayos', filas:ens}, {nombre:'Diseños', filas:dis}, {nombre:'Resultados', filas:res}, {nombre:'Historial', filas:his}])){
    registrarHistorial('Exportó', 'Proyectos', 'Expediente ' + ficha.nombre, {proyecto:ficha.nombre, codigo:ficha.codigo});
    toast('Proyecto exportado a Excel');
  }
}
document.getElementById('proy-expediente').addEventListener('click', function(e){
  if(e.target.closest('#exp-volver')){ cerrarExpediente(); return; }
  var tab = e.target.closest('[data-exp-tab]');
  if(tab){ expedienteTab = tab.dataset.expTab; renderExpediente(); return; }
  var sub = e.target.closest('[data-dis-sub]');
  if(sub){ expDisenosSub = sub.dataset.disSub; renderExpediente(); return; }
  var ficha = fichaDeProyecto(expedienteProyecto);
  if(e.target.closest('#exp-editar')){ if(exigir('proyectos:editar')) abrirAsistenteProyecto(ficha); return; }
  if(e.target.closest('#exp-evidencia-2')){
    abrirModalEvidencia(expedienteProyecto, '', function(){ expedienteTab = 'muestras'; renderExpediente(); });
    return;
  }
  if(e.target.closest('#exp-exportar')){ exportarExpediente(ficha); return; }
  if(e.target.closest('[data-rr-nuevo-proy]')){
    if(!exigir('rr:editar')) return;
    var nom = expedienteProyecto;
    irATab(HUBS.map(function(h){ return h.tabs; }).reduce(function(x, y){ return x.concat(y); }, []).filter(function(t){ return t.p === 'reporte-rr' && t.v === 'informes'; })[0]);
    setTimeout(function(){ document.getElementById('btn-generar-rr').click(); var sel = document.getElementById('rrg-proyecto'); sel.value = nom; sel.dispatchEvent(new Event('change')); }, 80);
    return;
  }
  if(e.target.closest('[data-etiquetas-proyecto]')){ abrirPanelEtiquetas(expedienteProyecto); return; }
  if(e.target.closest('#exp-nuevo-diseno')){
    if(!exigir('disenos:crear')) return;
    showPanel('disenos'); showSubTab('calcular');
    fillProyectoCatalogoSelect(document.getElementById('pp-proyecto'), expedienteProyecto);
    fillPpIteracionSelect(expedienteProyecto, '');
    LectorMezcla.refrescar();
    return;
  }
  var act = e.target.closest('[data-exp-act]');
  if(act){
    var d = disenoPorCodigo(act.dataset.codigo);
    if(!d) return;
    if(act.dataset.expAct === 'flujo') abrirFlujoDiseno(d);
    else if(act.dataset.expAct === 'view') openDesignModal(d);
    else if(act.dataset.expAct === 'informe') openInformeModal(d);
    else if(act.dataset.expAct === 'etiquetas') abrirEtiquetas(d.codigo);
    else if(act.dataset.expAct === 'resultados'){ if(exigir('resultados:registrar')) openResultsModal(d, disenos.indexOf(d)); }
    return;
  }
  var rr = e.target.closest('[data-abrir-rr]');
  if(rr){ abrirRR(rr.dataset.abrirRr); return; }
  if(e.target.closest('#exp-galeria')){ manejarClickGaleria(e, function(){ renderExpediente(); }); }
});
document.getElementById('proy-expediente').addEventListener('change', function(e){
  var it = e.target.dataset.cmp;
  if(!it) return;
  var sel = cmpSeleccion[expedienteProyecto] || [];
  if(e.target.checked){ if(sel.indexOf(it) === -1) sel.push(it); }
  else sel = sel.filter(function(x){ return x !== it; });
  cmpSeleccion[expedienteProyecto] = sel;
  renderComparativo(metricasProyecto(expedienteProyecto));
});
PANEL_HOOKS.proyectos = function(){ renderProyectosPanel(); };
// Tocar "Proyectos" en el menú siempre vuelve a la lista (cierra el proyecto abierto).
document.querySelector('.side-nav [data-panel="proyectos"]').addEventListener('click', function(){ expedienteProyecto = null; }, true);
