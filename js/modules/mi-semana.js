/* Sistema I+D — Fase 6: Inicio "Mi semana" (sección 5). Nadie lo llena: junta lo de Proyectos, Planificación y Formatos.
   Grilla de 12: barra (12) · Mis pendientes (8) + Poza de curado (4) · Calendario semanal (12) ·
   Actividades (8) + Diseños de la semana (4) + Proyectos de esta semana (4). Cada bloque muestra 3 a 5 y tiene Ver todo.
   Mío / Todo el equipo: el técnico entra a Mío (el equipo lo ve en solo lectura); el líder entra a Todo el equipo.
   Poza: lectura diaria con semáforo; fuera del rango abre un trabajo no conforme con las probetas que estaban curando. */
'use strict';

var lecturasPoza = load('sid_poza', []);
function savePoza(){ save('sid_poza', lecturasPoza); }
var msAlcance = null;
var msLunes = lunesDe(todayISO());
var msExpandido = {};
var MS_MAX = 5;
var msTab = 'act';

function esEquipo(){ return msAlcance === 'equipo'; }
function yoId(){ return usuarioActual ? usuarioActual.id : ''; }
function puedeActuar(uid){ return !uid || uid === yoId() || can('inicio:equipo'); }
function rangoSemanaTexto(lunes){
  var a = new Date(lunes + 'T00:00:00'), b = new Date(addDaysISO(lunes, 6) + 'T00:00:00');
  return a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + MES_NOMBRES[a.getMonth()].slice(0, 3).toLowerCase() : '') + '–' + b.getDate() + ' ' + MES_NOMBRES[b.getMonth()].slice(0, 3).toLowerCase() + ' ' + b.getFullYear();
}

/* ================= DATOS DE LA SEMANA ================= */
function cargaEsMia(c){
  if(c.aCargoDeId) return c.aCargoDeId === yoId();
  var d = c.disenoCodigoDiseno ? disenoPorCodigo(c.disenoCodigoDiseno) : null;
  return !!d && d.asignadoA === yoId();
}
function pendientesInicio(){
  var hoy = todayISO();
  var roturas = roturaCargas.filter(function(c){
    if(c.estado !== 'pendiente' || !c.codigo) return false;
    if(!esEquipo() && !cargaEsMia(c)) return false;
    return cargaAtrasada(c) || cargaActiva(c) || !c.horaElaboracion && c.fechaEnsayo <= hoy;
  }).map(function(c){ return {tipo:'rotura', c:c, hoy:!cargaAtrasada(c), orden:cargaAtrasada(c) ? 1 : 0}; });
  var dis = disenos.filter(function(d){ return (esEquipo() ? !!d.asignadoA || !!d.flujo : d.asignadoA === yoId()) && estadoCalculado(d) === 'Abierto'; })
    .map(function(d){ return {tipo:'diseno', d:d, orden:2}; });
  return roturas.sort(function(a,b){ return a.orden - b.orden || (diaDeActivacion(a.c) || '').localeCompare(diaDeActivacion(b.c) || ''); })
    .concat(dis.sort(function(a,b){ return (b.d.ts || 0) - (a.d.ts || 0); }));
}
function actividadesInicio(lunes){
  return actividadesDeSemana(lunes).filter(function(a){ return (esEquipo() || a.responsable_id === yoId()) && (a.estado === 'publicada' || can('actividades:publicar')); })
    .sort(function(a,b){ return a.desde.localeCompare(b.desde); });
}
function fechaElabDiseno(d){
  var f = (d.replicaObjs || []).map(function(r){ return r.elaboracion && r.elaboracion.fecha; }).filter(Boolean).sort();
  return f[0] || d.fechaElaboracionISO || dmyToISO(d.fecha) || '';
}
function disenosSemana(lunes){
  var dom = addDaysISO(lunes, 6);
  return disenos.filter(function(d){
    if(!esEquipo() && d.asignadoA !== yoId()) return false;
    var reps = (d.replicaObjs || []).map(function(r){ return r.elaboracion && r.elaboracion.fecha; }).filter(Boolean);
    var fechas = reps.length ? reps : [fechaElabDiseno(d)];
    return fechas.some(function(f){ return f >= lunes && f <= dom; });
  });
}
function roturasSemana(lunes){
  var dom = addDaysISO(lunes, 6);
  return roturaCargas.filter(function(c){ return c.fechaEnsayo >= lunes && c.fechaEnsayo <= dom && (esEquipo() || cargaEsMia(c)); });
}
/* Proyectos de la semana = unión sin repetir de los proyectos de actividades, diseños y roturas de la semana */
function proyectosSemana(lunes){
  var set = {};
  actividadesInicio(lunes).forEach(function(a){ if(a.proyecto) set[a.proyecto] = true; });
  disenosSemana(lunes).forEach(function(d){ var p = proyectoNombre(d.proyectoId); if(p) set[p] = true; });
  roturasSemana(lunes).forEach(function(c){ if(c.proyecto) set[c.proyecto] = true; });
  return Object.keys(set).map(function(n){ var f = fichaDeProyecto(n); return {nombre:n, avance:f ? resumenProyecto(f).avancePct : 0}; });
}

/* ================= POZA DE CURADO ================= */
function lecturaDelDia(iso){ return lecturasPoza.filter(function(l){ return l.fecha === iso && !l.anulada; }).sort(function(a,b){ return (b.hora || '').localeCompare(a.hora || ''); })[0] || null; }
function enRango(t){ return Lab.pozaEnRango(Number(t)); }
/* Probetas que estaban curando un día: elaboradas hasta ese día y todavía sin romper */
function probetasCurando(iso){
  var vistos = {};
  roturaCargas.concat(roturasAnuladas).forEach(function(c){
    if(!c.codigo || !c.fechaElaboracion || c.fechaElaboracion > iso) return;
    var hasta = c.estado === 'completado' ? (c.fechaEnsayoReal || c.fechaEnsayo) : addDaysISO(todayISO(), 1);
    if(iso <= hasta) vistos[c.codigo] = c.proyecto || '';
  });
  return Object.keys(vistos).sort().map(function(k){ return {codigo:k, proyecto:vistos[k]}; });
}
function abrirTncPoza(l){
  var afectadas = probetasCurando(l.fecha);
  var t = {id:Lab.idNuevo('tnc'), codigo:siguienteCodigoTnc(), tipo:'poza', origen:'automatico', alerta:false, estado:'Abierto', codigos:afectadas.map(function(a){ return a.codigo; }),
    lectura_id:l.id, proyecto:'', detalle:'Poza a ' + l.temp + ' °C el ' + isoToDMY(l.fecha) + ' ' + (l.hora || '') + ' (rango ' + Lab.configNum('poza_min') + '–' + Lab.configNum('poza_max') + ' °C) · ' + afectadas.length + ' código(s) curando',
    creado_en:new Date().toISOString(), creado_por:yoId()};
  trabajosNoConformes.unshift(t);
  saveTnc();
  registrarHistorial('Abrió', 'Trabajo no conforme', t.codigo + ' · Poza de curado fuera de rango · ' + l.temp + ' °C', {ref:t.codigo});
  if(typeof encolarCorreo === 'function') lideres().forEach(function(id){ encolarCorreo(id, 'Trabajo no conforme', t.codigo + ' · Poza de curado fuera de rango', [t.detalle, 'Códigos: ' + (t.codigos.join(', ') || '—')], '#no-conforme'); });
  return t;
}
/* Tres tiempos de lectura por día: mañana, mediodía y tarde. Las lecturas viejas sin turno se ubican por la hora. */
var TURNOS_POZA = [{id:'manana', l:'Mañana', h:'08:00'}, {id:'mediodia', l:'Mediodía', h:'12:00'}, {id:'tarde', l:'Tarde', h:'17:00'}];
function turnoDeLectura(l){
  if(l.turno) return l.turno;
  var h = Number(String(l.hora || '12:00').split(':')[0]);
  return h < 11 ? 'manana' : (h < 15 ? 'mediodia' : 'tarde');
}
function turnoNombre(id){ var t = TURNOS_POZA.filter(function(x){ return x.id === id; })[0]; return t ? t.l : ''; }
/* Lectura vigente de cada turno de un día: {manana:l, mediodia:l, tarde:l} (la más reciente si hay varias) */
function lecturasTurnosDia(iso){
  var out = {};
  lecturasPoza.filter(function(l){ return l.fecha === iso && !l.anulada; }).sort(function(a, b){ return (a.creado_en || '').localeCompare(b.creado_en || ''); })
    .forEach(function(l){ out[turnoDeLectura(l)] = l; });
  return out;
}
/* Tres puntos (mañana · mediodía · tarde) con su estado, para el Inicio y la ventana de la poza */
function turnosPozaHtml(iso){
  var t = lecturasTurnosDia(iso);
  return '<span class="pz-turnos">' + TURNOS_POZA.map(function(x){
    var l = t[x.id], e = l ? (enRango(l.temp) ? 'ok' : 'mal') : 'sin';
    return '<span class="pz-t ' + e + '" data-tip="' + esc(x.l + ': ' + (l ? fmt(Number(l.temp), 1) + ' °C · ' + (l.hora || '') : 'sin lectura')) + '"><i></i>' + x.l.charAt(0) + (x.id === 'mediodia' ? 'D' : '') + '</span>';
  }).join('') + '</span>';
}
/* Vistazo de los últimos 7 días: una columna por día y una fila por tiempo; tocar un día lo abre para registrar */
function pozaDiasHtml(sel){
  var hoy = todayISO(), dias = [];
  for(var i = 6; i >= 0; i--) dias.push(addDaysISO(hoy, -i));
  var porDia = {}; dias.forEach(function(iso){ porDia[iso] = lecturasTurnosDia(iso); });
  var cab = dias.map(function(iso){
    var f = new Date(iso + 'T00:00:00'), n = TURNOS_POZA.filter(function(x){ return porDia[iso][x.id]; }).length;
    return '<button type="button" class="pzd-dia' + (iso === sel ? ' sel' : '') + (iso === hoy ? ' hoy' : '') + '" data-pz-dia="' + iso + '" data-tip="' + n + ' de 3 lecturas">' +
      '<small>' + (iso === hoy ? 'Hoy' : DIAS_SEMANA_CORTOS[(f.getDay() + 6) % 7]) + '</small><b>' + f.getDate() + '</b></button>';
  }).join('');
  var filas = TURNOS_POZA.map(function(x){
    return '<span class="pzd-t">' + x.l + '</span>' + dias.map(function(iso){
      var l = porDia[iso][x.id];
      return '<span class="pzd-v ' + (l ? (enRango(l.temp) ? 'ok' : 'mal') : 'sin') + (iso === sel ? ' sel' : '') + '"' + (l ? ' data-tip="' + esc((l.hora || '') + ' · ' + (nombreDe(l.registrado_por) || '')) + '"' : '') + '>' + (l ? fmt(Number(l.temp), 1) : '—') + '</span>';
    }).join('');
  }).join('');
  return '<div class="pzd-cab"><b>Últimos 7 días</b><small>Toca un día para completarlo</small></div><div class="pzd-grid"><span></span>' + cab + filas + '</div>';
}
function pintarTurnosPoza(){
  var fecha = document.getElementById('poza-fecha').value || todayISO(), hechas = lecturasTurnosDia(fecha);
  var h = new Date().getHours(), sugerido = h < 11 ? 'manana' : (h < 15 ? 'mediodia' : 'tarde');
  document.getElementById('poza-turnos').innerHTML = TURNOS_POZA.map(function(x){
    var l = hechas[x.id];
    if(l) return '<div class="pzt-fila hecha"><span class="pzt-nom"><b>' + x.l + '</b><small>' + esc(l.hora || '') + ' · ' + esc(nombreDe(l.registrado_por) || '') + '</small></span>' +
      '<span class="pzt-val ' + (enRango(l.temp) ? 'ok' : 'mal') + '">' + fmt(Number(l.temp), 1) + ' °C</span><button type="button" class="btn-link" data-pz-anular="' + esc(l.id) + '">Anular</button></div>';
    return '<div class="pzt-fila" data-pzt="' + x.id + '"><span class="pzt-nom"><b>' + x.l + '</b><small>Pendiente</small></span>' +
      '<input type="time" data-pzt-hora value="' + (fecha === todayISO() && x.id === sugerido ? String(h).padStart(2, '0') + ':' + String(new Date().getMinutes()).padStart(2, '0') : x.h) + '" aria-label="Hora ' + x.l + '">' +
      '<input type="text" inputmode="decimal" data-pzt-temp placeholder="°C" aria-label="Temperatura ' + x.l + '"></div>';
  }).join('');
  document.getElementById('poza-dias').innerHTML = pozaDiasHtml(fecha);
  var falta = TURNOS_POZA.filter(function(x){ return !hechas[x.id]; }).length;
  document.getElementById('poza-guardar').disabled = !falta;
  document.getElementById('poza-avance').textContent = (3 - falta) + ' de 3 lecturas';
  var foco = document.querySelector('#poza-turnos [data-pzt="' + sugerido + '"] [data-pzt-temp]') || document.querySelector('#poza-turnos [data-pzt-temp]');
  if(foco) setTimeout(function(){ foco.focus(); }, 60);
}
function abrirRegistroPoza(){
  if(!exigir('resultados:registrar')) return;
  if(!document.getElementById('poza-modal')){
    document.body.insertAdjacentHTML('beforeend', '<div id="poza-modal" class="sid-modal"><div class="modal-card pz-modal"><div class="modal-header"><h3>Lectura de la poza</h3><button class="modal-close" data-close="poza-modal">×</button></div>' +
      '<div class="modal-body"><div class="pzt-cab"><div class="pp-field"><label>Fecha</label><input type="date" id="poza-fecha"></div><span class="pzt-avance" id="poza-avance"></span></div>' +
      '<div class="pzt-lista" id="poza-turnos"></div>' +
      '<div class="pzt-dias" id="poza-dias"></div>' +
      '<div class="pp-field"><label>Observación</label><input type="text" id="poza-obs" placeholder="Opcional"></div>' +
      '<p class="nota-sm">Rango ' + Lab.configNum('poza_min') + '–' + Lab.configNum('poza_max') + ' °C · Llena uno, dos o los tres tiempos; los que ya están no se repiten.</p></div>' +
      '<div class="modal-actions"><button class="btn-add verde" id="poza-guardar">Registrar</button><button class="btn-add ghost" data-close="poza-modal">Cancelar</button></div></div></div>');
    document.getElementById('poza-guardar').addEventListener('click', guardarLecturaPoza);
    document.getElementById('poza-fecha').addEventListener('change', pintarTurnosPoza);
    document.getElementById('poza-dias').addEventListener('click', function(e){ var d = e.target.closest('[data-pz-dia]'); if(d){ document.getElementById('poza-fecha').value = d.dataset.pzDia; pintarTurnosPoza(); } });
    document.getElementById('poza-turnos').addEventListener('click', function(e){ var a = e.target.closest('[data-pz-anular]'); if(a){ cerrarModal('poza-modal'); anularLecturaPoza(a.dataset.pzAnular); } });
    document.getElementById('poza-turnos').addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); guardarLecturaPoza(); } });
  }
  document.body.appendChild(document.getElementById('poza-modal')); /* queda encima de la ventana de la poza */
  document.getElementById('poza-fecha').value = todayISO();
  document.getElementById('poza-fecha').max = todayISO();
  document.getElementById('poza-obs').value = '';
  pintarTurnosPoza();
  abrirModal('poza-modal');
}
function guardarLecturaPoza(){
  var fecha = document.getElementById('poza-fecha').value;
  if(!fecha){ toast('Indica la fecha'); return; }
  var nuevas = [], error = '';
  document.querySelectorAll('#poza-turnos [data-pzt]').forEach(function(f){
    var temp = f.querySelector('[data-pzt-temp]').value.trim().replace(',', '.'), hora = f.querySelector('[data-pzt-hora]').value;
    if(!temp) return;
    if(!isFinite(Number(temp)) || Number(temp) < 0 || Number(temp) > 60){ error = 'T° inválida en ' + turnoNombre(f.dataset.pzt); return; }
    if(!hora){ error = 'Falta la hora de ' + turnoNombre(f.dataset.pzt); return; }
    nuevas.push({id:Lab.idNuevo('pz'), fecha:fecha, hora:hora, turno:f.dataset.pzt, temp:Number(temp), observacion:document.getElementById('poza-obs').value.trim(), registrado_por:yoId(), creado_en:new Date().toISOString()});
  });
  if(error){ toast(error); return; }
  if(!nuevas.length){ toast('Escribe al menos una temperatura'); return; }
  var abiertas = [];
  nuevas.forEach(function(l){
    lecturasPoza.push(l);
    registrarHistorial('Registró', 'Poza de curado', isoToDMY(fecha) + ' ' + turnoNombre(l.turno) + ' ' + l.hora + ' · ' + l.temp + ' °C', {ref:l.id, despues:{temp:l.temp, turno:l.turno}});
    if(!enRango(l.temp)){ var t = abrirTncPoza(l); l.tnc = t.codigo; abiertas.push(t.codigo); }
  });
  savePoza();
  cerrarModal('poza-modal');
  toast(abiertas.length ? 'Fuera de rango: se abrió ' + abiertas.join(', ') : (nuevas.length === 1 ? 'Lectura de la ' + turnoNombre(nuevas[0].turno).toLowerCase() + ' registrada' : nuevas.length + ' lecturas registradas'));
  renderMiSemana();
  if(document.getElementById('poza-detalle') && document.getElementById('poza-detalle').classList.contains('show')) renderPozaDetalle();
}
var pozaCharts = {};
/* Todas las lecturas guardadas (varias por día si se registran) en el rango, de la más antigua a la más reciente */
function lecturasEnRango(dias){
  var hoy = todayISO(), desde = addDaysISO(hoy, -(dias - 1));
  return lecturasPoza.filter(function(l){ return !l.anulada && l.fecha >= desde && l.fecha <= hoy; })
    .sort(function(a,b){ return (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')); });
}
function difDias(a, b){ return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / DAY); }
function xLectura(base, l){ var h = String(l.hora || '12:00').split(':'); return difDias(base, l.fecha) + (Number(h[0]) + Number(h[1] || 0) / 60) / 24; }
/* Gráfica: cada lectura es un punto en su fecha y hora; un día sin lectura queda como hueco (no se interpola) */
function dibujarPoza(canvasId, dias, grande){
  if(typeof Chart === 'undefined') return;
  if(pozaCharts[canvasId]){ pozaCharts[canvasId].destroy(); delete pozaCharts[canvasId]; }
  var el = document.getElementById(canvasId);
  if(!el) return;
  var base = addDaysISO(todayISO(), -(dias - 1)), min = Lab.configNum('poza_min'), max = Lab.configNum('poza_max');
  var pts = [];
  lecturasEnRango(dias).forEach(function(l){
    var p = {x:xLectura(base, l), y:Number(l.temp), l:l};
    var prev = pts[pts.length - 1];
    if(prev && p.x - prev.x > 1.5) pts.push({x:(prev.x + p.x) / 2, y:null});
    pts.push(p);
  });
  var colores = pts.map(function(p){ return p.y === null || enRango(p.y) ? '#0a8fbf' : '#dc2626'; });
  var temps = pts.filter(function(p){ return p.y !== null; }).map(function(p){ return p.y; });
  pozaCharts[canvasId] = new Chart(el, {type:'line', data:{datasets:[
      {label:'Máx', data:[{x:0, y:max}, {x:dias, y:max}], borderWidth:0, pointRadius:0, fill:false},
      {label:'Rango', data:[{x:0, y:min}, {x:dias, y:min}], borderWidth:0, pointRadius:0, fill:'-1', backgroundColor:'rgba(76,175,62,.14)'},
      {label:'T° agua', data:pts, borderColor:'#0a8fbf', borderWidth:2, spanGaps:false, tension:.25, fill:false,
        pointRadius:grande ? 4 : 3, pointHoverRadius:6, pointBackgroundColor:colores, pointBorderColor:colores}]},
    options:{responsive:true, maintainAspectRatio:false, animation:{duration:grande ? 300 : 0}, parsing:false,
      plugins:{legend:{display:false}, tooltip:{filter:function(i){ return i.datasetIndex === 2 && i.raw && i.raw.l; },
        callbacks:{title:function(it){ var l = it[0].raw.l; return isoToDMY(l.fecha) + ' ' + (l.hora || ''); }, label:function(ctx){ var l = ctx.raw.l; return l.temp + ' °C · ' + (nombreDe(l.registrado_por) || '') + (l.observacion ? ' · ' + l.observacion : ''); }}}},
      scales:{x:{type:'linear', min:0, max:dias, display:grande, ticks:{stepSize:dias <= 7 ? 1 : (dias <= 31 ? 5 : 15), callback:function(v){ return Number.isInteger(v) ? isoToDMY(addDaysISO(base, v)).slice(0, 5) : ''; }}},
        y:{display:grande, suggestedMin:Math.min(min - 2, temps.length ? Math.min.apply(null, temps) - 1 : min - 2), suggestedMax:Math.max(max + 2, temps.length ? Math.max.apply(null, temps) + 1 : max + 2)}}}});
}
var pozaRango = 7;
function abrirPozaDetalle(){
  if(!document.getElementById('poza-detalle')){
    document.body.insertAdjacentHTML('beforeend', '<div id="poza-detalle" class="sid-modal"><div class="modal-card wide"><div class="modal-header"><h3>Poza de curado</h3><button class="modal-close" data-close="poza-detalle">×</button></div><div class="modal-body" id="poza-detalle-body"></div></div></div>');
    document.getElementById('poza-detalle').addEventListener('click', function(e){
      var r = e.target.closest('[data-poza-rango]');
      if(r){ pozaRango = Number(r.dataset.pozaRango); renderPozaDetalle(); return; }
      if(e.target.closest('[data-poza-acc="registrar"]')){ abrirRegistroPoza(); return; }
      if(e.target.closest('[data-poza-acc="excel"]')){ exportarPoza(); return; }
      if(e.target.closest('[data-poza-acc="tnc"]')){ cerrarModal('poza-detalle'); showPanel('no-conforme'); return; }
      var an = e.target.closest('[data-poza-anular]');
      if(an) anularLecturaPoza(an.dataset.pozaAnular);
    });
  }
  renderPozaDetalle();
  abrirModal('poza-detalle');
}
function renderPozaDetalle(){
  var lecturas = lecturasEnRango(pozaRango).slice().reverse();
  var fuera = lecturas.filter(function(l){ return !enRango(l.temp); });
  var dias = {}; fuera.forEach(function(l){ dias[l.fecha] = true; });
  var afectadas = {};
  Object.keys(dias).forEach(function(iso){ probetasCurando(iso).forEach(function(p){ (afectadas[p.codigo] = afectadas[p.codigo] || []).push(isoToDMY(iso).slice(0, 5)); }); });
  var codigos = Object.keys(afectadas).sort();
  var conLectura = {}; lecturas.forEach(function(l){ conLectura[l.fecha] = true; });
  var temps = lecturas.map(function(l){ return Number(l.temp); });
  var puede = can('resultados:registrar');
  document.getElementById('poza-detalle-body').innerHTML =
    '<div class="ev-toolbar"><div class="view-toggle">' + [[7, '7 días'], [30, '30 días'], [90, '3 meses']].map(function(r){ return '<button class="view-toggle-btn' + (pozaRango === r[0] ? ' active' : '') + '" data-poza-rango="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>' +
      '<span class="ch-actions"><button class="btn-add verde" data-poza-acc="registrar" data-perm="resultados:registrar">Registrar lectura</button><button class="btn-add ghost" data-poza-acc="excel" data-perm="datos:exportar">Excel</button></span></div>' +
    '<div class="poza-resumen"><span><b>' + lecturas.length + '</b> lecturas</span><span><b>' + Object.keys(conLectura).length + '</b> de ' + pozaRango + ' días con lectura</span>' +
      (temps.length ? '<span>Mín <b>' + Math.min.apply(null, temps) + ' °C</b></span><span>Máx <b>' + Math.max.apply(null, temps) + ' °C</b></span><span>Promedio <b>' + fmt(promedio(temps), 1) + ' °C</b></span>' : '') +
      '<span>Rango ' + Lab.configNum('poza_min') + '–' + Lab.configNum('poza_max') + ' °C</span><span class="' + (fuera.length ? 'cv-alto' : '') + '"><b>' + fuera.length + '</b> fuera de rango</span></div>' +
    '<div class="poza-grafica-grande"><canvas id="poza-chart-grande"></canvas></div>' +
    '<div class="poza-detalle-grid"><div><div class="section-num">Lecturas</div><div class="table-scroll poza-tabla"><table class="data-table"><thead><tr><th>Fecha</th><th>Turno</th><th>Hora</th><th>T° agua</th><th>Registró</th><th>Observación</th><th></th></tr></thead><tbody>' +
      (lecturas.length ? lecturas.map(function(l){ return '<tr><td>' + isoToDMY(l.fecha) + '</td><td>' + turnoNombre(turnoDeLectura(l)) + '</td><td>' + esc(l.hora || '') + '</td><td class="' + (enRango(l.temp) ? '' : 'cv-alto') + '"><b>' + l.temp + ' °C</b></td><td>' + esc(nombreDe(l.registrado_por) || '') + '</td><td>' + esc(l.observacion || '') + (l.tnc ? ' <span class="chip-falta atrasado">' + esc(l.tnc) + '</span>' : '') + '</td>' +
        '<td class="acciones-fila">' + (puede ? '<button class="btn-icon danger" data-poza-anular="' + esc(l.id) + '" title="Anular lectura">×</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="nota-sm">Sin lecturas.</td></tr>') + '</tbody></table></div></div>' +
    '<div><div class="section-num">Probetas afectadas <span class="badge-pill">' + codigos.length + '</span></div>' + (codigos.length ? '<div class="poza-afectadas">' + codigos.map(function(c){ return '<span class="chip-falta atrasado" title="Fuera de rango: ' + afectadas[c].join(', ') + '">' + esc(c) + '</span>'; }).join('') + '</div><button class="btn-link" data-poza-acc="tnc">Ver trabajos no conformes</button>' : '<p class="nota-sm">Sin días fuera de rango.</p>') + '</div></div>';
  dibujarPoza('poza-chart-grande', pozaRango, true);
}
function anularLecturaPoza(id){
  var l = lecturasPoza.filter(function(x){ return x.id === id; })[0];
  if(!l || !exigir('resultados:registrar')) return;
  pedirMotivo('Anular la lectura de la poza', '<p>' + isoToDMY(l.fecha) + ' ' + esc(l.hora || '') + ' · <b>' + l.temp + ' °C</b>. No se borra: queda guardada con el motivo.</p>', function(m){
    l.anulada = true; l.motivo_anulacion = m; l.anulada_por = yoId(); l.anulada_en = new Date().toISOString();
    savePoza();
    registrarHistorial('Anuló', 'Poza de curado', isoToDMY(l.fecha) + ' ' + (l.hora || '') + ' · ' + l.temp + ' °C', {ref:l.id, antes:{anulada:false}, despues:{anulada:true}, motivo:m});
    toast('Lectura anulada');
    if(document.getElementById('poza-detalle-body')) renderPozaDetalle();
    renderMiSemana();
  });
}
/* Excel: todas las lecturas del rango y los días sin lectura como hueco */
function exportarPoza(){
  if(!exigir('datos:exportar')) return;
  var filas = [['Fecha', 'Turno', 'Hora', 'T° agua (°C)', 'En rango', 'Registró', 'Observación', 'Trabajo no conforme']];
  var lect = lecturasEnRango(pozaRango), hoy = todayISO();
  for(var i = pozaRango - 1; i >= 0; i--){
    var iso = addDaysISO(hoy, -i);
    var delDia = lect.filter(function(l){ return l.fecha === iso; });
    if(!delDia.length) filas.push([isoToDMY(iso), '', '', '', 'Sin lectura', '', '', '']);
    delDia.forEach(function(l){ filas.push([isoToDMY(iso), turnoNombre(turnoDeLectura(l)), l.hora || '', l.temp, enRango(l.temp) ? 'Sí' : 'No', nombreDe(l.registrado_por) || '', l.observacion || '', l.tnc || '']); });
  }
  if(exportarExcel('Poza de curado.xlsx', [{nombre:'Poza', filas:filas}])) registrarHistorial('Exportó', 'Poza de curado', pozaRango + ' días');
}

/* ================= RENDER ================= */
function verTodoBtn(clave, total){ return total > MS_MAX ? '<button class="ms-vertodo" data-ms-vertodo="' + clave + '">Ver todo (' + total + ')</button>' : ''; }
function filaActividadMs(a){
  var hecha = actividadHecha(a), automatica = !!(a.diseno_codigo && a.paso);
  return '<li class="ms-fila' + (hecha ? ' hecha' : '') + '"><input type="checkbox" data-ms-hecha="' + esc(a.id) + '"' + (hecha ? ' checked' : '') + (automatica || !(a.responsable_id === yoId() || can('actividades:publicar')) ? ' disabled' : '') + '>' +
    '<span class="ms-cod">' + esc(a.titulo) + '</span><span class="ms-txt">' + esc(a.proyecto) + ' · ' + DIAS_SEMANA_CORTOS[(new Date(a.desde + 'T00:00:00').getDay() + 6) % 7] + (a.hasta !== a.desde ? '–' + DIAS_SEMANA_CORTOS[(new Date(a.hasta + 'T00:00:00').getDay() + 6) % 7] : '') + (esEquipo() ? ' · ' + esc(nombreDe(a.responsable_id)) : '') + '</span></li>';
}
/* Ver todo: pantalla nueva con la lista completa */
function abrirVerTodoMs(clave){
  var t, html;
  if(clave === 'pend'){ var p = pendientesInicio(); t = (esEquipo() ? 'Pendientes del equipo' : 'Mis pendientes') + ' · ' + p.length; html = '<div class="card"><ul class="ms-lista">' + p.map(filaPendienteMs).join('') + '</ul></div>'; }
  else if(clave === 'act'){ var a = actividadesInicio(msLunes); t = 'Actividades de la semana · ' + a.length; html = '<div class="card"><ul class="ms-lista">' + a.map(filaActividadMs).join('') + '</ul></div>'; }
  else if(clave === 'dis'){ var d = disenosSemana(msLunes); t = 'Diseños de la semana · ' + d.length; html = '<div class="card"><ul class="ms-chips">' + d.map(function(x){ return '<li><button class="ms-chip" data-ms-acc="flujo" data-codigo="' + esc(x.codigo) + '">' + semaforoDotHtml(semaforoChecklist(x)) + esc(diseñoTitulo(x)) + '</button></li>'; }).join('') + '</ul></div>'; }
  else { var pr = proyectosSemana(msLunes); t = 'Proyectos de esta semana · ' + pr.length; html = '<div class="card"><ul class="ms-chips">' + pr.map(function(x){ return '<li><button class="ms-chip" data-ms-proy="' + esc(x.nombre) + '"><b>' + esc(x.nombre) + '</b><span class="ms-pct">' + x.avance + '%</span></button></li>'; }).join('') + '</ul></div>'; }
  abrirPantalla(t, '<div id="ms-pantalla">' + html + '</div>', renderMiSemana);
}
function recortar(clave, lista){ return msExpandido[clave] ? lista : lista.slice(0, MS_MAX); }
function filaPendienteMs(p){
  if(p.tipo === 'rotura'){
    var c = p.c, atr = cargaAtrasada(c), sinHora = !c.horaElaboracion;
    var accion = !puedeActuar(c.aCargoDeId) ? '' : sinHora ? '<button class="btn-add ghost" data-ms-acc="flujo" data-codigo="' + esc(c.disenoCodigoDiseno) + '">Poner hora</button>'
      : '<button class="btn-add" data-ms-acc="rotura" data-id="' + esc(c.id) + '" data-perm="roturas:registrar">Registrar</button>';
    return '<li class="ms-fila' + (atr ? ' atrasada' : ' hoy') + '"><span class="ms-tag ' + (atr ? 'rojo' : 'hoy') + '">' + (atr ? 'Atrasado' : 'Hoy') + '</span>' +
      '<span class="ms-cod mono">' + esc(c.codigo) + '</span><span class="ms-txt">' + c.dia + 'd · ' + esc(textoVentana(c)) + (esEquipo() && c.aCargoDe ? ' · ' + esc(c.aCargoDe) : '') + '</span>' + accion + '</li>';
  }
  var d = p.d, falta = faltaDiseno(d)[0];
  return '<li class="ms-fila">' + semaforoDotHtml(semaforoChecklist(d)) + '<span class="ms-cod nombre-tecnico">' + esc(diseñoTitulo(d)) + '</span>' +
    '<span class="ms-txt">' + (falta ? '<span class="chip-falta' + (falta.atrasado ? ' atrasado' : '') + '">' + esc(falta.texto) + '</span>' : '') + (esEquipo() ? ' <span class="nota-sm">' + esc(nombreDe(d.asignadoA) || '') + '</span>' : '') + '</span>' +
    '<button class="btn-add ghost" data-ms-acc="flujo" data-codigo="' + esc(d.codigo) + '">Continuar</button></li>';
}
function renderMiSemana(){
  var cont = document.getElementById('mi-semana');
  if(!cont || !usuarioActual) return;
  if(msAlcance === null) msAlcance = (usuarioActual.rol === 'admin' || usuarioActual.rol === 'lider') ? 'equipo' : 'mio';
  var lunes = msLunes, hoy = todayISO();
  var pend = pendientesInicio();
  var nHoy = pend.filter(function(p){ return p.tipo === 'rotura' && p.hoy; }).length;
  var acts = actividadesInicio(lunes);
  var dis = disenosSemana(lunes);
  var proys = proyectosSemana(lunes);
  var lh = lecturaDelDia(hoy);
  var dias = []; for(var i = 0; i < 7; i++) dias.push(addDaysISO(lunes, i));
  var roturasSem = roturasSemana(lunes);
  cont.innerHTML =
    '<div class="ms-grid">' + heroInicioHtml(pend.length, nHoy, lunes) + kpisInicioHtml(pend, acts, lh) +
      '<section class="ms-bloque ms-pend"><div class="ms-cab"><h3>' + (esEquipo() ? 'Pendientes del equipo' : 'Mis pendientes') + ' <span class="ms-n">' + pend.length + '</span></h3>' + verTodoBtn('pend', pend.length) + '</div>' +
        (pend.length ? '<ul class="ms-lista' + (msExpandido.pend ? ' expandida' : '') + '">' + recortar('pend', pend).map(filaPendienteMs).join('') + '</ul>' : '<div class="empty-note">Sin pendientes.</div>') + '</section>' +
      '<section class="ms-bloque ms-poza" data-ms-acc="poza"><div class="ms-cab"><h3>Poza de curado</h3><button class="btn-add ghost" data-ms-acc="poza-registrar" data-perm="resultados:registrar">Registrar lectura</button></div>' +
        '<div class="ms-poza-hoy">' + (lh ? '<span class="semaforo-dot semaforo-' + (enRango(lh.temp) ? 'verde' : 'rojo') + '"></span><b>' + lh.temp + ' °C</b><span class="' + (enRango(lh.temp) ? 'chip-ok' : 'chip-falta atrasado') + '">' + (enRango(lh.temp) ? 'en rango' : 'fuera de rango') + '</span>'
          : '<span class="semaforo-dot semaforo-gris"></span><b>— °C</b><span class="chip-falta">Sin lectura hoy</span>') + '</div>' +
        '<div class="ms-poza-graf"><canvas id="poza-chart-mini"></canvas></div><div class="nota-sm">Últimos 7 días · ' + Lab.configNum('poza_min') + '–' + Lab.configNum('poza_max') + ' °C</div></section>' +
      '<section class="ms-bloque ms-cal"><div class="ms-dias">' + dias.map(function(iso, k){
        var na = acts.filter(function(a){ return a.desde <= iso && a.hasta >= iso; }).length;
        var nr = roturasSem.filter(function(c){ return c.fechaEnsayo === iso; });
        var np = nr.filter(function(c){ return c.estado === 'pendiente'; }).length;
        return '<button class="ms-dia' + (iso === hoy ? ' hoy' : '') + '" data-ms-dia="' + iso + '"><span class="ms-dia-n">' + DIAS_SEMANA_CORTOS[k] + ' ' + Number(iso.slice(8)) + '</span>' +
          (na ? '<span class="ms-dia-c act">' + na + ' act.</span>' : '') + (nr.length ? '<span class="ms-dia-c rot' + (np && iso < hoy ? ' atr' : '') + '">' + nr.length + ' rot.</span>' : '') + (!na && !nr.length ? '<span class="ms-dia-c vacio">—</span>' : '') + '</button>';
      }).join('') + '</div></section>' +
      '<section class="ms-bloque ms-tabs"><div class="ms-cab"><div class="view-toggle ms-tab-btns">' +
          '<button class="view-toggle-btn' + (msTab === 'act' ? ' active' : '') + '" data-ms-tab="act">Actividades <span class="ms-n">' + acts.length + '</span></button>' +
          '<button class="view-toggle-btn' + (msTab === 'dis' ? ' active' : '') + '" data-ms-tab="dis">Diseños de la semana <span class="ms-n">' + dis.length + '</span></button>' +
          '<button class="view-toggle-btn' + (msTab === 'proy' ? ' active' : '') + '" data-ms-tab="proy">Proyectos <span class="ms-n">' + proys.length + '</span></button></div>' +
          '<span>' + verTodoBtn(msTab, msTab === 'act' ? acts.length : msTab === 'dis' ? dis.length : proys.length) + (msTab === 'act' ? '<button class="ms-vertodo" data-ms-acc="tablero">Tablero</button>' : '') + '</span></div>' +
        '<div class="ms-act"' + (msTab === 'act' ? '' : ' hidden') + '>' + (acts.length ? '<ul class="ms-lista">' + acts.slice(0, MS_MAX).map(filaActividadMs).join('') + '</ul>' : '<div class="empty-note">Sin actividades.</div>') + '</div>' +
        '<div class="ms-dis"' + (msTab === 'dis' ? '' : ' hidden') + '>' + (dis.length ? '<ul class="ms-chips">' + dis.slice(0, MS_MAX).map(function(d){ return '<li><button class="ms-chip" data-ms-acc="flujo" data-codigo="' + esc(d.codigo) + '">' + semaforoDotHtml(semaforoChecklist(d)) + esc(diseñoTitulo(d)) + '</button></li>'; }).join('') + '</ul>' : '<div class="empty-note">Sin diseños.</div>') + '</div>' +
        '<div class="ms-proy"' + (msTab === 'proy' ? '' : ' hidden') + '>' + (proys.length ? '<ul class="ms-chips">' + proys.slice(0, MS_MAX).map(function(p){ return '<li><button class="ms-chip" data-ms-proy="' + esc(p.nombre) + '"><b>' + esc(p.nombre) + '</b><span class="ms-pct">' + p.avance + '%</span></button></li>'; }).join('') + '</ul>' : '<div class="empty-note">Sin proyectos.</div>') + '</div>' +
      '</section>' +
    '</div>';
  dibujarPoza('poza-chart-mini', 7, false);
}
function abrirDiaMs(iso){
  if(!document.getElementById('ms-dia-modal')) document.body.insertAdjacentHTML('beforeend', '<div id="ms-dia-modal" class="sid-modal"><div class="modal-card"><div class="modal-header"><h3 id="ms-dia-titulo"></h3><button class="modal-close" data-close="ms-dia-modal">×</button></div><div class="modal-body" id="ms-dia-body"></div></div></div>');
  var d = new Date(iso + 'T00:00:00');
  var acts = actividadesInicio(msLunes).filter(function(a){ return a.desde <= iso && a.hasta >= iso; });
  var rots = roturasSemana(msLunes).filter(function(c){ return c.fechaEnsayo === iso; });
  document.getElementById('ms-dia-titulo').textContent = DIA_NOMBRES[d.getDay()].charAt(0).toUpperCase() + DIA_NOMBRES[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + MES_NOMBRES[d.getMonth()].toLowerCase();
  document.getElementById('ms-dia-body').innerHTML = '<div class="section-num">Actividades</div>' + (acts.length ? '<ul class="ms-lista">' + acts.map(function(a){ return '<li class="ms-fila' + (actividadHecha(a) ? ' hecha' : '') + '"><span class="ms-cod">' + esc(a.titulo) + '</span><span class="ms-txt">' + esc(a.proyecto) + ' · ' + esc(nombreDe(a.responsable_id)) + '</span></li>'; }).join('') + '</ul>' : '<div class="empty-note">Sin actividades.</div>') +
    '<div class="section-num" style="margin-top:10px;">Roturas</div>' + (rots.length ? '<ul class="ms-lista">' + rots.map(function(c){
      return '<li class="ms-fila"><span class="ms-cod mono">' + esc(c.codigo) + '</span><span class="ms-txt">' + c.dia + 'd · ' + esc(textoVentana(c)) + ' · ' + esc(c.proyecto || '') + '</span>' +
        (c.estado === 'completado' ? '<span class="chip-ok">' + esc(c.promedio || '✓') + '</span>' : (puedeActuar(c.aCargoDeId) && cargaActiva(c) ? '<button class="btn-add" data-ms-acc="rotura" data-id="' + esc(c.id) + '" data-perm="roturas:registrar">Registrar</button>' : '')) + '</li>';
    }).join('') + '</ul>' : '<div class="empty-note">Sin roturas.</div>');
  abrirModal('ms-dia-modal');
}
function accionMs(e){
  var b = e.target.closest('[data-ms-acc]');
  if(!b) return false;
  var acc = b.dataset.msAcc;
  if(acc === 'rotura'){ cerrarModal('ms-dia-modal'); if(exigir('roturas:registrar')){ showPanel('roturas'); openRoturaCargaModal(b.dataset.id); } }
  else if(acc === 'flujo'){ var d = disenoPorCodigo(b.dataset.codigo); if(d) abrirFlujoDiseno(d); }
  else if(acc === 'poza-registrar'){ e.stopPropagation(); abrirRegistroPoza(); }
  else if(acc === 'poza'){ abrirPozaVivo(); }
  else if(acc === 'tablero'){ planVista = 'actividades'; semanaTablero = msLunes; showPanel('planificacion'); }
  return true;
}
document.addEventListener('click', function(e){
  if(!e.target.closest('#mi-semana') && !e.target.closest('#ms-dia-modal') && !e.target.closest('#ms-pantalla')) return;
  var tb = e.target.closest('[data-ms-tab]');
  if(tb){ msTab = tb.dataset.msTab; renderMiSemana(); return; }
  var al = e.target.closest('[data-ms-alcance]');
  if(al){ msAlcance = al.dataset.msAlcance; msExpandido = {}; renderMiSemana(); return; }
  var s = e.target.closest('[data-ms-sem]');
  if(s){ msLunes = s.dataset.msSem === 'hoy' ? lunesDe(todayISO()) : addDaysISO(msLunes, Number(s.dataset.msSem)); renderMiSemana(); return; }
  var v = e.target.closest('[data-ms-vertodo]');
  if(v){ abrirVerTodoMs(v.dataset.msVertodo); return; }
  var dia = e.target.closest('[data-ms-dia]');
  if(dia){ abrirDiaMs(dia.dataset.msDia); return; }
  var p = e.target.closest('[data-ms-proy]');
  if(p){ if(pantallaAbierta()) cerrarPantalla(); abrirExpediente(p.dataset.msProy, 'resumen'); return; }
  if(e.target.closest('input[type=checkbox]')) return;
  accionMs(e);
});
document.addEventListener('change', function(e){
  var id = e.target.dataset && e.target.dataset.msHecha;
  if(!id) return;
  var a = actividades.filter(function(x){ return x.id === id; })[0];
  if(a) marcarActividad(a, e.target.checked);
  renderMiSemana();
});

/* ================= PORTADA: saludo y fila de indicadores ================= */
var ICO_MS = {
  proy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
  dis:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 7h8M8 12h8M8 17h4"/></svg>',
  hoy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3 6-5 4 6 2-8 8 2-7-5-2 4-4-3-5z"/></svg>',
  atr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  act:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
  poza:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>'
};
function heroInicioHtml(nPend, nHoy, lunes){
  var h = new Date().getHours();
  var saludo = h < 12 ? 'Buenos días' : (h < 19 ? 'Buenas tardes' : 'Buenas noches');
  var nombre = nombreCorto(usuarioActual);
  var d = new Date();
  var fecha = DIA_NOMBRES[d.getDay()].charAt(0).toUpperCase() + DIA_NOMBRES[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + MES_NOMBRES[d.getMonth()].toLowerCase() + ' de ' + d.getFullYear();
  return '<div class="ms-hero ms-barra"><div><h2>' + saludo + ', ' + esc(nombre) + '</h2>' +
      '<div class="ms-fecha">' + fecha + ' · <span class="ms-alcance-t">' + (esEquipo() ? 'Semana del equipo' : 'Mi semana') + '</span> · <b>' + nPend + '</b> pendientes · <b>' + nHoy + '</b> hoy</div></div>' +
    '<span class="ms-vivo">En vivo</span>' +
    '<div class="ms-semana"><button class="cal-nav" data-ms-sem="-7">‹</button><span class="ms-rango">' + rangoSemanaTexto(lunes) + '</span><button class="cal-nav" data-ms-sem="7">›</button>' +
      (lunes !== lunesDe(todayISO()) ? '<button class="cal-nav" data-ms-sem="hoy">Hoy</button>' : '') +
      '<div class="view-toggle"><button class="view-toggle-btn' + (!esEquipo() ? ' active' : '') + '" data-ms-alcance="mio">Mío</button><button class="view-toggle-btn' + (esEquipo() ? ' active' : '') + '" data-ms-alcance="equipo">Todo el equipo</button></div></div></div>';
}
function kpisInicioHtml(pend, acts, lh){
  var abiertos = fichasProyecto.filter(function(f){ return !f.anulado && resumenProyecto(f).estado === 'Abierto'; }).length;
  var disAb = disenos.filter(function(d){ return (esEquipo() || d.asignadoA === yoId()) && estadoCalculado(d) === 'Abierto'; }).length;
  var hoyN = pend.filter(function(p){ return p.tipo === 'rotura' && p.hoy; }).length;
  var atrN = pend.filter(function(p){ return p.tipo === 'rotura' && !p.hoy; }).length;
  var hechas = acts.filter(actividadHecha).length;
  var k = function(dest, tono, ico, valor, etiqueta){ return '<button class="ms-kpi" data-ms-kpi="' + dest + '"><i class="' + tono + '">' + ICO_MS[ico] + '</i><div><b>' + valor + '</b><span>' + etiqueta + '</span></div></button>'; };
  return '<div class="ms-kpis">' +
    k('proyectos', 't-celeste', 'proy', abiertos, 'Proyectos activos') +
    k('disenos', 't-celeste', 'dis', disAb, 'Diseños abiertos') +
    k('roturas', atrN ? 't-rojo' : 't-celeste', 'atr', hoyN + ' · ' + atrN, 'Roturas hoy · atrasadas') +
    k('poza', lh ? (enRango(lh.temp) ? 't-verde' : 't-rojo') : 't-ambar', 'poza', lh ? lh.temp + ' °C' : '—', 'Poza de curado hoy') + '</div>';
}
document.addEventListener('click', function(e){
  var k = e.target.closest('[data-ms-kpi]');
  if(!k) return;
  var d = k.dataset.msKpi;
  if(d === 'proyectos') showPanel('proyectos');
  else if(d === 'disenos'){ showPanel('disenos'); showSubTab('tabla'); }
  else if(d === 'roturas'){ roturasSoloProyecto = false; showPanel('roturas'); showRoturasSub('pendientes'); }
  else if(d === 'tablero'){ planVista = 'actividades'; semanaTablero = msLunes; showPanel('planificacion'); }
  else if(d === 'poza') abrirPozaVivo();
});

PANEL_HOOKS.inicio = function(){ renderUsuarioShell(); renderMiSemana(); };
