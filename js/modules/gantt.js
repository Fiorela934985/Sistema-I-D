/* Sistema I+D — Plan de trabajo por días (Gantt).
   · La escala es el día: mes → semana → día. Cada semana se corta en el cambio de mes (el lunes 30/11 es W5 de
     noviembre y el 01/12 empieza W1 de diciembre), pero las barras se dibujan día a día, así que nunca se cortan.
   · Un ítem de un solo día ocupa exactamente su casilla (no se estira a toda la semana).
   · El plan del proyecto se arma solo con los datos del sistema (diseños, elaboraciones, estado fresco, Thermocrete,
     roturas, informes, actividades y planes manuales): no se edita.
   · Mismo lenguaje visual del generador de láminas: meses en azul, semanas W, "Etapa N.", F. inicio y F. fin,
     leyenda Ejecución (barra) · Preliminar (línea con puntos) · Hito (rombo con letra). */
'use strict';

var ganttZoom = load('sid_gantt_zoom', 'dia');
var GX_DW = {dia:26, semana:11, mes:4.6};
var GX_DIAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
var GX_MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SET', 'OCT', 'NOV', 'DIC'];
var GX_EST = {ok:'Hecho', pend:'Pendiente', atr:'Atrasado', prev:'Programado'};

function gxIso(v){ if(!v) return ''; v = String(v); if(/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10); if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)){ var p = v.split('/'); return p[2] + '-' + p[1].padStart(2, '0') + '-' + p[0].padStart(2, '0'); } return ''; }
function gxCorta(iso){ return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4) : ''; }
function gxDias(a, b){ return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / DAY); }
/* Semana del mes (W1…W6): se corta en el cambio de mes; un domingo 1 suelto se suma a W1 */
function semanaDelMesGx(iso){
  var ym = iso.slice(0, 7), dd = Number(iso.slice(8)), k = 1;
  var dow1 = new Date(ym + '-01T00:00:00').getDay();
  for(var i = 2; i <= dd; i++){
    if(new Date(ym + '-' + String(i).padStart(2, '0') + 'T00:00:00').getDay() === 1 && !(i === 2 && dow1 === 0)) k++;
  }
  return k;
}
function gxRangoFila(f){
  var a = null, b = null;
  (f.marcas || []).forEach(function(m){ if(!m.ini) return; var fin = m.fin || m.ini; if(!a || m.ini < a) a = m.ini; if(!b || fin > b) b = fin; });
  return {ini:a, fin:b};
}
function gxRangoGrupo(g){
  var a = null, b = null;
  g.filas.forEach(function(f){ var r = gxRangoFila(f); if(r.ini && (!a || r.ini < a)) a = r.ini; if(r.fin && (!b || r.fin > b)) b = r.fin; });
  return {ini:a, fin:b};
}

/* ================= DIBUJO ================= */
function ganttHtml(m, o){
  o = o || {};
  var zoom = o.zoom || ganttZoom, dw = GX_DW[zoom] || GX_DW.dia;
  var grupos = (m.grupos || []).filter(function(g){ return g.filas.length; });
  var todas = [];
  grupos.forEach(function(g){ var r = gxRangoGrupo(g); if(r.ini) todas.push(r.ini, r.fin); });
  if(m.desde) todas.push(m.desde);
  if(m.hasta) todas.push(m.hasta);
  if(!todas.length) return '<div class="gx-vacio">' + svgIco(ICO.plan) + '<b>Sin fechas todavía</b><span>Aparecen al programar diseños, roturas o actividades del proyecto.</span></div>';
  todas.sort();
  var hoy = todayISO();
  var ini = lunesDe(addDaysISO(todas[0], -2));
  var fin = addDaysISO(lunesDe(addDaysISO(todas[todas.length - 1], 6)), 6);
  /* Rango mínimo según la escala, para dar contexto: 6 semanas (día), 14 semanas (semana) o 8 meses completos (mes) */
  if(zoom === 'mes'){
    ini = ini.slice(0, 8) + '01';
    var fm = todas[todas.length - 1].slice(0, 7);
    for(var k = 0; k < 7 && gxDias(ini, finDeMes(fm)) < 240; k++) fm = addDaysISO(finDeMes(fm), 1).slice(0, 7);
    fin = finDeMes(fm);
  } else {
    var min = zoom === 'semana' ? 98 : 42;
    if(gxDias(ini, fin) + 1 < min) fin = addDaysISO(ini, min - 1);
  }
  if(gxDias(ini, fin) > 730) fin = addDaysISO(ini, 730);
  var n = gxDias(ini, fin) + 1, W = Math.round(n * dw);
  var dias = []; for(var i = 0; i < n; i++) dias.push(addDaysISO(ini, i));
  var x = function(iso){ return gxDias(ini, iso) * dw; };

  /* Cabecera: meses, semanas cortadas en el cambio de mes y días */
  var meses = [], semanas = [];
  dias.forEach(function(d, i){
    var ym = d.slice(0, 7), dow = new Date(d + 'T00:00:00').getDay();
    var mes = meses[meses.length - 1];
    if(!mes || mes.ym !== ym){ mes = {ym:ym, i0:i, n:0, k:0}; meses.push(mes); }
    mes.n++;
    var s = semanas[semanas.length - 1];
    var nueva = !s || d.slice(8) === '01' || (dow === 1 && !(d.slice(8) === '02' && s.desde === d.slice(0, 8) + '01'));
    if(nueva){ s = {i0:i, n:0, etq:'W' + semanaDelMesGx(d), desde:d}; semanas.push(s); }
    s.n++; s.hasta = d;
  });
  var conDias = dw >= 14;
  var cabMes = meses.map(function(mm){
    var w = mm.n * dw, p = mm.ym.split('-');
    var et = w > 70 ? GX_MES[Number(p[1]) - 1] + ' ' + p[0] : (w > 26 ? GX_MES[Number(p[1]) - 1] : '');
    return '<span class="gx-mes" style="left:' + (mm.i0 * dw) + 'px;width:' + w + 'px" data-tip="' + esc(MES_NOMBRES[Number(p[1]) - 1] + ' ' + p[0]) + '">' + et + '</span>';
  }).join('');
  var cabSem = semanas.map(function(s){
    var w = s.n * dw, actual = hoy >= s.desde && hoy <= s.hasta;
    return '<span class="gx-sem' + (actual ? ' hoy' : '') + '" style="left:' + (s.i0 * dw) + 'px;width:' + w + 'px" data-tip="' + s.etq + ' · ' + gxCorta(s.desde) + (s.n > 1 ? ' – ' + gxCorta(s.hasta) : '') + ' (' + s.n + ' día' + (s.n > 1 ? 's' : '') + ')">' + (w >= 22 ? s.etq : '') + '</span>';
  }).join('');
  var cabDia = conDias ? dias.map(function(d, i){
    var dow = new Date(d + 'T00:00:00').getDay();
    return '<span class="gx-dia' + (dow === 0 || dow === 6 ? ' fin' : '') + (d === hoy ? ' hoy' : '') + '" style="left:' + (i * dw) + 'px;width:' + dw + 'px">' + (dw >= 20 ? '<i>' + GX_DIAS[dow] + '</i>' : '') + Number(d.slice(8)) + '</span>';
  }).join('') : '';

  /* Fondo: fines de semana, cambios de mes y hoy */
  var fondo = '';
  dias.forEach(function(d, i){ var dow = new Date(d + 'T00:00:00').getDay(); if(dow === 6) fondo += '<i class="gx-finde" style="left:' + (i * dw) + 'px;width:' + (Math.min(2, n - i) * dw) + 'px"></i>'; if(dow === 0 && i === 0) fondo += '<i class="gx-finde" style="left:0;width:' + dw + 'px"></i>'; });
  if(conDias) dias.forEach(function(d, i){ if(i) fondo += '<i class="gx-lin-dia" style="left:' + (i * dw) + 'px"></i>'; });
  meses.forEach(function(mm, k){ if(k) fondo += '<i class="gx-lin-mes" style="left:' + (mm.i0 * dw) + 'px"></i>'; });
  if(hoy >= ini && hoy <= fin) fondo += '<i class="gx-hoy" style="left:' + (x(hoy) + dw / 2) + 'px" data-tip="Hoy · ' + isoToDMY(hoy) + '"></i>';

  /* Marcas */
  var marca = function(mk){
    if(!mk.ini) return '';
    var a = mk.ini < ini ? ini : mk.ini, b0 = mk.fin || mk.ini, b = b0 > fin ? fin : b0;
    if(b < ini || a > fin) return '';
    var dur = gxDias(mk.ini, b0) + 1;
    var tipo = mk.tipo || 'barra';
    if(tipo === 'barra' && dur === 1) tipo = 'punto';
    var tip = esc((mk.tip ? mk.tip + ' · ' : '') + (dur > 1 ? gxCorta(mk.ini) + ' – ' + gxCorta(b0) + ' (' + dur + ' días)' : DIA_NOMBRES[new Date(mk.ini + 'T00:00:00').getDay()] + ' ' + gxCorta(mk.ini)) + (mk.est ? ' · ' + GX_EST[mk.est] : ''));
    var cls = 'gx-m gx-' + tipo + ' e-' + (mk.est || 'prev');
    var at = ' data-tip="' + tip + '"' + (mk.ir ? ' data-gx-ir="' + esc(mk.ir) + '"' : '');
    var txt = mk.txt && dw >= 11 ? '<em class="gx-txt" style="left:' + (x(b) + dw + 4) + 'px">' + esc(mk.txt) + '</em>' : '';
    if(tipo === 'rombo'){
      var c = x(a) + dw / 2;
      return '<span class="' + cls + '" style="left:' + c + 'px"' + at + '><b>' + esc(mk.letra || '') + '</b></span>' + txt;
    }
    if(tipo === 'linea'){
      var x1 = x(a) + dw / 2, x2 = x(b) + dw / 2;
      return '<span class="' + cls + '" style="left:' + x1 + 'px;width:' + Math.max(0, x2 - x1) + 'px"' + at + '></span>' + txt;
    }
    if(tipo === 'punto'){
      var wp = Math.max(8, dw - 6);
      return '<span class="' + cls + '" style="left:' + (x(a) + (dw - wp) / 2) + 'px;width:' + wp + 'px"' + at + (mk.letra && wp >= 14 ? '><b>' + esc(mk.letra) + '</b></span>' : '></span>') + txt;
    }
    return '<span class="' + cls + '" style="left:' + (x(a) + 1) + 'px;width:' + Math.max(3, (gxDias(a, b) + 1) * dw - 2) + 'px"' + at + '>' + (mk.letra && (gxDias(a, b) + 1) * dw > 40 ? '<b>' + esc(mk.letra) + '</b>' : '') + '</span>' + txt;
  };

  var filas = '';
  grupos.forEach(function(g, gi){
    var rg = gxRangoGrupo(g);
    filas += '<div class="gx-fila gx-grupo"><div class="gx-izq"><span class="gx-nom"><b>Etapa ' + (gi + 1) + '.</b> ' + esc(g.nombre) + (g.sub ? '<small>' + esc(g.sub) + '</small>' : '') + '</span><span class="gx-f">' + gxCorta(rg.ini) + '</span><span class="gx-f">' + gxCorta(rg.fin) + '</span></div>' +
      '<div class="gx-tl">' + (rg.ini ? '<span class="gx-resumen" style="left:' + x(rg.ini < ini ? ini : rg.ini) + 'px;width:' + Math.max(dw, (gxDias(rg.ini < ini ? ini : rg.ini, rg.fin > fin ? fin : rg.fin) + 1) * dw) + 'px"></span>' : '') + '</div></div>';
    g.filas.forEach(function(f){
      var rf = gxRangoFila(f);
      filas += '<div class="gx-fila' + (f.est ? ' f-' + f.est : '') + '"><div class="gx-izq"><span class="gx-nom">' + (f.codigo ? '<span class="mono">' + esc(f.codigo) + '</span> ' : '') + esc(f.nombre || '') + (f.sub ? '<small>' + esc(f.sub) + '</small>' : '') + '</span>' +
        '<span class="gx-f">' + gxCorta(rf.ini) + '</span><span class="gx-f">' + gxCorta(rf.fin) + '</span></div><div class="gx-tl">' + (f.marcas || []).map(marca).join('') + '</div></div>';
    });
  });

  return '<div class="gx-wrap" data-hoy="' + (hoy >= ini && hoy <= fin ? x(hoy) : -1) + '"><div class="gx gx-z-' + zoom + '" style="--gx-w:' + W + 'px;--dw:' + dw + 'px"' + (o.id ? ' id="' + o.id + '"' : '') + '>' +
    '<div class="gx-cab"><div class="gx-izq gx-izq-cab"><span class="gx-nom">' + esc(m.titulo || 'Plan de trabajo') + (m.sub ? '<small>' + esc(m.sub) + '</small>' : '') + '</span><span class="gx-f">F. INICIO</span><span class="gx-f">F. FIN</span></div>' +
      '<div class="gx-tl gx-tl-cab' + (conDias ? '' : ' sin-dias') + '"><div class="gx-r-mes">' + cabMes + '</div><div class="gx-r-sem">' + cabSem + '</div>' + (conDias ? '<div class="gx-r-dia">' + cabDia + '</div>' : '') + '</div></div>' +
    '<div class="gx-cuerpo"><div class="gx-fondo">' + fondo + '</div>' + filas + '</div></div></div>';
}
function ganttLeyendaHtml(){
  return '<div class="gx-leyenda"><span><i class="gx-m gx-barra e-pend"></i>Ejecución</span><span><i class="gx-m gx-punto e-pend"></i>Un día</span><span><i class="gx-m gx-linea e-prev"></i>Preliminar</span><span><i class="gx-m gx-rombo e-pend"><b>R</b></i>Hito</span>' +
    '<span class="gx-ley-est"><i class="e-ok"></i>Hecho</span><span class="gx-ley-est"><i class="e-pend"></i>Pendiente</span><span class="gx-ley-est"><i class="e-atr"></i>Atrasado</span><span class="gx-ley-est"><i class="e-prev"></i>Programado</span></div>';
}
/* Al mostrarse, el Gantt se ubica en la semana actual */
function ganttMontar(raiz){
  (raiz || document).querySelectorAll('.gx-wrap:not([data-montado])').forEach(function(w){
    w.dataset.montado = '1';
    var h = Number(w.dataset.hoy);
    if(h > 0){ var izq = (w.querySelector('.gx-izq') || {}).offsetWidth || 0; w.scrollLeft = Math.max(0, h - Math.max(120, (w.clientWidth - izq) * 0.25)); }
  });
}

/* ================= PLAN AUTOMÁTICO DEL PROYECTO ================= */
function estadoCarga(cs){
  if(cs.every(function(c){ return c.estado !== 'pendiente'; })) return 'ok';
  if(cs.some(cargaAtrasada)) return 'atr';
  return 'pend';
}
function modeloProyecto(nombre){
  var ficha = fichaDeProyecto(nombre);
  if(!ficha) return {grupos:[]};
  var et = (ficha.ensayos || []).length ? etapasDelChecklist(ficha) : null;
  var quiere = function(){ if(!et) return true; for(var i = 0; i < arguments.length; i++) if(et[arguments[i]]) return true; return false; };
  var hoy = todayISO();
  var ds = disenos.filter(function(d){ return proyectoNombre(d.proyectoId) === nombre && !d.anulado; });
  var fechaBase = function(d){ return gxIso(d.fechaElaboracionISO) || gxIso(d.fecha) || ''; };
  ds.sort(function(a, b){ return (fechaBase(a) || '9').localeCompare(fechaBase(b) || '9') || String(a.codigo).localeCompare(String(b.codigo)); });
  var grupos = [];

  if(ficha.fecha_inicio || ficha.fecha_fin){
    var fi = gxIso(ficha.fecha_inicio), ff = gxIso(ficha.fecha_fin);
    var mk = [];
    if(fi && ff) mk.push({ini:fi, fin:ff, tipo:'linea', est:'prev', tip:'Duración estimada'});
    if(fi) mk.push({ini:fi, tipo:'rombo', letra:'I', est:fi <= hoy ? 'ok' : 'prev', tip:'Inicio estimado'});
    if(ff) mk.push({ini:ff, tipo:'rombo', letra:'F', est:ff < hoy ? 'atr' : 'prev', tip:'Fin estimado'});
    grupos.push({nombre:'Proyecto', sub:ficha.codigo || '', filas:[{nombre:ficha.nombre, sub:nombreDe(ficha.responsable_id) || '', marcas:mk}]});
  }

  if(quiere('diseno', 'elaboracion', 'fresco')){
    var filasE = ds.map(function(d){
      var porFecha = {};
      (d.replicaObjs || []).forEach(function(r, i){ var f = gxIso(r.elaboracion && r.elaboracion.fecha); if(f) (porFecha[f] = porFecha[f] || []).push('R' + (i + 1)); });
      var fechas = Object.keys(porFecha).sort();
      var fresco = frescoCompleto(d);
      var marcas = fechas.map(function(f){
        return {ini:f, tipo:'punto', est:fresco ? 'ok' : (f >= hoy ? 'pend' : 'atr'), tip:'Elaboración ' + porFecha[f].join(', ') + ' · estado fresco ' + (fresco ? 'completo' : 'pendiente'), ir:'diseno:' + d.codigo};
      });
      if(!marcas.length && fechaBase(d)) marcas.push({ini:fechaBase(d), tipo:'punto', est:fechaBase(d) < hoy ? 'atr' : 'prev', tip:'Elaboración programada', ir:'diseno:' + d.codigo});
      return {codigo:d.codigo, nombre:diseñoTitulo(d), sub:nombreDe(d.asignadoA) || d.aCargoDe || '', marcas:marcas};
    }).filter(function(f){ return f.marcas.length; });
    if(filasE.length) grupos.push({nombre:'Elaboración y estado fresco', sub:'Un punto por día de elaboración', filas:filasE});
  }

  if(quiere('fresco') && typeof ensayosThermo !== 'undefined'){
    var tcs = ensayosThermo.filter(function(e){ return !e.anulada && e.proyecto === nombre; });
    var filasT = {};
    tcs.forEach(function(e){
      var f = gxIso(e.contacto);
      if(!f) return;
      var fila = filasT[e.diseno] = filasT[e.diseno] || {codigo:e.diseno, nombre:e.titulo || '', marcas:[]};
      fila.marcas.push({ini:f, tipo:'punto', letra:'T', est:'ok', tip:e.id + ' · R' + (e.rep + 1) + (e.fragua && e.fragua.ini != null ? ' · FI ' + hhmm(e.fragua.ini) + ' · FF ' + hhmm(e.fragua.fin) : ''), ir:'thermo:' + e.id});
    });
    var lt = Object.keys(filasT).map(function(k){ return filasT[k]; });
    if(lt.length) grupos.push({nombre:'Thermocrete', sub:'Curva térmica y fragua', filas:lt});
  }

  if(quiere('endurecido')){
    var filasR = ds.map(function(d){
      var cs = roturaCargas.filter(function(c){ return c.disenoCodigoDiseno === d.codigo && !c.anulada && c.fechaEnsayo; });
      var grupo = {};
      cs.forEach(function(c){ var k = c.fechaEnsayo + '|' + c.dia; (grupo[k] = grupo[k] || []).push(c); });
      var marcas = Object.keys(grupo).sort().map(function(k){
        var g = grupo[k], p = k.split('|');
        var hechas = g.filter(function(c){ return c.estado !== 'pendiente'; }).length;
        return {ini:p[0], tipo:'rombo', letra:p[1], est:estadoCarga(g), tip:'Rotura ' + p[1] + ' d · ' + hechas + ' de ' + g.length + ' registrada' + (g.length > 1 ? 's' : ''), ir:'rotura:' + g[0].codigo + ':' + p[1]};
      });
      return {codigo:d.codigo, nombre:diseñoTitulo(d), marcas:marcas};
    }).filter(function(f){ return f.marcas.length; });
    if(filasR.length) grupos.push({nombre:'Estado endurecido', sub:'Roturas por edad (días)', filas:filasR});
  }

  var filasI = [];
  if(typeof rrDeProyecto === 'function') rrDeProyecto(nombre, ds).forEach(function(e){
    var f = gxIso(e.fecha); if(f) filasI.push({codigo:e.codigo, nombre:e.nombre || 'Cargas y promediados', marcas:[{ini:f, tipo:'rombo', letra:'R', est:'ok', tip:'Reporte de resultados'}]});
  });
  if(typeof informesFinales !== 'undefined') informesFinales.filter(function(x){ return x.proyecto === nombre && !x.anulado; }).forEach(function(x){
    var f = gxIso(x.fecha); if(f) filasI.push({codigo:x.codigo, nombre:'Informe final', sub:x.estado || '', marcas:[{ini:f, tipo:'rombo', letra:'F', est:x.estado === 'emitido' ? 'ok' : 'pend', tip:'Informe final · ' + (x.estado || '')}]});
  });
  if(filasI.length) grupos.push({nombre:'Informes', sub:'Reporte de resultados (17025 · 7.8)', filas:filasI});

  var acts = actividades.filter(function(a){ return !a.anulada && a.proyecto === nombre && a.desde; }).sort(function(a, b){ return a.desde.localeCompare(b.desde); });
  if(acts.length) grupos.push({nombre:'Actividades asignadas', filas:acts.map(function(a){
    var hecha = actividadHecha(a);
    return {nombre:a.titulo, sub:nombreDe(a.responsable_id), marcas:[{ini:a.desde, fin:a.hasta || a.desde, tipo:'barra', est:hecha ? 'ok' : ((a.hasta || a.desde) < hoy ? 'atr' : 'pend'), tip:a.titulo + ' · ' + nombreDe(a.responsable_id)}]};
  })});

  planesTrabajo.filter(function(p){ return !p.anulado && p.proyecto === nombre && p.origen !== 'archivo'; }).forEach(function(p){
    (p.etapas || []).forEach(function(e){
      var fl = e.items.filter(function(it){ return it.inicio; }).map(function(it){ return filaDeItem(it); });
      if(fl.length) grupos.push({nombre:e.nombre, sub:p.codigo + ' · plan manual', filas:fl});
    });
  });
  return {titulo:'Plan de trabajo', sub:ficha.nombre, grupos:grupos};
}
function filaDeItem(it){
  var fin = it.fin || it.inicio;
  var mk = [];
  if(it.marca === 'preliminar') mk.push({ini:it.inicio, fin:fin, tipo:'linea', est:'prev', tip:it.nombre});
  else if(it.marca === 'reporte') mk.push({ini:fin, tipo:'rombo', letra:'R', est:'prev', tip:'Reporte · ' + it.nombre});
  else mk.push({ini:it.inicio, fin:fin, tipo:'barra', est:'prev', tip:it.nombre});
  hitosDeItem(it).forEach(function(h){ mk.push({ini:h.fecha, tipo:'rombo', letra:h.etiqueta.replace('R', ''), est:'prev', tip:h.etiqueta + ' · ' + it.nombre}); });
  return {nombre:it.nombre || '(sin nombre)', sub:nombreDe(it.responsable_id) || '', marcas:mk};
}

/* ================= PANTALLA: PLAN DE TRABAJO ================= */
var planModo = 'auto', planProyAuto = '';
function proyectoPlanAuto(){
  if(proyectoFlujo) return proyectoFlujo;
  if(planProyAuto && PROYECTO_CATALOGO.indexOf(planProyAuto) > -1) return planProyAuto;
  return PROYECTO_CATALOGO[0] || '';
}
function zoomGanttHtml(){
  return '<div class="gx-zoom" role="group">' + [['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']].map(function(z){
    return '<button class="' + (ganttZoom === z[0] ? 'activo' : '') + '" data-gx-zoom="' + z[0] + '">' + z[1] + '</button>'; }).join('') + '</div>' +
    '<button class="gx-btn" data-gx-hoy data-tip="Ir a hoy">' + svgIco(ICO.calendario) + 'Hoy</button>';
}
function renderPlanAuto(){
  var cont = document.getElementById('plan-vista-plan');
  var nombre = proyectoPlanAuto();
  var m = nombre ? modeloProyecto(nombre) : {grupos:[]};
  cont.innerHTML = '<div class="gx-herr">' +
      '<select id="gx-proyecto" class="gx-sel">' + PROYECTO_CATALOGO.map(function(p){ return '<option' + (p === nombre ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
      zoomGanttHtml() + '<span class="gx-esp"></span>' +
      '<button class="gx-btn" data-plan-modo="manual" data-perm="planes:gestionar" data-tip="Armar un plan a mano (herramienta extra)">' + svgIco(ICO.plan) + 'Generador manual</button>' +
      '<button class="gx-btn" data-gx-exp="pdf">PDF</button><button class="gx-btn" data-gx-exp="pptx">PPTX</button>' +
    '</div>' +
    '<div class="card gx-card">' + ganttHtml(m, {id:'gx-auto'}) + ganttLeyendaHtml() + '</div>';
  ganttMontar(cont);
}
var _renderPlanesManual = renderPlanes;
renderPlanes = function(){
  if(planModo !== 'manual'){ renderPlanAuto(); return; }
  _renderPlanesManual();
  var cab = document.querySelector('#plan-vista-plan .plan-cab');
  if(cab){ var b = cab.querySelector('[data-plan-vista="hub"]'); if(b){ b.removeAttribute('data-plan-vista'); b.dataset.planModo = 'auto'; b.textContent = '← Plan del proyecto'; } }
};
/* El Gantt del generador manual también se dibuja por días */
renderGantt = function(){
  var wrap = document.getElementById('gantt-wrap');
  if(!wrap || !planEd) return;
  var grupos = planEd.etapas.map(function(e){ return {nombre:e.nombre, filas:e.items.filter(function(it){ return it.inicio; }).map(filaDeItem)}; });
  var desde = planEd.mes_inicio ? planEd.mes_inicio + '-01' : '', hasta = planEd.mes_fin ? finDeMes(planEd.mes_fin) : '';
  wrap.innerHTML = '<div class="gx-mini-barra">' + zoomGanttHtml() + '</div>' + ganttHtml({titulo:planEd.nombre, sub:planEd.proyecto, grupos:grupos, desde:desde, hasta:hasta}, {id:'gantt-tabla'});
  var ley = wrap.parentNode.querySelector('.gantt-leyenda');
  if(ley) ley.outerHTML = ganttLeyendaHtml();
  ganttMontar(wrap);
};
/* Exportar: la imagen sale del Gantt completo (todas las fechas, no solo lo visible) */
function exportarGanttEl(formato, el, titulo, nombre, ref){
  if(!el){ toast('No hay fechas para exportar'); return; }
  if(typeof html2canvas === 'undefined'){ toast('No se pudo cargar la librería de imágenes'); return; }
  toast('Generando ' + formato.toUpperCase() + '…');
  var w = el.closest('.gx-wrap');
  if(w){ w.scrollLeft = 0; w.scrollTop = 0; w.classList.add('gx-exportando'); }
  html2canvas(el, {backgroundColor:'#ffffff', scale:2, width:el.scrollWidth, height:el.scrollHeight, windowWidth:el.scrollWidth + 80}).then(function(canvas){
    if(w) w.classList.remove('gx-exportando');
    var img = canvas.toDataURL('image/png');
    if(formato === 'pdf'){
      var pdf = new window.jspdf.jsPDF({orientation:'landscape', unit:'mm', format:'a4'});
      var ancho = 277, alto = ancho * canvas.height / canvas.width;
      if(alto > 180){ alto = 180; ancho = alto * canvas.width / canvas.height; }
      pdf.setFontSize(13); pdf.text(titulo, 10, 12);
      pdf.addImage(img, 'PNG', 10, 18, ancho, alto);
      pdf.save(nombre + '.pdf');
    } else {
      cargarScript('https://cdnjs.cloudflare.com/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js', function(){ return typeof PptxGenJS !== 'undefined'; }).then(function(){
        var pptx = new PptxGenJS();
        pptx.layout = 'LAYOUT_WIDE';
        var s = pptx.addSlide();
        s.addShape(pptx.ShapeType.line, {x:0.45, y:0.3, w:0, h:0.55, line:{color:'FF0000', width:4}});
        s.addText(titulo, {x:0.6, y:0.25, w:12.3, h:0.65, fontSize:20, color:'000000'});
        var w2 = 12.5, h2 = w2 * canvas.height / canvas.width;
        if(h2 > 6.2){ h2 = 6.2; w2 = h2 * canvas.width / canvas.height; }
        s.addImage({data:img, x:0.4, y:1.05, w:w2, h:h2});
        return pptx.writeFile({fileName:nombre + '.pptx'});
      }).catch(function(){ toast('No se pudo cargar la librería de PowerPoint'); });
    }
    registrarHistorial('Exportó', 'Planificación', nombre + ' · ' + formato.toUpperCase(), ref || {});
  }).catch(function(){ if(w) w.classList.remove('gx-exportando'); toast('No se pudo generar la imagen'); });
}
exportarGantt = function(formato){
  if(!planEd) return;
  exportarGanttEl(formato, document.getElementById('gantt-tabla'), 'Plan de trabajo · ' + planEd.proyecto + ' · ' + planEd.codigo, 'Plan de trabajo ' + planEd.codigo + ' - ' + planEd.proyecto, {codigo:planEd.codigo, proyecto:planEd.proyecto, ref:planEd.id});
};

/* En el espacio del proyecto, la pestaña Plan de trabajo muestra el Gantt automático */
var _expPlanHtml = expPlanHtml;
expPlanHtml = function(ficha){
  setTimeout(function(){ ganttMontar(document.getElementById('proy-expediente')); }, 0);
  return '<div class="gx-herr">' + zoomGanttHtml() + '<span class="gx-esp"></span><button class="gx-btn" data-gx-exp="pdf" data-gx-proy="' + esc(ficha.nombre) + '">PDF</button></div>' +
    '<div class="card gx-card" style="margin-bottom:12px;">' + ganttHtml(modeloProyecto(ficha.nombre), {id:'gx-exp'}) + ganttLeyendaHtml() + '</div>' + _expPlanHtml(ficha);
};

/* ================= EVENTOS ================= */
function refrescarGanttsVisibles(){
  if(panelActual === 'planificacion' && planVista === 'plan'){ if(planModo === 'manual' && planEd) renderGantt(); else renderPlanAuto(); }
  else if(panelActual === 'proyectos' && typeof renderExpediente === 'function' && expedienteProyecto) renderExpediente();
}
document.addEventListener('click', function(e){
  var z = e.target.closest('[data-gx-zoom]');
  if(z){ ganttZoom = z.dataset.gxZoom; save('sid_gantt_zoom', ganttZoom); refrescarGanttsVisibles(); return; }
  var h = e.target.closest('[data-gx-hoy]');
  if(h){
    var cont = h.closest('.gx-herr, .gx-mini-barra');
    var w = cont && cont.parentNode.querySelector('.gx-wrap');
    if(w){ w.removeAttribute('data-montado'); ganttMontar(w.parentNode); }
    return;
  }
  var pm = e.target.closest('[data-plan-modo]');
  if(pm){ planModo = pm.dataset.planModo; if(planModo === 'manual' && !planEd && !planSelId){ var l = planesVisibles(); if(l.length) planSelId = l[0].id; } renderPlanes(); return; }
  if(e.target.closest('[data-nuevo-plan], [data-abrir-plan], #tb-crear-menu [data-crear="plan"]')) planModo = 'manual';
  var ex = e.target.closest('[data-gx-exp]');
  if(ex){
    var nombre = ex.dataset.gxProy || proyectoPlanAuto();
    var el = document.getElementById(ex.dataset.gxProy ? 'gx-exp' : 'gx-auto');
    exportarGanttEl(ex.dataset.gxExp, el, 'Plan de trabajo · ' + nombre, 'Plan de trabajo - ' + nombre, {proyecto:nombre});
    return;
  }
  var ir = e.target.closest('[data-gx-ir]');
  if(ir){
    var p = ir.dataset.gxIr.split(':');
    if(p[0] === 'diseno'){ var d = disenoPorCodigo(p[1]); if(d) abrirFlujoDiseno(d); }
    else if(p[0] === 'thermo'){ tcSel = p[1]; var et = tcPorId(p[1]); if(!et || !irAProyecto(et.proyecto, 'thermo')) showPanel('thermocrete'); }
    else if(p[0] === 'rotura'){ showPanel('roturas'); if(typeof showRoturasSub === 'function') showRoturasSub('pendientes'); }
  }
}, true);
document.addEventListener('change', function(e){
  if(e.target.id === 'gx-proyecto'){ planProyAuto = e.target.value; renderPlanAuto(); }
});
