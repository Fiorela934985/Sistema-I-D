/* Sistema I+D — Inicio dividido en Mi espacio / Mi equipo (se eligen en la cinta, igual que la semana).
   Mi espacio: lo mío de hoy (roturas de hoy, atrasadas, diseños por continuar), poza de curado, la semana día a día
   con lo que toca cada día, y actividades / diseños / proyectos.
   Mi equipo: lo mismo para todo el laboratorio y, además, la carga de cada persona. */
'use strict';

function cargaDeUsuario(c, uid){
  if(c.aCargoDeId) return c.aCargoDeId === uid;
  var d = c.disenoCodigoDiseno ? disenoPorCodigo(c.disenoCodigoDiseno) : null;
  return !!d && d.asignadoA === uid;
}
function meSeccion(titulo, n, tono, filas, clave){
  if(!filas.length) return '';
  var max = msExpandido[clave] ? filas.length : 4;
  return '<div class="me-sec"><div class="me-sec-cab"><span class="me-pill ' + tono + '">' + esc(titulo) + '<b>' + n + '</b></span>' +
    (filas.length > max ? '<button class="me-mas" data-me-mas="' + clave + '">Ver ' + (filas.length - max) + ' más</button>' : (msExpandido[clave] && filas.length > 4 ? '<button class="me-mas" data-me-mas="' + clave + '">Ver menos</button>' : '')) + '</div>' +
    '<ul class="me-lista">' + filas.slice(0, max).join('') + '</ul></div>';
}
function meFilaRotura(c){
  var atr = cargaAtrasada(c), sinHora = !c.horaElaboracion;
  var acc = !puedeActuar(c.aCargoDeId) ? '' : sinHora ? '<button class="me-btn" data-ms-acc="flujo" data-codigo="' + esc(c.disenoCodigoDiseno) + '">Poner hora</button>'
    : '<button class="me-btn" data-ms-acc="rotura" data-id="' + esc(c.id) + '" data-perm="roturas:registrar">Registrar</button>';
  return '<li class="me-fila' + (atr ? ' atr' : '') + '"><span class="me-edad ed-t ' + edadCalendario(c).cls + '">' + c.dia + '<small>d</small></span>' +
    '<div class="me-txt"><b class="mono">' + esc(c.codigo) + '</b><span>' + esc(textoVentana(c)) + (c.proyecto ? ' · ' + esc(c.proyecto) : '') + (esEquipo() && c.aCargoDe ? ' · ' + esc(c.aCargoDe) : '') + '</span></div>' + acc + '</li>';
}
function meFilaDiseno(d){
  var falta = faltaDiseno(d)[0];
  return '<li class="me-fila"><span class="me-sem">' + semaforoDotHtml(semaforoChecklist(d)) + '</span>' +
    '<div class="me-txt"><b>' + esc(d.codigo) + ' <span class="nombre-tecnico">' + esc(diseñoTitulo(d)) + '</span></b><span>' + (falta ? esc(falta.texto) : 'Completo') + (esEquipo() && d.asignadoA ? ' · ' + esc(nombreDe(d.asignadoA)) : '') + '</span></div>' +
    (d.asignadoA === yoId() ? '<button class="me-btn" data-ver-hoja="' + esc(d.codigo) + '">Ver diseño</button>' : '') +
    '<button class="me-btn" data-ms-acc="flujo" data-codigo="' + esc(d.codigo) + '">Continuar</button></li>';
}
function meSemanaHtml(lunes, acts, rots){
  var hoy = todayISO();
  var dias = []; for(var i = 0; i < 7; i++) dias.push(addDaysISO(lunes, i));
  return '<section class="me-card me-semana"><div class="me-card-cab"><h3>Semana</h3><span class="me-sub">' + esc(rangoSemanaTexto(lunes)) + '</span></div><div class="me-dias">' + dias.map(function(iso, k){
    var da = acts.filter(function(a){ return a.desde <= iso && a.hasta >= iso; });
    var dr = rots.filter(function(c){ return c.fechaEnsayo === iso; });
    dr.sort(function(a, b){ return a.dia - b.dia; });
    var items = dr.map(function(c){ return '<span class="me-ev rot ' + edadCalendario(c).cls + (c.estado !== 'pendiente' ? ' ok' : (iso < hoy ? ' atr' : '')) + '" data-tip="' + esc(c.codigo + ' · ' + c.dia + ' d · ' + (c.proyecto || '')) + '"><b>' + c.dia + 'd</b>' + esc(c.codigo) + '</span>'; })
      .concat(da.map(function(a){ return '<span class="me-ev act' + (actividadHecha(a) ? ' ok' : '') + '" data-tip="' + esc(a.titulo + ' · ' + nombreDe(a.responsable_id)) + '">' + esc(a.titulo) + '</span>'; }));
    var fin = k >= 5;
    return '<button class="me-dia' + (iso === hoy ? ' hoy' : '') + (fin ? ' finde' : '') + '" data-ms-dia="' + iso + '"><span class="me-dia-cab"><i>' + DIAS_SEMANA_CORTOS[k] + '</i><b>' + Number(iso.slice(8)) + '</b></span>' +
      '<span class="me-evs">' + (items.length ? items.slice(0, 4).join('') + (items.length > 4 ? '<span class="me-ev mas">+' + (items.length - 4) + '</span>' : '') : '<span class="me-libre">Libre</span>') + '</span></button>';
  }).join('') + '</div></section>';
}
function meEquipoHtml(){
  var hoy = todayISO(), lunes = msLunes, dom = addDaysISO(lunes, 6);
  var gente = usuariosActivos().map(function(u){
    var cs = roturaCargas.filter(function(c){ return c.estado === 'pendiente' && c.codigo && !c.anulada && cargaDeUsuario(c, u.id); });
    var atr = cs.filter(cargaAtrasada).length;
    var hoyN = cs.filter(function(c){ return !cargaAtrasada(c) && c.fechaEnsayo === hoy; }).length;
    var dis = disenos.filter(function(d){ return d.asignadoA === u.id && estadoCalculado(d) === 'Abierto'; }).length;
    var acts = actividades.filter(function(a){ return !a.anulada && a.responsable_id === u.id && a.desde <= dom && a.hasta >= lunes; });
    var hechas = acts.filter(actividadHecha).length;
    return {u:u, atr:atr, hoy:hoyN, dis:dis, acts:acts.length, hechas:hechas, total:atr + hoyN + dis + acts.length - hechas};
  });
  var sinAdmin = gente.filter(function(x){ return x.u.rol !== 'admin' || x.total; });
  if(sinAdmin.length) gente = sinAdmin;
  gente.sort(function(a, b){ return b.atr - a.atr || b.total - a.total; });
  if(!gente.length) return '';
  return '<section class="me-card me-equipo"><div class="me-card-cab"><h3>Carga del equipo</h3><span class="me-sub">' + gente.length + ' personas</span></div><div class="me-personas">' + gente.map(function(x){
    var pct = x.acts ? Math.round(x.hechas / x.acts * 100) : 0;
    return '<div class="me-persona' + (x.atr ? ' con-atr' : '') + '"><span class="sb-avatar chico rol-' + x.u.rol + '">' + esc(avatarIniciales(x.u)) + '</span>' +
      '<div class="me-p-txt"><b>' + esc(x.u.nombre || x.u.usuario) + '</b><span>' + esc(rolLabel(x.u.rol)) + '</span></div>' +
      '<div class="me-p-n"><span data-tip="Roturas de hoy"><b>' + x.hoy + '</b>hoy</span><span class="' + (x.atr ? 'rojo' : '') + '" data-tip="Roturas atrasadas"><b>' + x.atr + '</b>atras.</span><span data-tip="Diseños abiertos"><b>' + x.dis + '</b>dis.</span></div>' +
      '<div class="me-p-barra" data-tip="Actividades de la semana: ' + x.hechas + ' de ' + x.acts + '"><i style="width:' + pct + '%"></i></div></div>';
  }).join('') + '</div></section>';
}
/* ================= TABLERO DE INICIO ================= */
var msMes = todayISO().slice(0, 7);
function meKpi(ico, tono, etiqueta, valor, unidad, sub){
  return '<div class="me-kpi k2 ' + tono + '"><div class="k2-cab"><span>' + esc(etiqueta) + '</span><span class="me-kpi-i ' + tono + '">' + svgIco(ICO[ico]) + '</span></div>' +
    '<b class="k2-n">' + valor + (unidad ? '<small>' + esc(unidad) + '</small>' : '') + '</b>' + (sub ? '<em class="k2-sub ' + (sub.tono || '') + '">' + esc(sub.t) + '</em>' : '') + '</div>';
}
/* Poza de curado dentro del saludo: temperatura de hoy y los últimos 7 días (verde en rango, rojo fuera) */
function mePozaHero(lh){
  var hoy = todayISO(), dias = '';
  for(var i = 6; i >= 0; i--){
    var iso = addDaysISO(hoy, -i), l = i ? lecturaDelDia(iso) : lh, f = new Date(iso + 'T00:00:00'), e = l ? (enRango(l.temp) ? 'ok' : 'mal') : 'sin';
    dias += '<span class="pz-dia ' + e + (i ? '' : ' hoy') + '"><small>' + (i ? DIAS_SEMANA_CORTOS[(f.getDay() + 6) % 7] : 'Hoy') + '</small><i></i><b>' + (l ? fmt(Number(l.temp), 1) + '°' : '—') + '</b></span>';
  }
  return '<button class="pz-hero" data-poza-vivo aria-label="Abrir la poza de curado"><span class="pz-ahora"><small><i></i>Poza de curado</small>' +
    '<b class="' + (lh ? (enRango(lh.temp) ? 'ok' : 'mal') : '') + '">' + (lh ? fmt(Number(lh.temp), 1) : '—') + '<em>°C</em></b>' +
    '<small>' + (lh ? (enRango(lh.temp) ? 'En rango' : 'Fuera de rango') + ' · ' + esc(lh.hora || '') : 'Sin lectura hoy') + '</small></span><span class="pz-semana">' + dias + '</span></button>';
}
/* Roturas pendientes de las próximas 6 semanas (barras) */
function meRoturasSemanas(){
  var hoyL = lunesDe(todayISO()), sem = [];
  for(var i = 0; i < 6; i++){
    var l = addDaysISO(hoyL, i * 7), d = addDaysISO(l, 6);
    var cs = roturaCargas.filter(function(c){ return !c.anulada && c.codigo && c.fechaEnsayo >= l && c.fechaEnsayo <= d && (esEquipo() || cargaEsMia(c)); });
    sem.push({l:l, n:cs.length, hechas:cs.filter(function(c){ return c.estado === 'completado'; }).length});
  }
  var max = Math.max.apply(null, sem.map(function(s){ return s.n; }).concat([1]));
  if(!sem.some(function(s){ return s.n; })) return '<section class="me-card me-barras"><div class="me-card-cab"><h3>Roturas por semana</h3><span class="me-sub">próximas 6 semanas</span></div><div class="me-vacio grande">' + svgIco(ICO.roturas) + '<b>Sin roturas programadas</b></div></section>';
  return '<section class="me-card me-barras"><div class="me-card-cab"><h3>Roturas por semana</h3><span class="me-sub">próximas 6 semanas</span></div>' +
    '<div class="me-bars">' + sem.map(function(s, i){
      var a = new Date(s.l + 'T00:00:00');
      return '<button class="me-bar" data-ms-sem="' + s.l + '" data-tip="' + esc(rangoSemanaTexto(s.l) + ' · ' + s.n + ' rotura' + (s.n === 1 ? '' : 's')) + '">' +
        '<span class="me-bar-n">' + s.n + '</span><span class="me-bar-col"><i style="height:' + Math.round(s.n / max * 100) + '%"></i><i class="ok" style="height:' + Math.round(s.hechas / max * 100) + '%"></i></span>' +
        '<span class="me-bar-l">' + (i === 0 ? 'Esta' : a.getDate() + ' ' + MES_NOMBRES[a.getMonth()].slice(0, 3).toLowerCase()) + '</span></button>';
    }).join('') + '</div>' +
    '<div class="me-leyenda"><span><i class="c"></i>Programadas</span><span><i class="v"></i>Hechas</span></div></section>';
}
/* Avance de los proyectos en curso */
function meAvanceProyectos(){
  var lista = (PROYECTO_CATALOGO || []).map(function(n){ var f = fichaDeProyecto(n); return f ? {n:n, f:f, a:resumenProyecto(f).avancePct || 0} : null; })
    .filter(function(x){ return x && x.a < 100; }).sort(function(a, b){ return b.a - a.a; }).slice(0, 5);
  return '<section class="me-card me-avance"><div class="me-card-cab"><h3>Avance de proyectos</h3><span class="me-sub">' + lista.length + ' en curso</span></div>' +
    (lista.length ? '<ul class="me-prog">' + lista.map(function(x){
      return '<li><button data-ms-proy="' + esc(x.n) + '"><span class="me-prog-ico">' + svgIco(ICO.proyectos) + '</span><span class="me-prog-t"><b>' + esc(x.n) + '</b><small class="mono">' + esc(x.f.codigo || '') + '</small></span>' +
        '<span class="me-prog-b"><i style="width:' + x.a + '%"></i></span><em>' + x.a + '%</em></button></li>';
    }).join('') + '</ul>' : '<div class="me-vacio">Sin proyectos en curso</div>') + '</section>';
}
/* Calendario del mes con puntos: roturas (celeste), atrasadas (rojo), actividades (verde) */
function meCalendario(){
  var p = msMes.split('-'), y = Number(p[0]), m = Number(p[1]) - 1, hoy = todayISO();
  var ini = new Date(y, m, 1), dias = new Date(y, m + 1, 0).getDate();
  var off = (ini.getDay() + 6) % 7;
  var celdas = '';
  for(var i = 0; i < off; i++) celdas += '<span></span>';
  for(var d = 1; d <= dias; d++){
    var iso = msMes + '-' + (d < 10 ? '0' : '') + d;
    var rs = roturaCargas.filter(function(c){ return !c.anulada && c.codigo && c.fechaEnsayo === iso && c.estado === 'pendiente' && (esEquipo() || cargaEsMia(c)); });
    var atr = rs.some(cargaAtrasada), urg = rs.length ? rs.slice().sort(function(a, b){ return a.dia - b.dia; })[0] : null;
    var ac = actividades.filter(function(a){ return !a.anulada && a.desde <= iso && a.hasta >= iso && (esEquipo() || a.responsable_id === yoId()); }).length;
    var semL = lunesDe(iso);
    celdas += '<button class="me-cal-d' + (iso === hoy ? ' hoy' : '') + (semL === msLunes ? ' sem' : '') + (urg ? ' ed ' + edadCalendario(urg).cls : '') + (atr ? ' tarde' : '') + '" data-ms-cal="' + iso + '"' +
      (rs.length || ac ? ' data-tip="' + esc((rs.length ? rs.length + ' rotura' + (rs.length === 1 ? '' : 's') + ' · la más urgente a ' + urg.dia + ' d' + (atr ? ' · atrasada' : '') : '') + (rs.length && ac ? ' · ' : '') + (ac ? ac + ' actividad' + (ac === 1 ? '' : 'es') : '')) + '"' : '') + '>' + d +
      '<span class="me-cal-p">' + (ac ? '<i class="v"></i>' : '') + '</span></button>';
  }
  return '<section class="me-card me-cal"><div class="me-card-cab"><h3>Calendario</h3><span class="me-cal-nav"><button data-ms-mes="-1" aria-label="Mes anterior">' + svgIco(ICO.izq) + '</button>' +
    '<b>' + MES_NOMBRES[m].charAt(0).toUpperCase() + MES_NOMBRES[m].slice(1) + ' ' + y + '</b><button data-ms-mes="1" aria-label="Mes siguiente">' + svgIco(ICO.der) + '</button></span></div>' +
    '<div class="me-cal-g">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function(x){ return '<em>' + x + '</em>'; }).join('') + celdas + '</div>' +
    '<div class="me-leyenda">' + CAL_EDADES.map(function(e){ return '<span><i class="ed-p ' + e.cls + '"></i>' + e.lbl.replace('Día ', '') + ' d</span>'; }).join('') + '<span><i class="tarde">!</i>Atrasada</span><span><i class="v"></i>Actividad</span></div></section>';
}
/* Próximas roturas (columna derecha en Mío) */
function meProximas(){
  var hoy = todayISO();
  var cs = roturaCargas.filter(function(c){ return !c.anulada && c.codigo && c.estado === 'pendiente' && c.fechaEnsayo >= hoy && !cargaAtrasada(c) && (esEquipo() || cargaEsMia(c)); })
    .sort(function(a, b){ return a.fechaEnsayo.localeCompare(b.fechaEnsayo); }).slice(0, 5);
  return '<section class="me-card me-prox"><div class="me-card-cab"><h3>Próximas roturas</h3><span class="me-sub">' + cs.length + '</span></div>' +
    (cs.length ? '<ul class="me-tareas">' + cs.map(function(c){
      var f = new Date(c.fechaEnsayo + 'T00:00:00');
      return '<li><span class="me-fecha"><b>' + f.getDate() + '</b>' + MES_NOMBRES[f.getMonth()].slice(0, 3) + '</span><span class="me-tarea-t"><b class="mono">' + esc(c.codigo) + '</b><small>' + c.dia + ' d · ' + esc(c.proyecto || '') + '</small></span>' +
        '<span class="me-tag ' + (c.fechaEnsayo === hoy ? 'hoy' : '') + '">' + (c.fechaEnsayo === hoy ? 'Hoy' : 'Programada') + '</span></li>';
    }).join('') + '</ul>' : '<div class="me-vacio">Nada programado</div>') + '</section>';
}
renderMiSemana = function(){
  var cont = document.getElementById('mi-semana');
  if(!cont || !usuarioActual) return;
  if(msAlcance === null) msAlcance = (usuarioActual.rol === 'admin' || usuarioActual.rol === 'lider') ? 'equipo' : 'mio';
  var lunes = msLunes, hoy = todayISO();
  var pend = pendientesInicio();
  var rHoy = pend.filter(function(p){ return p.tipo === 'rotura' && p.hoy; }).map(function(p){ return p.c; });
  var rAtr = pend.filter(function(p){ return p.tipo === 'rotura' && !p.hoy; }).map(function(p){ return p.c; });
  var dCont = pend.filter(function(p){ return p.tipo === 'diseno'; }).map(function(p){ return p.d; });
  var dMios = dCont.filter(function(d){ return d.asignadoA === yoId(); }), dOtros = dCont.filter(function(d){ return d.asignadoA !== yoId(); });
  var acts = actividadesInicio(lunes), dis = disenosSemana(lunes), proys = proyectosSemana(lunes);
  var rots = roturasSemana(lunes);
  var hechas = acts.filter(actividadHecha).length;
  var lh = lecturaDelDia(hoy);
  var h = new Date().getHours(), d = new Date();
  var saludo = (h < 12 ? 'Buenos días' : (h < 19 ? 'Buenas tardes' : 'Buenas noches')) + ', ' + nombreCorto(usuarioActual);
  var fecha = DIA_NOMBRES[d.getDay()].charAt(0).toUpperCase() + DIA_NOMBRES[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + MES_NOMBRES[d.getMonth()].toLowerCase() + ' ' + d.getFullYear();
  var tabsHtml = '<div class="me-tabs">' + [['act', 'Actividades', acts.length], ['dis', 'Diseños de la semana', dis.length], ['proy', 'Proyectos', proys.length]].map(function(t){
      return '<button class="' + (msTab === t[0] ? 'activo' : '') + '" data-ms-tab="' + t[0] + '">' + t[1] + '<b>' + t[2] + '</b></button>'; }).join('') +
    '<span class="me-esp"></span>' + verTodoBtn(msTab, msTab === 'act' ? acts.length : msTab === 'dis' ? dis.length : proys.length) + '</div>';
  var cuerpoTab = msTab === 'act' ? (acts.length ? '<ul class="ms-lista">' + acts.slice(0, MS_MAX).map(filaActividadMs).join('') + '</ul>' : '<div class="me-vacio">Sin actividades esta semana</div>')
    : msTab === 'dis' ? (dis.length ? '<ul class="ms-chips">' + dis.slice(0, 8).map(function(x){ return '<li><button class="ms-chip" data-ms-acc="flujo" data-codigo="' + esc(x.codigo) + '">' + semaforoDotHtml(semaforoChecklist(x)) + esc(diseñoTitulo(x)) + '</button></li>'; }).join('') + '</ul>' : '<div class="me-vacio">Sin diseños esta semana</div>')
    : (proys.length ? '<ul class="ms-chips">' + proys.slice(0, 8).map(function(p){ return '<li><button class="ms-chip" data-ms-proy="' + esc(p.nombre) + '"><b>' + esc(p.nombre) + '</b><span class="ms-pct">' + p.avance + '%</span></button></li>'; }).join('') + '</ul>' : '<div class="me-vacio">Sin proyectos esta semana</div>');
  var total = rHoy.length + rAtr.length + dCont.length;
  cont.innerHTML = '<div class="me2">' +
    '<div class="me-main">' +
      '<section class="me-hero"><div class="me-hero-t"><h2>' + esc(saludo) + '</h2>' +
        '<div class="me-hero-chips"><span>' + svgIco(ICO.calendario) + esc(fecha) + '</span></div></div>' + mePozaHero(lh) + '</section>' +
      '<div class="me-kpis">' +
        meKpi('roturas', 'celeste', 'Roturas hoy', rHoy.length, '', {t:rots.length + ' esta semana'}) +
        meKpi('tnc', rAtr.length ? 'rojo' : 'gris', 'Atrasadas', rAtr.length, '', {t:rAtr.length ? 'por registrar' : 'al día', tono:rAtr.length ? 'rojo' : 'verde'}) +
        meKpi('disenos', 'verde', 'Diseños abiertos', dCont.length, '', {t:dis.length + ' elaborados en la semana'}) +
        meKpi('actividades', 'indigo', 'Actividades', hechas, '/ ' + acts.length, {t:(acts.length ? Math.round(hechas / acts.length * 100) : 0) + '% completado', tono:acts.length && hechas === acts.length ? 'verde' : ''}) +
        meKpi('proyectos', 'ambar', 'Proyectos activos', proys.length, '', {t:'con trabajo esta semana'}) +
      '</div>' +
      '<div class="me-fila2">' +
        '<section class="me-card me-hoy"><div class="me-card-cab"><h3>' + (esEquipo() ? 'Pendientes del equipo' : 'Lo mío') + '</h3><span class="me-sub">' + total + ' por atender</span></div>' +
          (total ? meSeccion('Asignados a mí', dMios.length, 'verde', dMios.map(meFilaDiseno), 'mios') + meSeccion('Hoy', rHoy.length, 'celeste', rHoy.map(meFilaRotura), 'hoy') + meSeccion('Atrasadas', rAtr.length, 'rojo', rAtr.map(meFilaRotura), 'atr') + meSeccion('Diseños por continuar', dOtros.length, 'gris', dOtros.map(meFilaDiseno), 'dis')
            : '<div class="me-vacio grande">' + svgIco(ICO.actividades) + '<b>Todo al día</b><span>No hay roturas ni diseños pendientes.</span></div>') + '</section>' +
        meRoturasSemanas() +
      '</div>' +
      meSemanaHtml(lunes, acts, rots) +
      '<div class="me-fila2">' +
        '<section class="me-card me-lst">' + tabsHtml + cuerpoTab + '</section>' +
        meAvanceProyectos() +
      '</div>' +
    '</div>' +
    '<aside class="me-lado">' +
      meCalendario() +
      (esEquipo() ? meEquipoHtml() : meProximas()) +
    '</aside>' +
  '</div>';
  if(typeof renderModbar === 'function' && panelActual === 'inicio') renderModbar();
};
document.addEventListener('click', function(e){
  var m = e.target.closest('[data-me-mas]');
  if(m){ msExpandido[m.dataset.meMas] = !msExpandido[m.dataset.meMas]; renderMiSemana(); return; }
  var mes = e.target.closest('[data-ms-mes]');
  if(mes){
    var p = msMes.split('-'), dt = new Date(Number(p[0]), Number(p[1]) - 1 + Number(mes.dataset.msMes), 1);
    msMes = dt.getFullYear() + '-' + (dt.getMonth() < 9 ? '0' : '') + (dt.getMonth() + 1);
    renderMiSemana(); return;
  }
  var cal = e.target.closest('[data-ms-cal]');
  if(cal){ msLunes = lunesDe(cal.dataset.msCal); renderMiSemana(); abrirDiaMs(cal.dataset.msCal); return; }
  var sem = e.target.closest('[data-ms-sem]');
  if(sem){ msLunes = sem.dataset.msSem; msMes = msLunes.slice(0, 7); renderMiSemana(); }
});

/* ================= POZA DE CURADO: ventana con el promedio, la gráfica por días y las probetas dentro ================= */
if(typeof Chart !== 'undefined'){ Chart.defaults.font.family = 'Arial, Helvetica, sans-serif'; }
var pvTab = 'temp', pvRango = 7, pvReloj = null, pvFirma = '', pvDia = '', pvUltRed = 0;
function pvValidas(){ return lecturasPoza.filter(function(l){ return !l.anulada && isFinite(Number(l.temp)); }); }
/* Promedio de cada día con lecturas: {iso: {t, lect}} */
function pvPorDia(){
  var por = {};
  pvValidas().forEach(function(l){ (por[l.fecha] = por[l.fecha] || {lect:[]}).lect.push(l); });
  Object.keys(por).forEach(function(k){
    por[k].lect.sort(function(a, b){ return (a.hora || '').localeCompare(b.hora || ''); });
    por[k].t = promedio(por[k].lect.map(function(l){ return Number(l.temp); }));
    por[k].ok = por[k].lect.every(function(l){ return enRango(l.temp); });
  });
  return por;
}
/* Códigos que siguen en la poza; "afectada" = estuvo dentro un día con lectura fuera de rango */
function pvProbetas(){
  var hoy = todayISO(), por = {};
  var malos = {};
  pvValidas().forEach(function(l){ if(!enRango(l.temp)) malos[l.fecha] = true; });
  roturaCargas.forEach(function(c){
    if(c.anulada || !c.codigo || c.estado !== 'pendiente' || !c.fechaElaboracion || c.fechaElaboracion > hoy) return;
    var p = por[c.codigo] || (por[c.codigo] = {codigo:c.codigo, proyecto:c.proyecto || '', elab:c.fechaElaboracion, prox:'', edad:'', cubo:c.tipo === 'Cubos'});
    if(c.fechaEnsayo && (!p.prox || c.fechaEnsayo < p.prox)){ p.prox = c.fechaEnsayo; p.edad = c.dia; }
  });
  return Object.keys(por).map(function(k){
    por[k].afectada = Object.keys(malos).filter(function(f){ return f >= por[k].elab && f <= hoy; }).sort();
    return por[k];
  }).sort(function(a, b){ return a.codigo.localeCompare(b.codigo); });
}
function abrirPozaVivo(){
  if(!document.getElementById('poza-vivo')){
    document.body.insertAdjacentHTML('beforeend', '<div id="poza-vivo" class="sid-modal"><div class="modal-card wide pv-card"><div class="modal-header"><h3>Poza de curado</h3><span class="pv-vivo"><i></i><span id="pv-reloj"></span></span>' +
      '<button class="modal-close" data-close="poza-vivo">×</button></div><div class="modal-body" id="pv-cuerpo"></div></div></div>');
    document.getElementById('poza-vivo').addEventListener('click', function(e){
      var pt = e.target.closest('[data-pv-tab]');
      if(pt){ pvTab = pt.dataset.pvTab; renderPozaVivo(); return; }
      var r = e.target.closest('[data-pv-rango]');
      if(r){ pvRango = Number(r.dataset.pvRango); pvDia = ''; renderPozaVivo(); return; }
      var d = e.target.closest('[data-pv-dia]');
      if(d){ pvDia = pvDia === d.dataset.pvDia ? '' : d.dataset.pvDia; renderPozaVivo(); return; }
    });
  }
  pvDia = ''; pvTab = 'temp';
  renderPozaVivo();
  abrirModal('poza-vivo');
  clearInterval(pvReloj);
  pvReloj = setInterval(tickPozaVivo, 1000);
  pvUltRed = 0;
  tickPozaVivo();
}
/* Gráfica por días: una columna por día; la línea une los días con lectura y el último punto late */
function pvGrafica(por, min, max){
  var hoy = todayISO(), dias = [];
  for(var i = pvRango - 1; i >= 0; i--){ var iso = addDaysISO(hoy, -i); dias.push({iso:iso, d:por[iso] || null}); }
  var ts = dias.filter(function(x){ return x.d; }).map(function(x){ return x.d.t; });
  var lo = Math.floor(Math.min.apply(null, ts.concat([min])) - 1), hi = Math.ceil(Math.max.apply(null, ts.concat([max])) + 1);
  var X = function(k){ return (k + .5) / pvRango * 100; }, Y = function(t){ return (hi - t) / (hi - lo) * 100; };
  var pts = [], ult = -1;
  dias.forEach(function(x, k){ if(x.d){ pts.push({x:X(k), y:Y(x.d.t), k:k}); ult = k; } });
  var lineas = '';
  for(var j = 1; j < pts.length; j++) lineas += '<line x1="' + pts[j - 1].x + '" y1="' + pts[j - 1].y + '" x2="' + pts[j].x + '" y2="' + pts[j].y + '"' + (pts[j].k - pts[j - 1].k > 1 ? ' class="hueco"' : '') + '/>';
  var area = pts.length > 1 ? '<polygon points="' + pts.map(function(p){ return p.x + ',' + p.y; }).join(' ') + ' ' + pts[pts.length - 1].x + ',100 ' + pts[0].x + ',100" fill="url(#pvGrad)"/>' : '';
  var paso = Math.max(1, Math.round((hi - lo) / 5)), eje = '';
  for(var t = lo; t <= hi; t += paso) eje += '<span style="top:' + Y(t) + '%">' + t + '°</span>';
  var salto = Math.ceil(pvRango / 15);
  return '<div class="pv-graf"><div class="pv-eje">' + eje + '</div><div class="pv-lienzo">' +
    '<div class="pv-banda" style="top:' + Y(max) + '%;height:' + (Y(min) - Y(max)) + '%"><em>' + min + '–' + max + ' °C</em></div>' +
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="pvGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0a8fbf" stop-opacity=".22"/><stop offset="1" stop-color="#0a8fbf" stop-opacity="0"/></linearGradient></defs>' + area + lineas + '</svg>' +
    dias.map(function(x, k){
      var f = new Date(x.iso + 'T00:00:00'), nom = DIAS_SEMANA_CORTOS[(f.getDay() + 6) % 7] + ' ' + f.getDate();
      return '<button class="pv-col' + (x.iso === hoy ? ' hoy' : '') + (x.iso === pvDia ? ' sel' : '') + '" style="left:' + (k / pvRango * 100) + '%;width:' + (100 / pvRango) + '%"' + (x.d ? ' data-pv-dia="' + x.iso + '"' : ' tabindex="-1"') + ' data-tip="' + nom + ' · ' + (x.d ? fmt(x.d.t, 1) + ' °C' + (x.d.lect.length > 1 ? ' · promedio de ' + x.d.lect.length : '') : 'sin lectura') + '">' +
        (x.d ? '<i class="' + (x.d.ok ? 'ok' : 'mal') + (k === ult ? ' vivo' : '') + '" style="top:' + Y(x.d.t) + '%">' + (pvRango <= 15 || k === ult ? '<b>' + fmt(x.d.t, 1) + '°</b>' : '') + '</i>' : '') +
        ((pvRango - 1 - k) % salto === 0 ? '<span>' + (x.iso === hoy ? 'Hoy' : pvRango > 15 ? f.getDate() + '/' + (f.getMonth() + 1) : nom) + '</span>' : '') + '</button>';
    }).join('') + '</div></div>';
}
/* Probetas que siguen en la poza: foto real, código y próxima rotura. Primero la rotura más urgente. */
function pvPoza(prob){
  if(!prob.length) return '<div class="me-vacio grande">Sin probetas en la poza</div>';
  var hoy = todayISO();
  return '<div class="pv-lista">' + prob.slice().sort(function(a, b){ return (a.prox || '9').localeCompare(b.prox || '9') || a.codigo.localeCompare(b.codigo); }).map(function(p){
    var n = difDias(p.elab, hoy), e = p.edad ? edadCalendario({dia:p.edad}).cls : '';
    var tip = [p.proyecto, 'Elaborada ' + isoToDMY(p.elab), p.afectada.length ? 'Fuera de rango: ' + p.afectada.slice(-3).map(function(f){ return isoToDMY(f).slice(0, 5); }).join(', ') : ''].filter(Boolean).join(' · ');
    return '<div class="pv-pb2' + (p.afectada.length ? ' afec' : '') + '" data-tip="' + esc(tip) + '"><img src="assets/probeta.webp" alt="" loading="lazy"><div><b>' + esc(p.codigo) + '</b><small>' + (p.cubo ? 'Cubo · ' : '') + n + (n === 1 ? ' día' : ' días') + ' en la poza</small>' +
      '<span class="pv-est">' + (p.afectada.length ? 'Afectada' : 'En rango') + '</span>' + (p.prox ? '<span class="ed-t ' + e + '">' + p.edad + ' d · ' + isoToDMY(p.prox).slice(0, 5) + '</span>' : '') + '</div></div>';
  }).join('') + '</div><p class="pv-cred">Foto recortada: <a href="https://commons.wikimedia.org/wiki/File:Carotte_de_b%C3%A9ton_%22ultra_bas_carbone%22_-_SOLIDEO.jpg" target="_blank" rel="noopener">Lorevdoreb, Wikimedia Commons (CC0)</a></p>';
}
function renderPozaVivo(){
  var min = Number(Lab.configNum('poza_min')), max = Number(Lab.configNum('poza_max'));
  var por = pvPorDia(), claves = Object.keys(por), prom = promedio(claves.map(function(k){ return por[k].t; }));
  var est = claves.length ? (enRango(prom) ? 'ok' : 'mal') : 'sin';
  var prob = pvProbetas(), afec = prob.filter(function(p){ return p.afectada.length; }).length;
  var dia = pvDia && por[pvDia];
  document.getElementById('pv-cuerpo').innerHTML =
    '<div class="eh-seg pv-tabs">' + [['temp', 'Temperatura'], ['prob', 'Probetas <em>' + prob.length + '</em>']].map(function(t){ return '<button class="eh-btn' + (pvTab === t[0] ? ' activo' : '') + '" data-pv-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    (pvTab === 'prob' ? '<div class="pv-ley"><span><i></i>En rango ' + (prob.length - afec) + '</span><span class="afec"><i></i>Afectadas ' + afec + '</span></div>' + pvPoza(prob) :
    '<div class="pv-top"><div class="pv-prom ' + est + '"><small>Promedio</small><b>' + (claves.length ? fmt(prom, 1) : '—') + '<em>°C</em></b><span>' + claves.length + ' día' + (claves.length === 1 ? '' : 's') + ' de registro</span></div>' +
      '<div class="pv-der"><div class="pv-cab"><h4>Temperatura por día</h4><div class="eh-seg">' + [[7, '7 días'], [15, '15 días'], [30, '30 días']].map(function(r){ return '<button class="eh-btn' + (pvRango === r[0] ? ' activo' : '') + '" data-pv-rango="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div></div>' +
      pvGrafica(por, min, max) + '</div></div>' +
    (dia ? '<div class="pv-dia"><b>' + isoToDMY(pvDia) + '</b>' + dia.lect.map(function(l){
      return '<span class="' + (enRango(l.temp) ? 'ok' : 'mal') + '">' + esc(l.hora || '') + ' · <b>' + fmt(Number(l.temp), 1) + ' °C</b>' + '</span>';
    }).join('') + '</div>' : ''));
  pvFirma = pvFirmaActual();
}
function pvFirmaActual(){
  return todayISO() + JSON.stringify(lecturasPoza.map(function(l){ return l.id + (l.anulada ? 'x' : '') + l.temp; })) + roturaCargas.filter(function(c){ return c.codigo && c.estado === 'pendiente' && !c.anulada; }).length;
}
function tickPozaVivo(){
  var m = document.getElementById('poza-vivo');
  if(!m || !m.classList.contains('show')){ clearInterval(pvReloj); return; }
  var d = new Date(), dos = function(x){ return ('0' + x).slice(-2); };
  document.getElementById('pv-reloj').textContent = dos(d.getHours()) + ':' + dos(d.getMinutes()) + ':' + dos(d.getSeconds());
  if(Date.now() - pvUltRed > 30000){ pvUltRed = Date.now(); Sync.refrescarPoza(); }
  if(pvFirmaActual() !== pvFirma){ renderPozaVivo(); renderMiSemana(); }
}
document.addEventListener('click', function(e){
  if(e.target.closest('[data-poza-vivo]')){ e.stopPropagation(); abrirPozaVivo(); }
}, true);
