/* Sistema I+D — Recursos › Equipos (17025, 6.4) e Insumos (6.6), de solo lectura desde el inventario */
'use strict';

var eqVista = 'equipos';
var eqFiltro = {q:'', lab:'', estado:''};
var eqCargando = false;

function eqEstado(e){
  if(!e.vigente) return {k:'no', l:e.motivo || 'No vigente'};
  if(e.vence){
    var dias = Math.round((new Date(e.vence + 'T00:00:00') - new Date(todayISO() + 'T00:00:00')) / DAY);
    if(dias <= 30) return {k:'pronto', l:'Vence en ' + dias + ' d'};
  }
  return {k:'ok', l:e.vence ? 'Vigente' : (e.motivo || 'Vigente')};
}
function mostrarVistaEquipos(v){ eqVista = v; eqFiltro.estado = ''; renderEquipos(); }
function eqKpi(n, l, cls, est){ return '<button class="eq-kpi ' + (cls || '') + (eqFiltro.estado === est ? ' activo' : '') + '" data-eq-estado="' + (est || '') + '"><b>' + n + '</b><span>' + l + '</span></button>'; }
function renderEquipos(){
  var root = document.getElementById('eq-root');
  if(!root) return;
  if(!Inventario.conectado()){
    if(!eqCargando && Nube.activa()){
      eqCargando = true;
      root.innerHTML = '<div class="tc-vacio"><b>Cargando inventario…</b></div>';
      Inventario.cargar(true).then(function(){ eqCargando = false; renderEquipos(); });
      return;
    }
    root.innerHTML = '<div class="tc-vacio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><b>Inventario sin conexión</b></div>';
    return;
  }
  var esEq = eqVista === 'equipos';
  var todos = esEq ? Inventario.equipos() : Inventario.materiales();
  var labs = {}; todos.forEach(function(x){ if(x.laboratorio) labs[x.laboratorio] = true; });
  var q = eqFiltro.q.trim().toLowerCase();
  var base = todos.filter(function(x){
    if(eqFiltro.lab && x.laboratorio !== eqFiltro.lab) return false;
    if(q && ((x.codigo || '') + ' ' + (x.nombre || '') + ' ' + (x.marca || '') + ' ' + (x.modelo || '') + ' ' + (x.tipo || '')).toLowerCase().indexOf(q) === -1) return false;
    return true;
  });
  var kpis, filas, cab;
  if(esEq){
    var cuenta = {ok:0, pronto:0, no:0};
    base.forEach(function(e){ cuenta[eqEstado(e).k]++; });
    kpis = eqKpi(base.length, 'Equipos', 'neutro', '') + eqKpi(cuenta.ok, 'Vigentes', 'ok', 'ok') + eqKpi(cuenta.pronto, 'Vencen en 30 días', 'pronto', 'pronto') + eqKpi(cuenta.no, 'No vigentes', 'no', 'no');
    var vis = base.filter(function(e){ return !eqFiltro.estado || eqEstado(e).k === eqFiltro.estado; });
    cab = '<tr><th>Código</th><th>Equipo</th><th>Laboratorio</th><th>Marca · modelo</th><th>Última calibración</th><th>Vence</th><th>Estado</th></tr>';
    filas = vis.map(function(e){
      var st = eqEstado(e);
      return '<tr><td><b class="mono">' + esc(e.codigo || '') + '</b></td><td>' + esc(e.nombre || '') + (e.categoria ? '<small class="eq-sub">' + esc(e.categoria) + '</small>' : '') + '</td><td>' + esc(e.laboratorio || '') + '</td>' +
        '<td>' + esc([e.marca, e.modelo].filter(Boolean).join(' · ')) + '</td><td>' + (e.ultima_calibracion ? isoToDMY(e.ultima_calibracion) : '—') + '</td><td>' + (e.vence ? isoToDMY(e.vence) : '—') + '</td>' +
        '<td><span class="eq-est ' + st.k + '">' + esc(st.l) + '</span></td></tr>';
    }).join('');
  } else {
    var bajos = base.filter(function(m){ return m.bajo; }).length;
    kpis = eqKpi(base.length, 'Insumos', 'neutro', '') + eqKpi(base.length - bajos, 'Con stock', 'ok', 'ok') + eqKpi(bajos, 'Stock bajo', 'no', 'no');
    var visM = base.filter(function(m){ return !eqFiltro.estado || (eqFiltro.estado === 'no' ? m.bajo : !m.bajo); });
    cab = '<tr><th>Código</th><th>Insumo</th><th>Tipo</th><th>Laboratorio</th><th class="num">Stock</th><th class="num">Mínimo</th><th>Estado</th></tr>';
    filas = visM.map(function(m){
      return '<tr><td><b class="mono">' + esc(m.codigo || '') + '</b></td><td>' + esc(m.nombre || '') + (m.marca ? '<small class="eq-sub">' + esc(m.marca) + '</small>' : '') + '</td><td>' + esc(m.tipo || '') + '</td><td>' + esc(m.laboratorio || '') + '</td>' +
        '<td class="num"><b>' + m.stock + '</b> ' + esc(m.unidad_medida || '') + '</td><td class="num">' + (m.cantidad_minima || '—') + '</td><td><span class="eq-est ' + (m.bajo ? 'no' : 'ok') + '">' + (m.bajo ? 'Stock bajo' : 'Disponible') + '</span></td></tr>';
    }).join('');
  }
  root.innerHTML = '<div class="eq-kpis">' + kpis + '</div>' +
    '<div class="tc-barra"><div class="tc-buscar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input type="search" id="eq-q" placeholder="Buscar" value="' + esc(eqFiltro.q) + '"></div>' +
      '<select id="eq-lab"><option value="">Todos los laboratorios</option>' + Object.keys(labs).sort().map(function(l){ return '<option' + (l === eqFiltro.lab ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>' +
      '<span class="tc-esp"></span><span class="eq-solo" data-tip="El inventario se administra en su propio sistema">Solo lectura</span></div>' +
    '<div class="card eq-tabla"><div class="table-scroll"><table class="data-table"><thead>' + cab + '</thead><tbody>' + (filas || '<tr><td colspan="7" class="nota-sm">Sin resultados</td></tr>') + '</tbody></table></div></div>';
  var inp = document.getElementById('eq-q');
  if(document.activeElement === document.body && eqFiltro.q) inp.focus();
}
document.addEventListener('click', function(e){
  var k = e.target.closest('[data-eq-estado]');
  if(k && k.closest('#panel-equipos')){ eqFiltro.estado = eqFiltro.estado === k.dataset.eqEstado ? '' : k.dataset.eqEstado; renderEquipos(); }
});
document.addEventListener('input', function(e){
  if(e.target.id !== 'eq-q') return;
  eqFiltro.q = e.target.value;
  var pos = e.target.selectionStart;
  renderEquipos();
  var n = document.getElementById('eq-q'); n.focus(); try{ n.setSelectionRange(pos, pos); }catch(x){}
});
document.addEventListener('change', function(e){ if(e.target.id === 'eq-lab'){ eqFiltro.lab = e.target.value; renderEquipos(); } });
PANEL_HOOKS.equipos = function(){ renderEquipos(); };
