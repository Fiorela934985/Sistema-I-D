/* Sistema I+D — Todo se registra dentro del proyecto: un espacio por cada cosa elegida al crearlo.
   Formatos muestra lo mismo de todos los proyectos, solo para ver. Va después de los demás módulos. */
'use strict';

/* ---------- registros simples: ensayos sin pantalla propia (agregados, químicos y los que agregue el laboratorio) ---------- */
var registrosEnsayo = load('sid_ensayos_proy', []);
function saveRegistrosEnsayo(){ save('sid_ensayos_proy', registrosEnsayo); }
var ENS_CON_ESPACIO = ['ens-diseno', 'ens-elaboracion', 'ens-compresion', 'ens-compresion-cubos'].concat(COLS_FRESCO.map(function(c){ return c.ens; }));
function ensayosDelProyecto(ficha){ return (ficha ? ficha.ensayos : []).map(Lab.ensayo).filter(Boolean); }
function ensayosSimples(ficha, etapa){ return ensayosDelProyecto(ficha).filter(function(e){ return e.etapa === etapa && ENS_CON_ESPACIO.indexOf(e.id) === -1; }); }
function camposDeEnsayo(e){ return (e.campos || []).length ? e.campos : [{clave:'valor', etiqueta:'Resultado', unidad:e.unidades || '', tipo:'texto'}]; }
function registrosDe(fichaId, ensayoId){
  return registrosEnsayo.filter(function(r){ return !r.anulado && r.proyecto_id === fichaId && r.ensayo_id === ensayoId; }).sort(function(a, b){ return (b.fecha || '').localeCompare(a.fecha || '') || b.id.localeCompare(a.id); });
}
function espacioEnsayoHtml(ficha, e){
  var puede = can('resultados:registrar'), campos = camposDeEnsayo(e), lista = registrosDe(ficha.id, e.id);
  return '<div class="card esp-ens" data-esp-ens="' + esc(e.id) + '"><div class="esp-tit"><b>' + esc(e.nombre) + '</b><small>' + esc(e.metodo || '') + '</small></div>' +
    '<div class="table-scroll"><table class="data-table"><thead><tr><th>Fecha</th><th>Muestra</th>' + campos.map(function(c){ return '<th>' + esc(c.etiqueta) + (c.unidad ? ' (' + esc(c.unidad) + ')' : '') + '</th>'; }).join('') + '<th>Registró</th><th></th></tr></thead><tbody>' +
    (puede ? '<tr class="esp-nuevo"><td><input type="date" class="fmt-in" data-en="fecha" value="' + todayISO() + '"></td><td><input type="text" class="fmt-in" data-en="muestra" maxlength="120" placeholder="Muestra"></td>' +
      campos.map(function(c){ return '<td><input type="text" class="fmt-in fmt-corto" data-en-campo="' + esc(c.clave) + '"' + (c.tipo === 'texto' ? '' : ' inputmode="decimal"') + ' aria-label="' + esc(c.etiqueta) + '"></td>'; }).join('') +
      '<td></td><td><button class="btn-add" data-en-guardar>Guardar</button></td></tr>' : '') +
    lista.map(function(r){
      return '<tr><td>' + isoToDMY(r.fecha) + '</td><td>' + esc(r.muestra || '—') + '</td>' + campos.map(function(c){ var v = (r.valores || {})[c.clave]; return '<td><b>' + esc(v === undefined || v === '' ? '—' : v) + '</b></td>'; }).join('') +
        '<td>' + esc(nombreDe(r.registrado_por) || '') + '</td><td>' + (puede ? '<button class="btn-icon danger" data-en-anular="' + esc(r.id) + '" title="Anular">×</button>' : '') + '</td></tr>';
    }).join('') + (!puede && !lista.length ? '<tr><td colspan="' + (campos.length + 4) + '" class="nota-sm">Sin registros</td></tr>' : '') + '</tbody></table></div></div>';
}
function guardarRegistroEnsayo(box){
  var ficha = fichaDeProyecto(expedienteProyecto), e = Lab.ensayo(box.dataset.espEns);
  if(!ficha || !e || !exigir('resultados:registrar') || !exigirEnsayos([e.id], null)) return;
  var campos = camposDeEnsayo(e), valores = {}, mal = '', alguno = false;
  campos.forEach(function(c){
    var v = box.querySelector('[data-en-campo="' + c.clave + '"]').value.trim();
    if(!v) return;
    alguno = true;
    if(c.tipo !== 'texto'){ v = v.replace(',', '.'); if(!isFinite(Number(v))) mal = c.etiqueta; }
    valores[c.clave] = v;
  });
  var fecha = box.querySelector('[data-en="fecha"]').value;
  if(mal){ toast(mal + ' debe ser un número'); return; }
  if(!fecha){ toast('Pon la fecha'); return; }
  if(!alguno){ toast('Escribe al menos un resultado'); return; }
  var r = {id:'EN-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), proyecto_id:ficha.id, ensayo_id:e.id, fecha:fecha, muestra:box.querySelector('[data-en="muestra"]').value.trim(), valores:valores,
    registrado_por:usuarioActual.id, registrado_en:new Date().toISOString()};
  registrosEnsayo.push(r);
  saveRegistrosEnsayo();
  registrarHistorial('Registró', 'Ensayos', e.nombre + (r.muestra ? ' · ' + r.muestra : ''), {proyecto:ficha.nombre, ref:r.id, despues:valores});
  toast('Guardado');
  renderExpediente();
}
function anularRegistroEnsayo(id){
  var r = registrosEnsayo.filter(function(x){ return x.id === id; })[0];
  if(!r || !exigir('resultados:registrar')) return;
  var e = Lab.ensayo(r.ensayo_id);
  pedirMotivo('Anular registro', '<p>' + esc((e ? e.nombre : '') + (r.muestra ? ' · ' + r.muestra : '')) + '</p>', function(m){
    r.anulado = true; r.motivo_anulacion = m; r.anulado_por = usuarioActual.id; r.anulado_en = new Date().toISOString();
    saveRegistrosEnsayo();
    registrarHistorial('Anuló', 'Ensayos', (e ? e.nombre : '') + (r.muestra ? ' · ' + r.muestra : ''), {proyecto:expedienteProyecto, ref:r.id, motivo:m});
    renderExpediente();
  });
}

/* ---------- pestañas del proyecto: solo lo que se eligió ---------- */
EXP_TABS = [
  {id:'resumen', label:'Resumen', ico:'resumen'},
  {id:'agregados', label:'Agregados', ico:'mezcla', hay:function(f, et){ return et.caracterizacion; }},
  {id:'disenos', label:'Diseños', ico:'disenos', hay:function(f, et){ return et.diseno; }},
  {id:'elaboracion', label:'Elaboración', ico:'insumos', hay:function(f, et){ return et.elaboracion; }},
  {id:'fresco', label:'Estado fresco', ico:'fresco', hay:function(f, et){ return et.fresco; }},
  {id:'thermo', label:'Thermocrete', ico:'thermo', hay:function(f){ return f.ensayos.indexOf('ens-fragua') > -1; }},
  {id:'roturas', label:'Roturas', ico:'roturas', hay:function(f, et){ return et.endurecido; }},
  {id:'resultados', label:'Resultados', ico:'indicadores'},
  {id:'quimicos', label:'Químicos', ico:'metodos', hay:function(f, et){ return et.otro; }},
  {id:'muestras', label:'Muestras', ico:'etiquetas'},
  {id:'informes', label:'Informes RR', ico:'informe'},
  {id:'plan', label:'Plan de trabajo', ico:'plan'}
];
EXP_TAB_ALIAS = {ensayos:'fresco', comparativo:'resultados', evidencias:'muestras', reportes:'informes', historial:'resumen', archivo:'disenos'};
tabsDeProyecto = function(ficha){ var et = etapasDelChecklist(ficha); return EXP_TABS.filter(function(t){ return !t.hay || t.hay(ficha, et); }); };
function colsFresco(){
  var p = fmtProy(), f = p && fichaDeProyecto(p);
  return f ? COLS_FRESCO.filter(function(c){ return f.ensayos.indexOf(c.ens) > -1; }) : COLS_FRESCO;
}

/* Resultados: lo registrado en cada ensayo elegido, en un solo lugar y solo para ver */
function expResultadosEnsayosHtml(ficha, r, m){
  var et = etapasDelChecklist(ficha), html = '', faltan = [];
  var simples = ensayosDelProyecto(ficha).filter(function(e){ return ENS_CON_ESPACIO.indexOf(e.id) === -1; });
  var bloque = function(etapa, titulo){
    var tarj = '';
    simples.filter(function(e){ return e.etapa === etapa; }).forEach(function(e){
      var lista = registrosDe(ficha.id, e.id);
      if(!lista.length){ faltan.push(e.nombre); return; }
      tarj += '<div class="res-ens"><b>' + esc(e.nombre) + '</b><dl>' + camposDeEnsayo(e).map(function(c){
        var vals = lista.map(function(x){ return (x.valores || {})[c.clave]; }).filter(function(v){ return v !== undefined && v !== ''; });
        if(!vals.length) return '';
        var nums = c.tipo === 'texto' ? [] : vals.map(Number).filter(isFinite);
        return '<div><dt>' + esc(c.etiqueta) + '</dt><dd>' + esc(nums.length ? String(Math.round(promedio(nums) * 1000) / 1000) : vals[0]) + (c.unidad ? ' <small>' + esc(c.unidad) + '</small>' : '') + '</dd></div>';
      }).join('') + '</dl><small>' + (lista.length === 1 ? '1 registro' : 'Promedio de ' + lista.length + ' registros') + ' · ' + isoToDMY(lista[0].fecha) + '</small></div>';
    });
    if(tarj) html += '<div class="card"><div class="section-num">' + titulo + '</div><div class="res-grid">' + tarj + '</div></div>';
  };
  bloque('caracterizacion', 'Agregados');
  bloque('diseno', 'Diseño'); bloque('elaboracion', 'Elaboración');
  if(et.fresco){ if(r.disenos.some(tieneFresco)) html += expFrescoHtml(r); else if(colsFresco().length) faltan.push('Estado fresco'); bloque('fresco', 'Otros ensayos en estado fresco'); }
  if(et.endurecido){ if(r.disenos.some(function(d){ return Object.keys(resistenciaPorEdad(d)).length; })) html += expResultadosHtml(m); else faltan.push('Roturas'); bloque('endurecido', 'Otros ensayos en estado endurecido'); }
  bloque('otro', 'Químicos');
  return html + (faltan.length ? '<div class="card"><div class="section-num">Sin resultados todavía</div><div class="chips-fila">' + faltan.map(function(f){ return '<span class="chip-campo">' + esc(f) + '</span>'; }).join('') + '</div></div>' : '');
}

/* Las tablas de registro se usan tal cual dentro del proyecto: se traen y al salir vuelven a su lugar */
var espPrestados = [];
function traerAlProyecto(nodo, cont){
  if(!nodo) return;
  var marca = document.createComment('esp');
  nodo.parentNode.insertBefore(marca, nodo);
  espPrestados.push({n:nodo, m:marca, d:nodo.style.display});
  cont.appendChild(nodo);
  nodo.style.display = 'block';
}
function devolverPrestados(){
  espPrestados.forEach(function(x){ x.m.parentNode.insertBefore(x.n, x.m); x.m.remove(); x.n.style.display = x.d; });
  espPrestados = [];
}
var expNuevoDiseno = false, expRRAbierto = '';
var _renderExpediente = renderExpediente;
renderExpediente = function(){
  var ant = document.activeElement, y = window.scrollY;
  devolverPrestados();
  _renderExpediente();
  if(ant && ant.closest && ant.closest('#proy-expediente')) window.scrollTo(0, y);
};
renderExpedienteTab = function(ficha, r){
  Object.keys(proyCharts).forEach(destruirProyChart);
  var c = document.getElementById('exp-contenido'), m = metricasProyecto(ficha.nombre), t = expedienteTab;
  if(t !== 'disenos') expNuevoDiseno = false;
  if(t !== 'informes') expRRAbierto = '';
  var simples = function(etapa){ return ensayosSimples(ficha, etapa).map(function(e){ return espacioEnsayoHtml(ficha, e); }).join(''); };
  if(t === 'resumen') c.innerHTML = expResumenHtml(ficha, r);
  else if(t === 'agregados') c.innerHTML = simples('caracterizacion');
  else if(t === 'quimicos') c.innerHTML = simples('otro');
  else if(t === 'disenos'){
    if(expNuevoDiseno){ c.innerHTML = '<button class="btn-link esp-volver" data-esp-volver>‹ Diseños del proyecto</button>'; traerAlProyecto(document.getElementById('sub-calcular'), c); }
    else c.innerHTML = expDisenosHtml(ficha, r) + simples('diseno');
  }
  else if(t === 'elaboracion') c.innerHTML = r.disenos.map(function(d){
      return '<div class="card esp-elab" data-codigo="' + esc(d.codigo) + '"><div class="esp-tit"><b>' + esc(diseñoTitulo(d)) + '</b><small>' + esc(d.codigo) + '</small>' +
        ((d.replicaObjs || []).length ? '<button class="btn-link" data-flujo-acc="etiquetas">Etiquetas</button>' : '<button class="btn-add" data-flujo-acc="replicas" data-perm="disenos:crear">Definir réplicas</button>') + '</div>' + tablaReplicasHtml(d) + '</div>';
    }).join('') + simples('elaboracion') || '<div class="card me-vacio">Sin diseños</div>';
  else if(t === 'fresco'){
    c.innerHTML = '';
    if(colsFresco().length){ traerAlProyecto(document.getElementById('sub-fresco'), c); renderFormatoFresco(); }
    c.insertAdjacentHTML('beforeend', simples('fresco'));
  }
  else if(t === 'thermo'){ c.innerHTML = ''; traerAlProyecto(document.getElementById('tc-root'), c); renderThermocrete(); }
  else if(t === 'roturas'){
    c.innerHTML = '';
    var prob = ficha.ensayos.indexOf('ens-compresion') > -1, cub = ficha.ensayos.indexOf('ens-compresion-cubos') > -1;
    if(prob || cub){ if(prob !== cub) roFormatoTipo = prob ? 'Probetas' : 'Cubos'; traerAlProyecto(document.getElementById('ro-sub-formato'), c); renderRoturasFormato(); }
    c.insertAdjacentHTML('beforeend', simples('endurecido'));
  }
  else if(t === 'resultados'){ c.innerHTML = expResultadosEnsayosHtml(ficha, r, m) + '<div id="cmp-wrap" style="margin-top:16px;"></div>'; dibujarExpResultados(m); renderComparativo(m); }
  else if(t === 'muestras'){ c.innerHTML = expMuestrasHtml(ficha, r); cargarMiniaturas(c); }
  else if(t === 'informes'){
    if(expRRAbierto && rrFind(expRRAbierto)){
      c.innerHTML = '<button class="btn-link esp-volver" data-esp-volver>‹ Informes del proyecto</button>';
      montarVistasRR(); traerAlProyecto(document.getElementById('rr-vista-informes'), c);
      rrActiveId = expRRAbierto; renderRRDetail();
    } else c.innerHTML = expReportesHtml(m);
  }
  else if(t === 'plan') c.innerHTML = expPlanHtml(ficha);
};
document.getElementById('proy-expediente').addEventListener('click', function(e){
  var t = e.target;
  if(t.closest('[data-esp-volver]')){ expNuevoDiseno = false; expRRAbierto = ''; renderExpediente(); return; }
  var g = t.closest('[data-en-guardar]');
  if(g){ guardarRegistroEnsayo(g.closest('[data-esp-ens]')); return; }
  var an = t.closest('[data-en-anular]');
  if(an){ anularRegistroEnsayo(an.dataset.enAnular); return; }
  var el = t.closest('.esp-elab [data-flujo-acc]');
  if(el){ flujoDisenoCodigo = el.closest('.esp-elab').dataset.codigo; clickFlujo(e); }
});
document.getElementById('proy-expediente').addEventListener('keydown', function(e){
  if(e.key === 'Enter' && e.target.closest('.esp-nuevo')){ e.preventDefault(); guardarRegistroEnsayo(e.target.closest('[data-esp-ens]')); }
});

/* ---------- entradas: lo que antes registraba en Formatos ahora abre el proyecto ---------- */
function irAProyecto(nombre, tab){
  if(nombre && fichaDeProyecto(nombre)){ expNuevoDiseno = false; if(fmtProy() !== nombre || expedienteTab !== tab) abrirExpediente(nombre, tab); return true; }
  return false;
}
var _showPanel = showPanel;
showPanel = function(n){
  devolverPrestados();
  if(n === 'proyectos' && panelActual !== 'proyectos' && expedienteTab === 'disenos') expNuevoDiseno = false;
  _showPanel(n);
  if(usuarioActual) aplicarPermisos();
};
var _rutaCargaModal = openRoturaCargaModal;
openRoturaCargaModal = function(id){
  var c = roturaCargas.filter(function(x){ return x.id === id; })[0];
  if(c) irAProyecto(c.proyecto, 'roturas');
  _rutaCargaModal(id);
};
var _resultsModal = openResultsModal;
openResultsModal = function(d, i){ irAProyecto(proyectoNombre(d.proyectoId), 'fresco'); _resultsModal(d, i); };
var _abrirElab = abrirElaboracion;
abrirElaboracion = function(d, k, ini){ irAProyecto(proyectoNombre(d.proyectoId), 'elaboracion'); _abrirElab(d, k, ini); };
var _flujo = abrirFlujoDiseno;
abrirFlujoDiseno = function(d){ if(d) irAProyecto(proyectoNombre(d.proyectoId), fmtProy() === proyectoNombre(d.proyectoId) ? expedienteTab : 'disenos'); _flujo(d); };
var _duplicar = duplicateDesignToForm;
duplicateDesignToForm = function(d){ if(irAProyecto(proyectoNombre(d.proyectoId), 'disenos')){ showSubTab('calcular'); LectorMezcla.duplicar(d); } else toast('El diseño no tiene proyecto'); };
var _manual = abrirRegistroManual;
abrirRegistroManual = function(){ _manual(); var s = document.getElementById('man-proyecto'); if(s && fmtProy()){ s.value = fmtProy(); s.disabled = true; } };
var _tcElegibles = tcDisenosElegibles;
tcDisenosElegibles = function(){ var p = fmtProy(); return _tcElegibles().filter(function(d){ return !p || proyectoNombre(d.proyectoId) === p; }); };
abrirRR = function(id){
  var e = rrFind(id), p = e && (e.proyecto || proyectoNombre(e.proyectoId));
  rrActiveId = id; rrVista = 'informes';
  if(p && fichaDeProyecto(p)){ expRRAbierto = id; expedienteTab = 'informes'; abrirExpediente(p, 'informes'); }
  else showPanel('reporte-rr');
};
var _rrLista = renderRRStudyList;
renderRRStudyList = function(){
  _rrLista();
  var p = fmtProy();
  if(!p) return;
  document.querySelectorAll('#rr-study-list .rr-study-card').forEach(function(x){ var e = rrFind(x.dataset.id); x.style.display = e && (e.proyecto || proyectoNombre(e.proyectoId)) === p ? '' : 'none'; });
};
/* Diseños › nuevo: solo dentro del proyecto. «Ensayos» es la vista general de los registros simples */
var _showSubTab = showSubTab;
showSubTab = function(n){
  var ens = document.getElementById('sub-ensayos');
  if(n === 'calcular' && usuarioActual){
    if(!fmtProy()){ expedienteProyecto = null; showPanel('proyectos'); toast('Abre el proyecto para registrar el diseño'); return; }
    expedienteTab = 'disenos'; expNuevoDiseno = true;
    _renderExpediente && renderExpediente();
    fillProyectoCatalogoSelect(document.getElementById('pp-proyecto'), expedienteProyecto);
    fillPpIteracionSelect(expedienteProyecto, document.getElementById('pp-iteracion-select').value || '');
    LectorMezcla.refrescar();
    window.scrollTo(0, 0);
    return;
  }
  if(usuarioActual && fmtProy()){ expNuevoDiseno = false; renderExpediente(); return; }
  if(n === 'ensayos'){
    ['tabla', 'calcular', 'fresco', 'historico'].forEach(function(s){ document.getElementById('sub-' + s).style.display = 'none'; });
    subTabDisenos = 'ensayos'; ens.style.display = 'block'; renderEnsayosGlobal(); return;
  }
  if(ens) ens.style.display = 'none';
  _showSubTab(n);
};
document.getElementById('sub-fresco').insertAdjacentHTML('afterend', '<div class="card sub-panel" id="sub-ensayos" style="display:none;"></div>');
function renderEnsayosGlobal(){
  var lista = registrosEnsayo.filter(function(r){ return !r.anulado; }).sort(function(a, b){ return (b.fecha || '').localeCompare(a.fecha || ''); });
  document.getElementById('sub-ensayos').innerHTML = '<div class="table-scroll"><table class="data-table"><thead><tr><th>Fecha</th><th>Proyecto</th><th>Ensayo</th><th>Muestra</th><th>Resultado</th><th>Registró</th></tr></thead><tbody>' +
    (lista.map(function(r){
      var e = Lab.ensayo(r.ensayo_id) || {nombre:'', campos:[]}, f = fichaPorId(r.proyecto_id);
      return '<tr><td>' + isoToDMY(r.fecha) + '</td><td>' + esc(f ? f.nombre : '—') + '</td><td>' + esc(e.nombre) + '</td><td>' + esc(r.muestra || '—') + '</td><td>' +
        camposDeEnsayo(e).filter(function(c){ return (r.valores || {})[c.clave]; }).map(function(c){ return esc(c.etiqueta) + ' <b>' + esc(r.valores[c.clave]) + ' ' + esc(c.unidad || '') + '</b>'; }).join(' · ') + '</td><td>' + esc(nombreDe(r.registrado_por) || '') + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="nota-sm">Sin registros</td></tr>') + '</tbody></table></div>';
}
PANEL_HOOKS.disenos = function(){ var s = subTabDisenos; showSubTab(s === 'calcular' || s === 'historico' || !s ? 'tabla' : s); };

if(typeof Chart !== 'undefined') Chart.defaults.font.family = 'Arial, Helvetica, sans-serif';
