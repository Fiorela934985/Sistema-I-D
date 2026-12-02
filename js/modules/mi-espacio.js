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
  return '<li class="me-fila' + (atr ? ' atr' : '') + '"><span class="me-edad">' + c.dia + '<small>d</small></span>' +
    '<div class="me-txt"><b class="mono">' + esc(c.codigo) + '</b><span>' + esc(textoVentana(c)) + (c.proyecto ? ' · ' + esc(c.proyecto) : '') + (esEquipo() && c.aCargoDe ? ' · ' + esc(c.aCargoDe) : '') + '</span></div>' + acc + '</li>';
}
function meFilaDiseno(d){
  var falta = faltaDiseno(d)[0];
  return '<li class="me-fila"><span class="me-sem">' + semaforoDotHtml(semaforoChecklist(d)) + '</span>' +
    '<div class="me-txt"><b>' + esc(d.codigo) + ' <span class="nombre-tecnico">' + esc(diseñoTitulo(d)) + '</span></b><span>' + (falta ? esc(falta.texto) : 'Completo') + (esEquipo() && d.asignadoA ? ' · ' + esc(nombreDe(d.asignadoA)) : '') + '</span></div>' +
    '<button class="me-btn" data-ms-acc="flujo" data-codigo="' + esc(d.codigo) + '">Continuar</button></li>';
}
function meSemanaHtml(lunes, acts, rots){
  var hoy = todayISO();
  var dias = []; for(var i = 0; i < 7; i++) dias.push(addDaysISO(lunes, i));
  return '<section class="me-card me-semana"><div class="me-card-cab"><h3>Semana</h3><span class="me-sub">' + esc(rangoSemanaTexto(lunes)) + '</span></div><div class="me-dias">' + dias.map(function(iso, k){
    var da = acts.filter(function(a){ return a.desde <= iso && a.hasta >= iso; });
    var dr = rots.filter(function(c){ return c.fechaEnsayo === iso; });
    var items = dr.map(function(c){ return '<span class="me-ev rot' + (c.estado !== 'pendiente' ? ' ok' : (iso < hoy ? ' atr' : '')) + '" data-tip="' + esc(c.codigo + ' · ' + c.dia + ' d · ' + (c.proyecto || '')) + '"><b>' + c.dia + 'd</b>' + esc(c.codigo) + '</span>'; })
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
    return '<div class="me-persona' + (x.atr ? ' con-atr' : '') + '"><span class="sb-avatar chico rol-' + x.u.rol + '">' + esc(inicialesUsuario(x.u)) + '</span>' +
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
function meIlustracion(lh){
  var t = lh ? fmt(Number(lh.temp), 1) + ' °C' : '— °C', c = lh ? (enRango(lh.temp) ? '#3f9d36' : '#d64545') : '#8a9aa3';
  return '<button class="me-ilus-btn" data-poza-vivo data-tip="Poza de curado en vivo"><svg class="me-ilus" viewBox="0 0 260 150" aria-hidden="true">' +
    '<ellipse cx="132" cy="138" rx="118" ry="8" fill="#dbeef6"/>' +
    '<g><rect x="40" y="58" width="44" height="78" rx="6" fill="#cfe3ec"/><ellipse cx="62" cy="58" rx="22" ry="7" fill="#e6f1f6"/><rect x="40" y="96" width="44" height="40" fill="#bcd6e2" rx="0"/><ellipse cx="62" cy="136" rx="22" ry="7" fill="#bcd6e2"/></g>' +
    '<g><rect x="94" y="78" width="40" height="58" rx="6" fill="#d8e8ef"/><ellipse cx="114" cy="78" rx="20" ry="6" fill="#edf5f8"/><ellipse cx="114" cy="136" rx="20" ry="6" fill="#c5dce6"/></g>' +
    '<g><rect x="156" y="26" width="86" height="64" rx="10" fill="#fff" stroke="#cfe3ec"/><path d="M168 76l16-16 12 8 16-22 18 10" fill="none" stroke="#0a8fbf" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="184" cy="60" r="4" fill="#3f9d36"/><circle cx="212" cy="46" r="4" fill="#3f9d36"/><path d="M168 40h28" stroke="#cfe3ec" stroke-width="4" stroke-linecap="round"/></g>' +
    '<g><rect x="196" y="98" width="12" height="36" rx="6" fill="#fff" stroke="#9cc9da"/><circle cx="202" cy="134" r="9" fill="' + c + '"/><rect x="199" y="108" width="6" height="26" rx="3" fill="' + c + '"/></g>' +
    '<g><rect x="136" y="100" width="58" height="28" rx="14" fill="#fff" stroke="' + c + '" stroke-width="1.8"/><text x="165" y="119" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="' + c + '">' + t + '</text></g>' +
    '</svg><span class="me-ilus-vivo"><i></i>Poza en vivo</span></button>';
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
    var atr = rs.some(cargaAtrasada);
    var ac = actividades.filter(function(a){ return !a.anulada && a.desde <= iso && a.hasta >= iso && (esEquipo() || a.responsable_id === yoId()); }).length;
    var semL = lunesDe(iso);
    celdas += '<button class="me-cal-d' + (iso === hoy ? ' hoy' : '') + (semL === msLunes ? ' sem' : '') + '" data-ms-cal="' + iso + '"' +
      (rs.length || ac ? ' data-tip="' + esc((rs.length ? rs.length + ' rotura' + (rs.length === 1 ? '' : 's') : '') + (rs.length && ac ? ' · ' : '') + (ac ? ac + ' actividad' + (ac === 1 ? '' : 'es') : '')) + '"' : '') + '>' + d +
      '<span class="me-cal-p">' + (rs.length ? '<i class="' + (atr ? 'r' : 'c') + '"></i>' : '') + (ac ? '<i class="v"></i>' : '') + '</span></button>';
  }
  return '<section class="me-card me-cal"><div class="me-card-cab"><h3>Calendario</h3><span class="me-cal-nav"><button data-ms-mes="-1" aria-label="Mes anterior">' + svgIco(ICO.izq) + '</button>' +
    '<b>' + MES_NOMBRES[m].charAt(0).toUpperCase() + MES_NOMBRES[m].slice(1) + ' ' + y + '</b><button data-ms-mes="1" aria-label="Mes siguiente">' + svgIco(ICO.der) + '</button></span></div>' +
    '<div class="me-cal-g">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function(x){ return '<em>' + x + '</em>'; }).join('') + celdas + '</div>' +
    '<div class="me-leyenda"><span><i class="c"></i>Roturas</span><span><i class="r"></i>Atrasadas</span><span><i class="v"></i>Actividades</span></div></section>';
}
/* Poza de curado como el clima: temperatura de hoy, banda del rango y los últimos 7 días en verde (dentro) o rojo (fuera) */
function mePozaClima(){
  var min = Number(Lab.configNum('poza_min')), max = Number(Lab.configNum('poza_max')), hoy = todayISO();
  var dias = [];
  for(var i = 6; i >= 0; i--){ var iso = addDaysISO(hoy, -i); dias.push({iso:iso, l:lecturaDelDia(iso)}); }
  var lh = dias[6].l;
  var temps = dias.filter(function(d){ return d.l; }).map(function(d){ return Number(d.l.temp); });
  var lo = Math.min.apply(null, temps.concat([min - 2])), hi = Math.max.apply(null, temps.concat([max + 2]));
  var W = 280, H = 64, px = function(k){ return 14 + k * (W - 28) / 6; }, py = function(t){ return H - 6 - (t - lo) / (hi - lo) * (H - 12); };
  var seg = [], tramo = [];
  dias.forEach(function(d, k){ if(d.l) tramo.push(px(k).toFixed(1) + ',' + py(Number(d.l.temp)).toFixed(1)); else { if(tramo.length > 1) seg.push(tramo); tramo = []; } });
  if(tramo.length > 1) seg.push(tramo);
  var svg = '<svg class="pz-graf" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<rect x="0" y="' + py(max).toFixed(1) + '" width="' + W + '" height="' + (py(min) - py(max)).toFixed(1) + '" class="pz-banda"/>' +
    '<line x1="0" x2="' + W + '" y1="' + py(max).toFixed(1) + '" y2="' + py(max).toFixed(1) + '" class="pz-lim"/><line x1="0" x2="' + W + '" y1="' + py(min).toFixed(1) + '" y2="' + py(min).toFixed(1) + '" class="pz-lim"/>' +
    seg.map(function(t){ return '<polyline points="' + t.join(' ') + '" class="pz-linea"/>'; }).join('') +
    dias.map(function(d, k){ return d.l ? '<circle cx="' + px(k).toFixed(1) + '" cy="' + py(Number(d.l.temp)).toFixed(1) + '" r="3.6" class="' + (enRango(d.l.temp) ? 'ok' : 'mal') + '"/>' : ''; }).join('') + '</svg>';
  var icoOk = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.6"/></svg>';
  var icoMal = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>';
  var icoSin = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.5 12h7"/></svg>';
  var est = lh ? (enRango(lh.temp) ? 'ok' : 'mal') : 'sin';
  return '<section class="me-card pz" data-poza-vivo data-tip="Poza de curado en vivo">' +
    '<div class="pz-cab"><span>Poza de curado</span><em>' + min + '–' + max + ' °C</em></div>' +
    '<div class="pz-hoy"><span class="pz-ico ' + est + '">' + svgIco(ICO.thermo) + '</span><b class="' + est + '">' + (lh ? fmt(Number(lh.temp), 1) : '—') + '<small>°C</small></b>' +
      '<span class="pz-est"><b class="' + est + '">' + (lh ? (enRango(lh.temp) ? 'En rango' : 'Fuera de rango') : 'Sin lectura') + '</b><small>' + (lh ? 'Hoy ' + esc(lh.hora || '') : 'Hoy') + '</small></span></div>' +
    svg +
    '<div class="pz-dias">' + dias.map(function(d){
      var dt = new Date(d.iso + 'T00:00:00'), e = d.l ? (enRango(d.l.temp) ? 'ok' : 'mal') : 'sin';
      return '<span class="pz-dia ' + e + (d.iso === hoy ? ' hoy' : '') + '"><small>' + (d.iso === hoy ? 'Hoy' : DIAS_SEMANA_CORTOS[(dt.getDay() + 6) % 7]) + '</small>' +
        (e === 'ok' ? icoOk : e === 'mal' ? icoMal : icoSin) + '<b>' + (d.l ? fmt(Number(d.l.temp), 1) + '°' : '—') + '</b></span>';
    }).join('') + '</div></section>';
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
  var acts = actividadesInicio(lunes), dis = disenosSemana(lunes), proys = proyectosSemana(lunes);
  var rots = roturasSemana(lunes);
  var hechas = acts.filter(actividadHecha).length;
  var lh = lecturaDelDia(hoy);
  var h = new Date().getHours(), d = new Date();
  var saludo = (h < 12 ? 'Buenos días' : (h < 19 ? 'Buenas tardes' : 'Buenas noches')) + ', ' + (usuarioActual.nombre || usuarioActual.usuario).split(' ')[0];
  var fecha = DIA_NOMBRES[d.getDay()].charAt(0).toUpperCase() + DIA_NOMBRES[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + MES_NOMBRES[d.getMonth()].toLowerCase() + ' ' + d.getFullYear();
  var tabsHtml = '<div class="me-tabs">' + [['act', 'Actividades', acts.length], ['dis', 'Diseños de la semana', dis.length], ['proy', 'Proyectos', proys.length]].map(function(t){
      return '<button class="' + (msTab === t[0] ? 'activo' : '') + '" data-ms-tab="' + t[0] + '">' + t[1] + '<b>' + t[2] + '</b></button>'; }).join('') +
    '<span class="me-esp"></span>' + verTodoBtn(msTab, msTab === 'act' ? acts.length : msTab === 'dis' ? dis.length : proys.length) + '</div>';
  var cuerpoTab = msTab === 'act' ? (acts.length ? '<ul class="ms-lista">' + acts.slice(0, MS_MAX).map(filaActividadMs).join('') + '</ul>' : '<div class="me-vacio">Sin actividades esta semana</div>')
    : msTab === 'dis' ? (dis.length ? '<ul class="ms-chips">' + dis.slice(0, 8).map(function(x){ return '<li><button class="ms-chip" data-ms-acc="flujo" data-codigo="' + esc(x.codigo) + '">' + semaforoDotHtml(semaforoChecklist(x)) + esc(diseñoTitulo(x)) + '</button></li>'; }).join('') + '</ul>' : '<div class="me-vacio">Sin diseños esta semana</div>')
    : (proys.length ? '<ul class="ms-chips">' + proys.slice(0, 8).map(function(p){ return '<li><button class="ms-chip" data-ms-proy="' + esc(p.nombre) + '"><b>' + esc(p.nombre) + '</b><span class="ms-pct">' + p.avance + '%</span></button></li>'; }).join('') + '</ul>' : '<div class="me-vacio">Sin proyectos esta semana</div>');
  var total = rHoy.length + rAtr.length + dCont.length;
  var pozaTono = lh ? (enRango(lh.temp) ? 'verde' : 'rojo') : 'ambar';
  cont.innerHTML = '<div class="me2">' +
    '<div class="me-main">' +
      '<section class="me-hero"><div class="me-hero-t"><h2>' + esc(saludo) + '</h2>' +
        '<div class="me-hero-chips"><span>' + svgIco(ICO.calendario) + esc(fecha) + '</span></div></div>' + meIlustracion(lh) + '</section>' +
      '<div class="me-kpis">' +
        meKpi('roturas', 'celeste', 'Roturas hoy', rHoy.length, '', {t:rots.length + ' esta semana'}) +
        meKpi('tnc', rAtr.length ? 'rojo' : 'gris', 'Atrasadas', rAtr.length, '', {t:rAtr.length ? 'por registrar' : 'al día', tono:rAtr.length ? 'rojo' : 'verde'}) +
        meKpi('disenos', 'verde', 'Diseños abiertos', dCont.length, '', {t:dis.length + ' elaborados en la semana'}) +
        meKpi('actividades', 'indigo', 'Actividades', hechas, '/ ' + acts.length, {t:(acts.length ? Math.round(hechas / acts.length * 100) : 0) + '% completado', tono:acts.length && hechas === acts.length ? 'verde' : ''}) +
        meKpi('proyectos', 'ambar', 'Proyectos activos', proys.length, '', {t:'con trabajo esta semana'}) +
      '</div>' +
      '<div class="me-fila2">' +
        '<section class="me-card me-hoy"><div class="me-card-cab"><h3>' + (esEquipo() ? 'Pendientes del equipo' : 'Lo mío') + '</h3><span class="me-sub">' + total + ' por atender</span></div>' +
          (total ? meSeccion('Hoy', rHoy.length, 'celeste', rHoy.map(meFilaRotura), 'hoy') + meSeccion('Atrasadas', rAtr.length, 'rojo', rAtr.map(meFilaRotura), 'atr') + meSeccion('Diseños por continuar', dCont.length, 'gris', dCont.map(meFilaDiseno), 'dis')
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
      mePozaClima() +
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

/* ================= POZA EN VIVO: gráfica que corre con la hora, probetas que siguen curando ================= */
if(typeof Chart !== 'undefined'){ Chart.defaults.font.family = 'Arial, Helvetica, sans-serif'; }
var pvRango = 7, pvChart = null, pvReloj = null, pvFirma = '';
function pvTs(l){ return new Date(l.fecha + 'T' + (l.hora || '12:00') + ':00').getTime(); }
function pvLecturas(){
  var desde = Date.now() - pvRango * 864e5;
  return lecturasPoza.filter(function(l){ return !l.anulada && isFinite(Number(l.temp)) && pvTs(l) >= desde; }).sort(function(a, b){ return pvTs(a) - pvTs(b); });
}
function pvUltima(){ return lecturasPoza.filter(function(l){ return !l.anulada; }).sort(function(a, b){ return pvTs(b) - pvTs(a); })[0] || null; }
function pvProbetas(){
  var hoy = todayISO(), por = {};
  roturaCargas.forEach(function(c){
    if(c.anulada || !c.codigo || c.estado !== 'pendiente' || !c.fechaElaboracion || c.fechaElaboracion > hoy) return;
    var p = por[c.codigo] || (por[c.codigo] = {codigo:c.codigo, proyecto:c.proyecto || '', elab:c.fechaElaboracion, prox:c.fechaEnsayo, edad:c.dia});
    if(c.fechaEnsayo && (!p.prox || c.fechaEnsayo < p.prox)){ p.prox = c.fechaEnsayo; p.edad = c.dia; }
  });
  return Object.keys(por).map(function(k){ return por[k]; }).sort(function(a, b){ return (a.prox || '').localeCompare(b.prox || ''); });
}
function pvHace(ts){
  var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if(m < 60) return 'hace ' + m + ' min';
  var h = Math.round(m / 60);
  return h < 48 ? 'hace ' + h + ' h' : 'hace ' + Math.round(h / 24) + ' días';
}
function abrirPozaVivo(){
  if(!document.getElementById('poza-vivo')){
    document.body.insertAdjacentHTML('beforeend', '<div id="poza-vivo" class="sid-modal"><div class="modal-card wide pv-card"><div class="modal-header"><h3>Poza de curado <span class="pv-vivo"><i></i>En vivo</span></h3><span class="pv-reloj" id="pv-reloj"></span><button class="modal-close" data-close="poza-vivo">×</button></div><div class="modal-body" id="pv-cuerpo"></div></div></div>');
    document.getElementById('poza-vivo').addEventListener('click', function(e){
      var r = e.target.closest('[data-pv-rango]');
      if(r){ pvRango = Number(r.dataset.pvRango); renderPozaVivo(); return; }
      if(e.target.closest('[data-pv="registrar"]')){ abrirRegistroPoza(); return; }
      if(e.target.closest('[data-pv="excel"]')){ pozaRango = Math.max(pvRango, 7); exportarPoza(); return; }
      if(e.target.closest('[data-pv="auditoria"]')){ cerrarModal('poza-vivo'); irAuditoriaPoza(); return; }
    });
  }
  renderPozaVivo();
  abrirModal('poza-vivo');
  clearInterval(pvReloj);
  pvReloj = setInterval(tickPozaVivo, 1000);
  tickPozaVivo();
}
function irAuditoriaPoza(){
  var t = HUBS.map(function(h){ return h.tabs; }).reduce(function(a, b){ return a.concat(b); }, []).filter(function(x){ return x.p === 'historial'; })[0];
  if(t) irATab(t);
  setTimeout(function(){ var s = document.getElementById('his-entidad'); if(s){ if(!Array.prototype.some.call(s.options, function(o){ return o.value === 'Poza de curado'; })) s.insertAdjacentHTML('beforeend', '<option>Poza de curado</option>'); s.value = 'Poza de curado'; s.dispatchEvent(new Event('change')); } }, 150);
}
function renderPozaVivo(){
  var min = Number(Lab.configNum('poza_min')), max = Number(Lab.configNum('poza_max'));
  var ul = pvUltima(), est = ul ? (enRango(ul.temp) ? 'ok' : 'mal') : 'sin';
  var lect = pvLecturas(), temps = lect.map(function(l){ return Number(l.temp); });
  var fuera = lect.filter(function(l){ return !enRango(l.temp); }).length;
  var prob = pvProbetas(), hoy = todayISO();
  document.getElementById('pv-cuerpo').innerHTML =
    '<div class="pv-top">' +
      '<div class="pv-ahora"><span class="pz-ico ' + est + '">' + svgIco(ICO.thermo) + '</span><b class="' + est + '">' + (ul ? fmt(Number(ul.temp), 1) : '—') + '<small>°C</small></b>' +
        '<span class="pv-est"><b class="' + est + '">' + (ul ? (enRango(ul.temp) ? 'En rango' : 'Fuera de rango') : 'Sin lecturas') + '</b><small id="pv-hace">' + (ul ? 'Última lectura ' + pvHace(pvTs(ul)) : '') + '</small></span></div>' +
      '<div class="pv-kpis"><span><small>Rango</small><b>' + min + '–' + max + ' °C</b></span>' +
        (temps.length ? '<span><small>Mín</small><b>' + fmt(Math.min.apply(null, temps), 1) + '°</b></span><span><small>Máx</small><b>' + fmt(Math.max.apply(null, temps), 1) + '°</b></span><span><small>Promedio</small><b>' + fmt(promedio(temps), 1) + '°</b></span>' : '') +
        '<span class="' + (fuera ? 'mal' : '') + '"><small>Fuera de rango</small><b>' + fuera + '</b></span></div>' +
      '<div class="pv-acc"><button class="eh-btn eh-pri" data-pv="registrar" data-perm="resultados:registrar">' + svgIco(ICO.mas) + '<span>Registrar lectura</span></button>' +
        '<button class="eh-btn eh-sec" data-pv="auditoria">' + svgIco(ICO.traza) + '<span>Auditoría</span></button>' +
        '<button class="eh-btn eh-sec" data-pv="excel" data-perm="datos:exportar">' + svgIco(ICO.excel) + '<span>Excel</span></button></div>' +
    '</div>' +
    '<div class="pv-graf-cab"><b>Temperatura del agua</b><div class="eh-seg">' + [[1, '24 h'], [7, '7 días'], [30, '30 días']].map(function(r){ return '<button class="eh-btn' + (pvRango === r[0] ? ' activo' : '') + '" data-pv-rango="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div></div>' +
    '<div class="pv-graf"><canvas id="pv-chart"></canvas></div>' +
    '<div class="pv-prob-cab"><b>Probetas en la poza</b><em>' + prob.length + '</em></div>' +
    (prob.length ? '<div class="pv-prob">' + prob.map(function(p){
      var dias = difDias(p.elab, hoy), atr = p.prox && p.prox < hoy;
      return '<div class="pv-pb' + (atr ? ' atr' : '') + '"><b class="mono">' + esc(p.codigo) + '</b><small>' + esc(p.proyecto || '—') + '</small>' +
        '<span><i>' + dias + ' d en poza</i><i class="' + (atr ? 'r' : '') + '">' + (p.prox ? (p.edad ? p.edad + ' d · ' : '') + isoToDMY(p.prox).slice(0, 5) : '—') + '</i></span></div>';
    }).join('') + '</div>' : '<div class="me-vacio">Sin probetas curando</div>');
  pvFirma = JSON.stringify(lecturasPoza.map(function(l){ return l.id + (l.anulada ? 'x' : ''); }));
  dibujarPozaVivo(lect, min, max);
}
function dibujarPozaVivo(lect, min, max){
  if(pvChart){ pvChart.destroy(); pvChart = null; }
  if(typeof Chart === 'undefined') return;
  var ahora = Date.now(), desde = ahora - pvRango * 864e5;
  var temps = lect.map(function(l){ return Number(l.temp); });
  var lo = Math.floor(Math.min.apply(null, temps.concat([min - 2]))), hi = Math.ceil(Math.max.apply(null, temps.concat([max + 2])));
  var col = function(l){ return enRango(l.temp) ? '#3f9d36' : '#d64545'; };
  var banda = {id:'pvBanda', beforeDatasetsDraw:function(ch){
    var a = ch.chartArea, y = ch.scales.y, x = ch.scales.x, g = ch.ctx;
    g.save();
    g.fillStyle = 'rgba(63,157,54,.10)'; g.fillRect(a.left, y.getPixelForValue(max), a.right - a.left, y.getPixelForValue(min) - y.getPixelForValue(max));
    g.strokeStyle = 'rgba(63,157,54,.55)'; g.setLineDash([4, 4]); g.lineWidth = 1;
    [min, max].forEach(function(v){ var py = y.getPixelForValue(v); g.beginPath(); g.moveTo(a.left, py); g.lineTo(a.right, py); g.stroke(); });
    g.setLineDash([]);
    var nx = x.getPixelForValue(Date.now());
    if(nx >= a.left && nx <= a.right){
      g.strokeStyle = 'rgba(10,143,191,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(nx, a.top); g.lineTo(nx, a.bottom); g.stroke();
      g.fillStyle = '#0a8fbf'; g.font = 'bold 10px Arial'; g.textAlign = 'right'; g.fillText('Ahora', nx - 4, a.top + 10);
    }
    g.restore();
  }};
  pvChart = new Chart(document.getElementById('pv-chart'), {
    type:'line',
    data:{datasets:[{label:'Poza', data:lect.map(function(l){ return {x:pvTs(l), y:Number(l.temp), l:l}; }),
      borderColor:'#0a8fbf', borderWidth:2, tension:0, pointRadius:5, pointHoverRadius:7,
      pointBackgroundColor:lect.map(col), pointBorderColor:'#fff', pointBorderWidth:1.5,
      segment:{borderColor:function(c){ var a = c.p0.raw, b = c.p1.raw; return (!enRango(a.y) || !enRango(b.y)) ? '#d64545' : '#0a8fbf'; }}}]},
    options:{responsive:true, maintainAspectRatio:false, animation:{duration:500},
      onClick:function(ev, els){ if(els.length){ var l = lect[els[0].index]; if(l && can('resultados:registrar')) anularLecturaPoza(l.id); } },
      plugins:{legend:{display:false}, tooltip:{displayColors:false, callbacks:{
        title:function(it){ var l = it[0].raw.l; return isoToDMY(l.fecha) + ' ' + (l.hora || ''); },
        label:function(c){ var l = c.raw.l; return l.temp + ' °C · ' + (enRango(l.temp) ? 'en rango' : 'fuera de rango'); },
        footer:function(){ return can('resultados:registrar') ? 'Clic para anular' : ''; }}}},
      scales:{x:{type:'linear', min:desde, max:ahora + pvRango * 864e5 * 0.03, grid:{color:'rgba(120,140,150,.12)'},
          ticks:{maxTicksLimit:pvRango === 1 ? 8 : 8, callback:function(v){ var d = new Date(v); return pvRango === 1 ? (('0' + d.getHours()).slice(-2) + ':00') : (('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2)); }}},
        y:{min:lo, max:hi, grid:{color:'rgba(120,140,150,.12)'}, ticks:{callback:function(v){ return v + ' °C'; }}}}},
    plugins:[banda]
  });
}
function tickPozaVivo(){
  var m = document.getElementById('poza-vivo');
  if(!m || !m.classList.contains('show')){ clearInterval(pvReloj); if(pvChart){ pvChart.destroy(); pvChart = null; } return; }
  var d = new Date();
  var r = document.getElementById('pv-reloj'); if(r) r.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
  var firma = JSON.stringify(lecturasPoza.map(function(l){ return l.id + (l.anulada ? 'x' : ''); }));
  if(firma !== pvFirma){ renderPozaVivo(); return; }
  if(d.getSeconds() % 5 === 0 && pvChart){
    pvChart.options.scales.x.max = Date.now() + pvRango * 864e5 * 0.03;
    pvChart.options.scales.x.min = Date.now() - pvRango * 864e5;
    pvChart.update('none');
    var ul = pvUltima(), h = document.getElementById('pv-hace'); if(ul && h) h.textContent = 'Última lectura ' + pvHace(pvTs(ul));
  }
}
document.addEventListener('click', function(e){
  if(e.target.closest('[data-poza-vivo]')){ e.stopPropagation(); abrirPozaVivo(); }
}, true);
