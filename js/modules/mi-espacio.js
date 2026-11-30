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
  var lh = lecturaDelDia(hoy);
  var h = new Date().getHours(), d = new Date();
  var saludo = (h < 12 ? 'Buenos días' : (h < 19 ? 'Buenas tardes' : 'Buenas noches')) + ', ' + (usuarioActual.nombre || usuarioActual.usuario).split(' ')[0];
  var fecha = DIA_NOMBRES[d.getDay()].charAt(0).toUpperCase() + DIA_NOMBRES[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + MES_NOMBRES[d.getMonth()].toLowerCase();
  var tabsHtml = '<div class="me-tabs">' + [['act', 'Actividades', acts.length], ['dis', 'Diseños de la semana', dis.length], ['proy', 'Proyectos', proys.length]].map(function(t){
      return '<button class="' + (msTab === t[0] ? 'activo' : '') + '" data-ms-tab="' + t[0] + '">' + t[1] + '<b>' + t[2] + '</b></button>'; }).join('') +
    '<span class="me-esp"></span>' + verTodoBtn(msTab, msTab === 'act' ? acts.length : msTab === 'dis' ? dis.length : proys.length) + '</div>';
  var cuerpoTab = msTab === 'act' ? (acts.length ? '<ul class="ms-lista">' + acts.slice(0, MS_MAX).map(filaActividadMs).join('') + '</ul>' : '<div class="me-vacio">Sin actividades esta semana</div>')
    : msTab === 'dis' ? (dis.length ? '<ul class="ms-chips">' + dis.slice(0, 8).map(function(x){ return '<li><button class="ms-chip" data-ms-acc="flujo" data-codigo="' + esc(x.codigo) + '">' + semaforoDotHtml(semaforoChecklist(x)) + esc(diseñoTitulo(x)) + '</button></li>'; }).join('') + '</ul>' : '<div class="me-vacio">Sin diseños esta semana</div>')
    : (proys.length ? '<ul class="ms-chips">' + proys.slice(0, 8).map(function(p){ return '<li><button class="ms-chip" data-ms-proy="' + esc(p.nombre) + '"><b>' + esc(p.nombre) + '</b><span class="ms-pct">' + p.avance + '%</span></button></li>'; }).join('') + '</ul>' : '<div class="me-vacio">Sin proyectos esta semana</div>');
  var total = rHoy.length + rAtr.length + dCont.length;
  cont.innerHTML = '<div class="me">' +
    '<div class="me-hola"><div><h2>' + esc(saludo) + '</h2><span>' + fecha + ' · ' + (esEquipo() ? 'todo el equipo' : 'mi espacio') + '</span></div>' +
      '<div class="me-resumen">' +
        '<button class="me-k" data-ms-kpi="roturas"><b>' + rHoy.length + '</b><span>Roturas hoy</span></button>' +
        '<button class="me-k' + (rAtr.length ? ' rojo' : '') + '" data-ms-kpi="roturas"><b>' + rAtr.length + '</b><span>Atrasadas</span></button>' +
        '<button class="me-k" data-ms-kpi="disenos"><b>' + dCont.length + '</b><span>Diseños abiertos</span></button>' +
        '<button class="me-k ' + (lh ? (enRango(lh.temp) ? 'verde' : 'rojo') : 'ambar') + '" data-ms-kpi="poza"><b>' + (lh ? lh.temp + '°' : '—') + '</b><span>Poza hoy</span></button>' +
      '</div></div>' +
    '<div class="me-grid">' +
      '<section class="me-card me-hoy"><div class="me-card-cab"><h3>' + (esEquipo() ? 'Pendientes del equipo' : 'Lo mío') + '</h3><span class="me-sub">' + total + ' por atender</span></div>' +
        (total ? meSeccion('Hoy', rHoy.length, 'celeste', rHoy.map(meFilaRotura), 'hoy') + meSeccion('Atrasadas', rAtr.length, 'rojo', rAtr.map(meFilaRotura), 'atr') + meSeccion('Diseños por continuar', dCont.length, 'gris', dCont.map(meFilaDiseno), 'dis')
          : '<div class="me-vacio grande">' + svgIco(ICO.actividades) + '<b>Todo al día</b><span>No hay roturas ni diseños pendientes.</span></div>') + '</section>' +
      '<section class="me-card me-poza" data-ms-acc="poza"><div class="me-card-cab"><h3>Poza de curado</h3><span class="me-sub">' + Lab.configNum('poza_min') + '–' + Lab.configNum('poza_max') + ' °C</span></div>' +
        '<div class="me-poza-hoy"><span class="me-temp ' + (lh ? (enRango(lh.temp) ? 'ok' : 'mal') : 'sin') + '">' + (lh ? lh.temp + '<small>°C</small>' : '—') + '</span><span>' + (lh ? (enRango(lh.temp) ? 'En rango' : 'Fuera de rango') + ' · ' + esc(lh.hora || '') : 'Sin lectura hoy') + '</span></div>' +
        '<div class="me-poza-graf"><canvas id="poza-chart-mini"></canvas></div><span class="me-sub">Últimos 7 días</span></section>' +
      meSemanaHtml(lunes, acts, rots) +
      (esEquipo() ? meEquipoHtml() : '') +
      '<section class="me-card me-lst">' + tabsHtml + cuerpoTab + '</section>' +
    '</div></div>';
  dibujarPoza('poza-chart-mini', 7, false);
  if(typeof renderModbar === 'function' && panelActual === 'inicio') renderModbar();
};
document.addEventListener('click', function(e){
  var m = e.target.closest('[data-me-mas]');
  if(!m) return;
  msExpandido[m.dataset.meMas] = !msExpandido[m.dataset.meMas];
  renderMiSemana();
});
