/* Sistema I+D — Thermocrete: curvas de temperatura del concreto y tiempo de fragua por réplica.
   Se importa el archivo del equipo (CSV, TXT o Excel), se grafica la temperatura desde el contacto agua–cemento,
   se calcula la fragua por el método de fracciones (21 % y 42 % del alza térmica) o se marca a mano,
   y los tiempos pasan solos al Estado fresco de la réplica. */
'use strict';

var ensayosThermo = load('sid_thermocrete', []);
function saveThermo(){ save('sid_thermocrete', ensayosThermo); }
var tcSel = null;
var tcCmp = {};
var tcFiltro = {q:'', proy:''};
var tcModo = '';
var tcChart = null;
var tcImport = null;
var TC_FRAC = {ini:0.21, fin:0.42};
var TC_MAX_PUNTOS = 800;

function tcActivos(){ return ensayosThermo.filter(function(e){ return !e.anulada; }); }
function tcPorId(id){ return ensayosThermo.filter(function(e){ return e.id === id; })[0] || null; }
function siguienteCodigoThermo(){
  var anio = new Date().getFullYear(), max = 0;
  ensayosThermo.forEach(function(e){ var m = /^TC-(\d{4})-(\d+)$/.exec(e.id || ''); if(m && Number(m[1]) === anio) max = Math.max(max, Number(m[2])); });
  return 'TC-' + anio + '-' + String(max + 1).padStart(3, '0');
}
function hhmm(h){
  if(h == null || isNaN(h)) return '—';
  var m = Math.round(h * 60), neg = m < 0; m = Math.abs(m);
  return (neg ? '-' : '') + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

/* ---------- lectura del archivo ---------- */
function tcCeldaNum(v){
  if(typeof v === 'number') return v;
  var s = String(v == null ? '' : v).trim().replace(/\s/g, '');
  if(!s) return NaN;
  if(/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}
function tcUTC(y, mo, d, h, mi, se){ return Date.UTC(y, mo - 1, d, h || 0, mi || 0, se || 0); }
function tcAmPm(h, ap){ if(!ap) return h; ap = ap.toLowerCase().charAt(0); if(ap === 'p' && h < 12) return h + 12; if(ap === 'a' && h === 12) return 0; return h; }
/* Cada valor de tiempo se clasifica: fecha y hora (abs), hora del día (tod, en segundos) o número (num) */
function tcTiempo(v){
  if(v instanceof Date) return {abs:tcUTC(v.getFullYear(), v.getMonth() + 1, v.getDate(), v.getHours(), v.getMinutes(), v.getSeconds())};
  if(typeof v === 'number'){
    if(v > 20000 && v < 90000) return {abs:Math.round((v - 25569) * 86400000)};
    return {num:v};
  }
  var s = String(v == null ? '' : v).trim();
  if(!s) return null;
  var m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,]\d+)?\s*([ap]\.?\s?m\.?)?/i.exec(s);
  if(m){ var y = Number(m[3]); if(y < 100) y += 2000; return {abs:tcUTC(y, Number(m[2]), Number(m[1]), tcAmPm(Number(m[4]), m[7]), Number(m[5]), Number(m[6] || 0))}; }
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(s);
  if(m) return {abs:tcUTC(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0))};
  m = /^(\d{1,3}):(\d{2})(?::(\d{2}))?(?:[.,]\d+)?\s*([ap]\.?\s?m\.?)?$/i.exec(s);
  if(m) return {tod:tcAmPm(Number(m[1]), m[4]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0)};
  var n = tcCeldaNum(s);
  return isNaN(n) ? null : {num:n};
}
/* Columna con solo la fecha (la hora viene en otra columna) */
function tcSoloFecha(v){
  if(typeof v === 'number') return v > 20000 && v < 90000 && Math.floor(v) === v ? Math.round((v - 25569) * 86400000) : null;
  var s = String(v == null ? '' : v).trim();
  var m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/.exec(s);
  if(m){ var y = Number(m[3]); if(y < 100) y += 2000; return tcUTC(y, Number(m[2]), Number(m[1])); }
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  return m ? tcUTC(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}
function tcParseCsv(texto){
  var lineas = texto.replace(/\r/g, '').split('\n').filter(function(l){ return l.trim(); });
  var muestra = lineas.slice(0, 30).join('\n');
  var sep = [';', '\t', ','].map(function(c){ return [c, muestra.split(c).length]; }).sort(function(a,b){ return b[1] - a[1]; })[0][0];
  return lineas.map(function(l){
    var out = [], cur = '', q = false;
    for(var i = 0; i < l.length; i++){
      var ch = l.charAt(i);
      if(ch === '"'){ q = !q; continue; }
      if(ch === sep && !q){ out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    out.push(cur.trim());
    return out;
  });
}
/* Tabla del archivo: fila de encabezado y columnas */
function tcEstructura(filas){
  var esDato = function(f){ return f.filter(function(c){ return tcTiempo(c) !== null && String(c).trim() !== ''; }).length >= 2; };
  var ini = 0;
  while(ini < filas.length && !esDato(filas[ini])) ini++;
  var cab = ini > 0 ? filas[ini - 1] : [];
  var datos = filas.slice(ini).filter(esDato);
  var nCol = datos.reduce(function(m, f){ return Math.max(m, f.length); }, 0);
  var cols = [];
  for(var c = 0; c < nCol; c++){
    var vals = datos.map(function(f){ return f[c]; });
    var tipos = {abs:0, tod:0, num:0};
    vals.slice(0, 200).forEach(function(v){ var t = tcTiempo(v); if(t) tipos[t.abs != null ? 'abs' : t.tod != null ? 'tod' : 'num']++; });
    var nums = vals.map(tcCeldaNum).filter(function(x){ return !isNaN(x); });
    var nombre = String(cab[c] == null || cab[c] === '' ? 'Columna ' + (c + 1) : cab[c]).trim();
    var fraccion = nums.length && nums.every(function(x){ return x >= 0 && x < 1; }) && typeof vals[0] === 'number';
    var muestra = vals.slice(0, 200).filter(function(v){ return String(v).trim() !== ''; });
    var soloFecha = muestra.length && muestra.filter(function(v){ return tcSoloFecha(v) !== null; }).length >= muestra.length * 0.8;
    cols.push({i:c, nombre:nombre, tipos:tipos, fraccion:fraccion, soloFecha:soloFecha, min:nums.length ? Math.min.apply(null, nums) : null, max:nums.length ? Math.max.apply(null, nums) : null, n:nums.length});
  }
  var fechaCol = cols.filter(function(k){ return k.soloFecha; })[0];
  var puntaje = function(k){
    if(k.soloFecha) return -1;
    var tot = k.tipos.abs + k.tipos.tod + k.tipos.num || 1;
    if(k.tipos.abs / tot > 0.6) return 4;
    if(k.tipos.tod / tot > 0.6 || k.fraccion) return 3;
    return /tiempo|time|hora|min|seg/i.test(k.nombre) ? 2 : 0;
  };
  var tiempo = cols.slice().sort(function(a,b){ return puntaje(b) - puntaje(a) || a.i - b.i; })[0];
  var temps = cols.filter(function(k){ return k !== tiempo && !k.soloFecha && k.n && k.min > -20 && k.max < 120 && !/^(n[°º.]?|nro\.?|item|#|id|n[uú]mero)$/i.test(k.nombre.trim()); });
  return {filas:datos, cols:cols, tiempo:tiempo ? tiempo.i : 0, fechaCol:fechaCol ? fechaCol.i : null, temps:temps.map(function(k){ return k.i; })};
}
function tcLeerArchivo(file){
  return new Promise(function(ok, mal){
    var fr = new FileReader();
    var excel = /\.xlsx?$/i.test(file.name);
    fr.onerror = function(){ mal(new Error('No se pudo leer el archivo')); };
    fr.onload = function(){
      try{
        if(excel){
          if(typeof XLSX === 'undefined') throw new Error('No se pudo cargar la librería de Excel');
          var wb = XLSX.read(new Uint8Array(fr.result), {type:'array'});
          var hoja = wb.Sheets[wb.SheetNames[0]];
          ok(XLSX.utils.sheet_to_json(hoja, {header:1, raw:true, defval:''}));
        } else ok(tcParseCsv(String(fr.result)));
      } catch(e){ mal(e); }
    };
    if(excel) fr.readAsArrayBuffer(file); else fr.readAsText(file);
  });
}

/* ---------- serie y cálculo ---------- */
/* Horas desde el contacto agua–cemento para cada lectura */
function tcSerie(est, colT, colTemp, contactoMs, unidad, offsetMin){
  var col = est.cols[colT];
  var factor = {s:1 / 3600, min:1 / 60, h:1}[unidad || 'min'];
  var pts = [], dia = 0, prevTod = null, base = null;
  est.filas.forEach(function(f){
    var temp = tcCeldaNum(f[colTemp]);
    if(isNaN(temp)) return;
    var t = col.fraccion && typeof f[colT] === 'number' ? {tod:f[colT] * 86400} : tcTiempo(f[colT]);
    if(!t) return;
    if(t.tod != null && est.fechaCol != null && est.fechaCol !== colT){ var fd = tcSoloFecha(f[est.fechaCol]); if(fd !== null) t = {abs:fd + Math.round(t.tod * 1000)}; }
    var h;
    if(t.abs != null) h = (t.abs - contactoMs) / 3600000;
    else if(t.tod != null){
      if(prevTod !== null && t.tod < prevTod - 3600) dia++;
      prevTod = t.tod;
      if(base === null){
        var c = new Date(contactoMs);
        base = Date.UTC(c.getUTCFullYear(), c.getUTCMonth(), c.getUTCDate());
        if(base + t.tod * 1000 < contactoMs - 3600000) base += 86400000;
      }
      h = (base + dia * 86400000 + t.tod * 1000 - contactoMs) / 3600000;
    }
    else h = t.num * factor + (offsetMin || 0) / 60;
    pts.push([h, temp]);
  });
  pts.sort(function(a,b){ return a[0] - b[0]; });
  return tcReducir(pts);
}
function tcReducir(pts){
  if(pts.length <= TC_MAX_PUNTOS) return pts.map(function(p){ return [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 100) / 100]; });
  var paso = pts.length / TC_MAX_PUNTOS, out = [];
  for(var i = 0; i < TC_MAX_PUNTOS; i++){
    var a = Math.floor(i * paso), b = Math.max(a + 1, Math.floor((i + 1) * paso));
    var tramo = pts.slice(a, b);
    var h = tramo.reduce(function(s, p){ return s + p[0]; }, 0) / tramo.length;
    var t = tramo.reduce(function(s, p){ return s + p[1]; }, 0) / tramo.length;
    out.push([Math.round(h * 1000) / 1000, Math.round(t * 100) / 100]);
  }
  return out;
}
/* Método de fracciones: base = mínimo antes del pico; FI y FF al 21 % y 42 % del alza */
function tcCalcular(pts){
  if(!pts || pts.length < 5) return null;
  var w = 2, sm = pts.map(function(p, i){
    var a = Math.max(0, i - w), b = Math.min(pts.length - 1, i + w), s = 0;
    for(var k = a; k <= b; k++) s += pts[k][1];
    return s / (b - a + 1);
  });
  var iMax = 0;
  sm.forEach(function(v, i){ if(pts[i][0] >= 0 && v > sm[iMax]) iMax = i; });
  var iMin = 0;
  for(var i = 0; i <= iMax; i++) if(pts[i][0] >= 0 && sm[i] <= sm[iMin]) iMin = i;
  var tmin = sm[iMin], tmax = sm[iMax], dT = tmax - tmin;
  var r = {tmin:Math.round(tmin * 10) / 10, tmax:Math.round(tmax * 10) / 10, hmax:pts[iMax][0], dt:Math.round(dT * 10) / 10, hmin:pts[iMin][0], ini:null, fin:null};
  if(dT < 0.5) return r;
  var cruce = function(frac){
    var obj = tmin + frac * dT;
    for(var k = iMin + 1; k <= iMax; k++){
      if(sm[k] >= obj){
        var h0 = pts[k - 1][0], h1 = pts[k][0], v0 = sm[k - 1], v1 = sm[k];
        return v1 === v0 ? h1 : h0 + (obj - v0) / (v1 - v0) * (h1 - h0);
      }
    }
    return null;
  };
  r.ini = cruce(TC_FRAC.ini); r.fin = cruce(TC_FRAC.fin);
  return r;
}

/* ---------- Estado fresco ---------- */
function tcPasarAFresco(e){
  var d = disenoPorCodigo(e.diseno);
  if(!d || !e.fragua) return;
  var n = Math.max((d.replicaObjs || []).length, Number(d.replicas) || 1, e.rep + 1);
  if(!d.resultados || !Array.isArray(d.resultados.replicas)) d.resultados = {replicas:[]};
  while(d.resultados.replicas.length < n) d.resultados.replicas.push(emptyReplicaExtras());
  var r = d.resultados.replicas[e.rep];
  var antes = {thermoIni:r.thermoIni || '', thermoFin:r.thermoFin || ''};
  r.thermoIni = e.fragua.ini == null ? '' : hhmm(e.fragua.ini);
  r.thermoFin = e.fragua.fin == null ? '' : hhmm(e.fragua.fin);
  r.thermoRef = e.id;
  if(antes.thermoIni === r.thermoIni && antes.thermoFin === r.thermoFin) return;
  d.editedAt = Date.now();
  save('sid10_disenos', disenos);
  registrarHistorial('Registró', 'Thermocrete', d.codigo + ' R' + (e.rep + 1) + ' · FI ' + r.thermoIni + ' · FF ' + r.thermoFin, {proyecto:proyectoNombre(d.proyectoId), ref:e.id, antes:antes, despues:{thermoIni:r.thermoIni, thermoFin:r.thermoFin}});
  if(typeof refrescarTodoFlujo === 'function') refrescarTodoFlujo(d);
}

/* ---------- panel ---------- */
function tcProyectos(){
  var p = {};
  tcActivos().forEach(function(e){ if(e.proyecto) p[e.proyecto] = true; });
  return Object.keys(p).sort();
}
function tcFiltrados(){
  var q = tcFiltro.q.trim().toLowerCase();
  return tcActivos().filter(function(e){
    if(tcFiltro.proy && e.proyecto !== tcFiltro.proy) return false;
    if(q && (e.id + ' ' + e.diseno + ' ' + (e.titulo || '') + ' ' + (e.replicaCodigo || '')).toLowerCase().indexOf(q) === -1) return false;
    return true;
  }).sort(function(a,b){ return (b.contacto || '').localeCompare(a.contacto || '') || b.id.localeCompare(a.id); });
}
function tcItemHtml(e){
  var f = e.fragua || {};
  return '<div class="tc-item' + (tcSel === e.id ? ' activo' : '') + '" data-tc-ver="' + esc(e.id) + '">' +
    '<label class="tc-check" data-tip="Comparar"><input type="checkbox" data-tc-cmp="' + esc(e.id) + '"' + (tcCmp[e.id] ? ' checked' : '') + '><span></span></label>' +
    '<div class="tc-item-t"><b>' + esc(e.diseno) + ' · R' + (e.rep + 1) + '</b><span>' + esc(e.id) + ' · ' + (e.contacto ? isoToDMY(e.contacto.slice(0, 10)).slice(0, 5) : '') + '</span></div>' +
    '<div class="tc-item-f"><span><i>FI</i>' + hhmm(f.ini) + '</span><span><i>FF</i>' + hhmm(f.fin) + '</span></div></div>';
}
function renderThermocrete(){
  var root = document.getElementById('tc-root');
  if(!root) return;
  var lista = tcFiltrados();
  if(tcSel && !tcPorId(tcSel)) tcSel = null;
  if(!tcSel && lista.length) tcSel = lista[0].id;
  var nCmp = Object.keys(tcCmp).filter(function(k){ return tcCmp[k] && tcPorId(k); }).length;
  var proys = tcProyectos();
  root.innerHTML =
    '<div class="tc-barra">' +
      '<div class="tc-buscar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input type="search" id="tc-q" placeholder="Buscar" value="' + esc(tcFiltro.q) + '"></div>' +
      '<select id="tc-proy"><option value="">Todos los proyectos</option>' + proys.map(function(p){ return '<option' + (p === tcFiltro.proy ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
      '<span class="tc-esp"></span>' +
      '<button class="btn-add ghost" data-tc="comparar"' + (nCmp < 2 ? ' disabled' : '') + ' data-tip="Marca dos o más ensayos">Comparar' + (nCmp ? ' <b class="tc-n">' + nCmp + '</b>' : '') + '</button>' +
      '<button class="btn-add" data-tc="importar" data-perm="resultados:registrar">Importar ensayo</button>' +
    '</div>' +
    '<div class="tc-layout' + (lista.length ? '' : ' sin') + '">' +
      '<aside class="tc-lista">' + (lista.length ? lista.map(tcItemHtml).join('') : '<div class="tc-vacio-lista">Sin ensayos</div>') + '</aside>' +
      '<section class="tc-detalle" id="tc-detalle"></section>' +
      '<aside class="tc-linea" id="tc-linea"></aside>' +
    '</div>';
  if(typeof aplicarPermisos === 'function') aplicarPermisos();
  renderTcDetalle();
}
function tcKpi(etq, val, cls, tip){ return '<div class="tc-kpi ' + (cls || '') + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '><span>' + etq + '</span><b>' + val + '</b></div>'; }
/* Línea de tiempo: del contacto a la fragua final, con la hora real de cada momento */
function tcHoraReal(e, h){
  if(!e.contacto || h == null) return '';
  var d = new Date(tcMs(e.contacto) + h * 3600000).toISOString();
  return isoToDMY(d.slice(0, 10)).slice(0, 5) + ' · ' + d.slice(11, 16);
}
function tcLinea(e){
  var box = document.getElementById('tc-linea');
  if(!box) return;
  var f = e.fragua || {}, c = e.calc || {};
  var hitos = [{l:'Contacto agua–cemento', h:0, k:''}, {l:'Fragua inicial', h:f.ini, k:'fi'}, {l:'Fragua final', h:f.fin, k:'ff'}, {l:'Temperatura pico', h:c.hmax, k:'pico', x:c.tmax != null ? c.tmax + ' °C' : ''}]
    .filter(function(x){ return x.h != null; }).sort(function(a, b){ return a.h - b.h; });
  var fila = function(a, b){ return b ? '<dt>' + a + '</dt><dd>' + b + '</dd>' : ''; };
  box.innerHTML = '<h4>Línea de tiempo</h4><ol>' + hitos.map(function(x){
      return '<li class="' + x.k + '"><i></i><small>' + x.l + '</small><b>' + hhmm(x.h) + ' h' + (x.x ? ' · ' + x.x : '') + '</b><small>' + tcHoraReal(e, x.h) + '</small></li>';
    }).join('') + '</ol><hr><dl>' + fila('Ensayo', esc(e.id)) + fila('Equipo', esc(e.equipo || '')) + fila('Canal', esc(e.canal || '')) + fila('Lecturas', String(e.puntos.length)) +
    fila('Archivo', esc(e.archivo || '')) + fila('Registró', esc(nombreDe(e.registrado_por) || '')) +
    fila('Estado fresco', e.enFresco ? '<span class="ok">Copiado</span>' : 'Pendiente') + '</dl>';
}
function renderTcDetalle(){
  var box = document.getElementById('tc-detalle');
  if(!box) return;
  if(tcChart){ tcChart.destroy(); tcChart = null; }
  var e = tcSel ? tcPorId(tcSel) : null;
  if(!e){
    if(tcActivos().length){ box.innerHTML = '<div class="tc-vacio"><b>Ningún ensayo coincide con la búsqueda</b></div>'; return; }
    box.innerHTML = '<div class="tc-vacio"><div class="tc-suelta" id="tc-suelta">' +
      '<svg viewBox="0 0 400 130" fill="none" aria-hidden="true"><path d="M10 120H390" stroke="#d0e2eb" stroke-width="2"/><path d="M10 104C70 112 100 108 140 84S210 18 260 18s90 34 130 46V120H10z" fill="#d9f0fa"/><path d="M10 104C70 112 100 108 140 84S210 18 260 18s90 34 130 46" stroke="#2ba3d0" stroke-width="3.5" stroke-linecap="round"/><path d="M140 84V120" stroke="#4caf3e" stroke-width="2" stroke-dasharray="4 4"/><path d="M181 47V120" stroke="#0a8fbf" stroke-width="2" stroke-dasharray="4 4"/><circle cx="140" cy="84" r="6" fill="#4caf3e"/><circle cx="181" cy="47" r="6" fill="#0a8fbf"/></svg>' +
      '<b>Suelta aquí el archivo del equipo</b><small>CSV, TXT o Excel</small><button class="btn-add" data-tc="importar" data-perm="resultados:registrar">Importar ensayo</button></div></div>';
    if(typeof aplicarPermisos === 'function') aplicarPermisos();
    return;
  }
  var f = e.fragua || {}, c = e.calc || {};
  var puede = can('resultados:registrar');
  box.innerHTML =
    '<header class="tc-cab"><div><h3><span data-hc="diseno:' + esc(e.diseno) + '">' + esc(e.diseno) + '</span> · R' + (e.rep + 1) + '</h3><p>' + esc(e.titulo || '') + '</p></div>' +
      '<div class="tc-acc">' +
        (puede ? '<div class="view-toggle tc-marcar"><button class="view-toggle-btn' + (tcModo === 'ini' ? ' active' : '') + '" data-tc-modo="ini" data-tip="Clic en la curva para fijar la fragua inicial">Marcar FI</button><button class="view-toggle-btn' + (tcModo === 'fin' ? ' active' : '') + '" data-tc-modo="fin" data-tip="Clic en la curva para fijar la fragua final">Marcar FF</button></div>' +
          '<button class="btn-icon" data-tc="recalcular" data-tip="Recalcular por fracciones (21 % · 42 %)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></button>' : '') +
        '<button class="btn-icon" data-tc="excel" data-perm="datos:exportar" data-tip="Excel"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg></button>' +
        (puede ? '<button class="btn-icon danger" data-tc="anular" data-tip="Anular ensayo">×</button>' : '') +
      '</div></header>' +
    '<div class="tc-kpis">' +
      tcKpi('Fragua inicial', hhmm(f.ini), 'fi', f.metodo === 'manual' ? 'Marcada a mano' : 'Método de fracciones · 21 %') +
      tcKpi('Fragua final', hhmm(f.fin), 'ff', f.metodo === 'manual' ? 'Marcada a mano' : 'Método de fracciones · 42 %') +
      tcKpi('T° pico', c.tmax != null ? c.tmax + ' °C' : '—', '', c.hmax != null ? 'a las ' + hhmm(c.hmax) + ' h' : '') +
      tcKpi('Alza térmica', c.dt != null ? c.dt + ' °C' : '—', '', c.tmin != null ? 'desde ' + c.tmin + ' °C' : '') +
    '</div>' +
    '<div class="tc-grafica' + (tcModo ? ' marcando' : '') + '"><canvas id="tc-canvas"></canvas></div>';
  tcLinea(e);
  tcDibujar(e);
}
var tcMarcasPlugin = {
  id:'tcMarcas',
  afterDatasetsDraw:function(ch, args, opts){
    var x = ch.scales.x, y = ch.scales.y, a = ch.chartArea, ctx = ch.ctx;
    (opts.niveles || []).forEach(function(n){
      if(n.t == null) return;
      var py = y.getPixelForValue(n.t);
      ctx.save(); ctx.strokeStyle = 'rgba(100,116,139,.35)'; ctx.setLineDash([2, 4]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = '#94a3b8'; ctx.font = '500 10px Arial, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(n.l, a.right - 4, py - 4); ctx.restore();
    });
    (opts.marcas || []).forEach(function(m){
      if(m.h == null) return;
      var px = x.getPixelForValue(m.h);
      if(px < a.left || px > a.right) return;
      ctx.save(); ctx.strokeStyle = m.color; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke(); ctx.setLineDash([]);
      var txt = m.l + ' ' + hhmm(m.h);
      ctx.font = '600 11px Arial, sans-serif';
      var w = ctx.measureText(txt).width + 12;
      var bx = m.izq && px - w - 6 >= a.left ? px - w - 6 : Math.min(px + 6, a.right - w);
      ctx.fillStyle = m.color; ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(bx, a.top + 6 + (m.fila || 0) * 24, w, 20, 6); else ctx.rect(bx, a.top + 6 + (m.fila || 0) * 24, w, 20);
      ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(txt, bx + 6, a.top + 20 + (m.fila || 0) * 24);
      ctx.restore();
    });
  }
};
function tcDibujar(e){
  var el = document.getElementById('tc-canvas');
  if(!el || typeof Chart === 'undefined') return;
  var c = e.calc || {}, f = e.fragua || {};
  var datos = e.puntos.map(function(p){ return {x:p[0], y:p[1]}; });
  var niveles = c.dt >= 0.5 ? [{t:c.tmin + TC_FRAC.ini * c.dt, l:'21 %'}, {t:c.tmin + TC_FRAC.fin * c.dt, l:'42 %'}] : [];
  tcChart = new Chart(el, {
    type:'line',
    data:{datasets:[{label:'T° concreto', data:datos, borderColor:'#0a8fbf', borderWidth:2.2, pointRadius:0, pointHoverRadius:4, tension:.25, fill:'start',
      backgroundColor:function(ctx){ var ch = ctx.chart, a = ch.chartArea; if(!a) return 'rgba(10,143,191,.08)'; var g = ch.ctx.createLinearGradient(0, a.top, 0, a.bottom); g.addColorStop(0, 'rgba(10,143,191,.22)'); g.addColorStop(1, 'rgba(10,143,191,0)'); return g; }}]},
    options:{responsive:true, maintainAspectRatio:false, parsing:false, animation:{duration:300}, interaction:{mode:'nearest', axis:'x', intersect:false},
      plugins:{legend:{display:false}, tcMarcas:{niveles:niveles, marcas:[{h:f.ini, l:'FI', color:'#2f8a27', izq:true}, {h:f.fin, l:'FF', color:'#0b6f96', fila:1}]},
        tooltip:{callbacks:{title:function(it){ return hhmm(it[0].parsed.x) + ' h'; }, label:function(ctx){ return ctx.parsed.y + ' °C'; }}}},
      scales:{x:{type:'linear', title:{display:true, text:'Horas desde el contacto'}, ticks:{callback:function(v){ return hhmm(v); }, maxTicksLimit:12}},
        y:{title:{display:true, text:'°C'}, grace:'8%'}},
      onClick:function(evt, el2, ch){ if(!tcModo) return; tcFijarMarca(ch.scales.x.getValueForPixel(evt.x)); }},
    plugins:[tcMarcasPlugin]
  });
}
function tcFijarMarca(h){
  var e = tcPorId(tcSel);
  if(!e || !exigir('resultados:registrar')) return;
  var f = Object.assign({}, e.fragua || {});
  f[tcModo] = Math.round(h * 1000) / 1000;
  if(f.ini != null && f.fin != null && f.fin < f.ini){ toast('La fragua final no puede ser anterior a la inicial'); return; }
  f.metodo = 'manual';
  e.fragua = f; e.actualizado_por = yoId(); e.actualizado_en = new Date().toISOString();
  tcModo = tcModo === 'ini' && f.fin == null ? 'fin' : '';
  tcPasarAFresco(e); e.enFresco = true;
  saveThermo();
  renderTcDetalle();
  toast('Fragua actualizada');
}
function tcAnular(e){
  if(!exigir('resultados:registrar')) return;
  pedirMotivo('Anular el ensayo ' + e.id, '<p>' + esc(e.diseno) + ' · R' + (e.rep + 1) + '. Queda guardado con el motivo.</p>', function(m){
    e.anulada = true; e.motivo_anulacion = m; e.anulada_por = yoId(); e.anulada_en = new Date().toISOString();
    saveThermo();
    registrarHistorial('Anuló', 'Thermocrete', e.id + ' · ' + e.diseno + ' R' + (e.rep + 1), {ref:e.id, motivo:m, antes:{anulada:false}, despues:{anulada:true}});
    tcSel = null; toast('Ensayo anulado'); renderThermocrete();
  });
}
function tcExcel(e){
  if(!exigir('datos:exportar')) return;
  var f = e.fragua || {}, c = e.calc || {};
  var resumen = [['Ensayo', e.id], ['Diseño', e.diseno], ['Réplica', 'R' + (e.rep + 1)], ['Proyecto', e.proyecto || ''], ['Contacto agua–cemento', e.contacto ? isoToDMY(e.contacto.slice(0, 10)) + ' ' + e.contacto.slice(11, 16) : ''],
    ['Equipo', e.equipo || ''], ['Archivo', e.archivo || ''], ['Canal', e.canal || ''], ['Fragua inicial (h:mm)', hhmm(f.ini)], ['Fragua final (h:mm)', hhmm(f.fin)], ['Método', f.metodo === 'manual' ? 'Manual' : 'Fracciones 21 % / 42 %'],
    ['T° mínima (°C)', c.tmin], ['T° pico (°C)', c.tmax], ['Hora del pico (h:mm)', hhmm(c.hmax)], ['Alza térmica (°C)', c.dt]];
  var filas = [['Horas desde el contacto', 'h:mm', 'T° (°C)']].concat(e.puntos.map(function(p){ return [p[0], hhmm(p[0]), p[1]]; }));
  if(exportarExcel('Thermocrete ' + e.id + '.xlsx', [{nombre:'Resumen', filas:resumen}, {nombre:'Lecturas', filas:filas}])) registrarHistorial('Exportó', 'Thermocrete', e.id);
}
function tcComparar(){
  var sel = tcActivos().filter(function(e){ return tcCmp[e.id]; });
  if(sel.length < 2) return;
  abrirPantalla('Comparar curvas de Thermocrete',
    '<div class="tc-cmp"><div class="card tc-cmp-graf"><canvas id="tc-cmp-canvas"></canvas></div>' +
    '<div class="card"><table class="data-table"><thead><tr><th></th><th>Ensayo</th><th>Diseño</th><th>Réplica</th><th>F. inicial</th><th>F. final</th><th>T° pico</th><th>Alza</th></tr></thead><tbody>' +
      sel.map(function(e, i){ var f = e.fragua || {}, c = e.calc || {}; return '<tr><td><i class="tc-color" style="background:' + PALETA[i % PALETA.length] + '"></i></td><td>' + esc(e.id) + '</td><td>' + esc(e.diseno) + '</td><td>R' + (e.rep + 1) + '</td><td><b>' + hhmm(f.ini) + '</b></td><td><b>' + hhmm(f.fin) + '</b></td><td>' + (c.tmax != null ? c.tmax + ' °C' : '—') + '</td><td>' + (c.dt != null ? c.dt + ' °C' : '—') + '</td></tr>'; }).join('') +
    '</tbody></table></div></div>');
  setTimeout(function(){
    var el = document.getElementById('tc-cmp-canvas');
    if(!el) return;
    new Chart(el, {type:'line', data:{datasets:sel.map(function(e, i){ return {label:e.diseno + ' R' + (e.rep + 1), data:e.puntos.map(function(p){ return {x:p[0], y:p[1]}; }), borderColor:PALETA[i % PALETA.length], backgroundColor:PALETA[i % PALETA.length], borderWidth:2, pointRadius:0, tension:.25}; })},
      options:{responsive:true, maintainAspectRatio:false, parsing:false, interaction:{mode:'nearest', axis:'x', intersect:false},
        plugins:{legend:{position:'bottom'}, tooltip:{callbacks:{title:function(it){ return hhmm(it[0].parsed.x) + ' h'; }, label:function(ctx){ return ctx.dataset.label + ': ' + ctx.parsed.y + ' °C'; }}}},
        scales:{x:{type:'linear', title:{display:true, text:'Horas desde el contacto'}, ticks:{callback:function(v){ return hhmm(v); }}}, y:{title:{display:true, text:'°C'}}}}});
  }, 60);
}

/* ---------- importación ---------- */
function tcDisenosElegibles(){
  return disenos.filter(function(d){ return (d.replicaObjs || []).length || Number(d.replicas) > 0; })
    .sort(function(a,b){ return (b.fecha || '').localeCompare(a.fecha || '') || b.codigo.localeCompare(a.codigo); });
}
function tcReplicas(d){
  var reps = d.replicaObjs && d.replicaObjs.length ? d.replicaObjs : Array.apply(null, Array(Number(d.replicas) || 1)).map(function(x, i){ return {n:i + 1, nombre:'R' + (i + 1)}; });
  return reps.map(function(r, i){
    var res = ((d.resultados || {}).replicas || [])[i] || {};
    var el = r.elaboracion || {};
    var fecha = tcFechaIso(el.fecha) || tcFechaIso(d.fecha) || todayISO();
    var hora = res.contacto && /^\d{1,2}:\d{2}/.test(res.contacto) ? res.contacto.slice(0, 5) : (el.hora || '08:00');
    if(hora.length === 4) hora = '0' + hora;
    return {i:i, n:r.n || i + 1, codigo:r.codigo || '', contacto:fecha + 'T' + hora};
  });
}
function abrirImportarThermo(codigo){
  if(!exigir('resultados:registrar')) return;
  tcImport = {codigo:codigo || '', est:null, archivo:''};
  if(!document.getElementById('tc-modal')){
    document.body.insertAdjacentHTML('beforeend', '<div id="tc-modal" class="sid-modal"><div class="modal-card wide"><div class="modal-header"><h3>Importar ensayo de Thermocrete</h3><button class="modal-close" data-close="tc-modal">×</button></div><div class="modal-body" id="tc-modal-body"></div><div class="modal-actions"><button class="btn-add ghost" data-close="tc-modal">Cancelar</button><button class="btn-add" id="tc-guardar">Guardar</button></div></div></div>');
    var m = document.getElementById('tc-modal');
    m.addEventListener('change', tcImportCambio);
    document.getElementById('tc-guardar').addEventListener('click', tcGuardarImport);
  }
  renderImportThermo();
  abrirModal('tc-modal');
}
function renderImportThermo(){
  var st = tcImport, body = document.getElementById('tc-modal-body');
  var lista = tcDisenosElegibles();
  var d = st.codigo ? disenoPorCodigo(st.codigo) : null;
  var html = '<div class="tc-paso"><span class="tc-num">1</span><div class="tc-paso-c"><div class="form-grid tc-grid2">' +
      '<label class="tc-campo"><span>Diseño</span><select id="tc-diseno"><option value="">Elige el diseño</option>' + lista.map(function(x){ return '<option value="' + esc(x.codigo) + '"' + (x.codigo === st.codigo ? ' selected' : '') + '>' + esc(x.codigo + ' · ' + diseñoTitulo(x)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="tc-campo"><span>Equipo</span>' + campoEquipoHtml('tc-equipo', st.equipo || '') + '</label>' +
    '</div></div></div>' +
    '<div class="tc-paso"><span class="tc-num">2</span><div class="tc-paso-c"><label class="tc-archivo"><input type="file" id="tc-file" accept=".csv,.txt,.xlsx,.xls"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg><b>' + (st.archivo ? esc(st.archivo) : 'Archivo del equipo') + '</b><small>CSV · TXT · Excel</small></label></div></div>';
  if(st.est && d){
    var est = st.est, col = est.cols[st.colT];
    var esNum = col && col.tipos.num >= Math.max(col.tipos.abs, col.tipos.tod) && !col.fraccion;
    var opciones = function(sel, conVacio){ return (conVacio ? '<option value="">—</option>' : '') + est.cols.map(function(k){ return '<option value="' + k.i + '"' + (String(k.i) === String(sel) ? ' selected' : '') + '>' + esc(k.nombre) + '</option>'; }).join(''); };
    html += '<div class="tc-paso"><span class="tc-num">3</span><div class="tc-paso-c">' +
      '<div class="form-grid tc-grid3"><label class="tc-campo"><span>Columna de tiempo</span><select id="tc-colt">' + opciones(st.colT) + '</select></label>' +
        (esNum ? '<label class="tc-campo"><span>Unidad</span><select id="tc-unidad">' + [['min', 'Minutos'], ['h', 'Horas'], ['s', 'Segundos']].map(function(u){ return '<option value="' + u[0] + '"' + (st.unidad === u[0] ? ' selected' : '') + '>' + u[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="tc-campo"><span>Inicio tras el contacto (min)</span><input type="number" id="tc-offset" value="' + (st.offset || 0) + '"></label>' : '') +
      '</div>' +
      '<table class="data-table tc-map"><thead><tr><th>Réplica</th><th>Columna de temperatura</th>' + (esNum ? '' : '<th>Contacto agua–cemento</th>') + '<th></th></tr></thead><tbody>' +
        tcReplicas(d).map(function(r){
          var m = st.map[r.i] || {};
          var serie = m.col !== '' && m.col != null ? tcSerie(est, st.colT, Number(m.col), tcMs(m.contacto || r.contacto), st.unidad, st.offset) : [];
          var calc = tcCalcular(serie);
          return '<tr><td><b>R' + r.n + '</b>' + (r.codigo ? ' <span class="nota-sm">' + esc(r.codigo) + '</span>' : '') + '</td>' +
            '<td><select data-tc-col="' + r.i + '">' + opciones(m.col, true) + '</select></td>' +
            (esNum ? '' : '<td><input type="datetime-local" data-tc-contacto="' + r.i + '" value="' + esc(m.contacto || r.contacto) + '"></td>') +
            '<td class="tc-prev">' + (serie.length ? serie.length + ' lecturas' + (calc && calc.ini != null ? ' · FI <b>' + hhmm(calc.ini) + '</b> · FF <b>' + hhmm(calc.fin) + '</b>' : ' · <span class="cv-alto">sin alza térmica</span>') : '') + '</td></tr>';
        }).join('') +
      '</tbody></table></div></div>';
  }
  body.innerHTML = html;
}
function tcFechaIso(f){
  f = String(f || '').trim();
  if(/^\d{4}-\d{2}-\d{2}/.test(f)) return f.slice(0, 10);
  var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(f);
  return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : '';
}
function tcMs(local){
  var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local || '');
  return m ? tcUTC(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), 0) : Date.now();
}
function tcImportCambio(e){
  var st = tcImport, t = e.target;
  if(t.id === 'tc-diseno'){ st.codigo = t.value; st.map = tcMapaInicial(); renderImportThermo(); return; }
  if(t.id === 'tc-equipo'){ st.equipo = t.value; return; }
  if(t.id === 'tc-colt'){ st.colT = Number(t.value); renderImportThermo(); return; }
  if(t.id === 'tc-unidad'){ st.unidad = t.value; renderImportThermo(); return; }
  if(t.id === 'tc-offset'){ st.offset = Number(t.value) || 0; renderImportThermo(); return; }
  if(t.dataset.tcCol != null){ (st.map[t.dataset.tcCol] = st.map[t.dataset.tcCol] || {}).col = t.value; renderImportThermo(); return; }
  if(t.dataset.tcContacto != null){ (st.map[t.dataset.tcContacto] = st.map[t.dataset.tcContacto] || {}).contacto = t.value; renderImportThermo(); return; }
  if(t.id === 'tc-file' && t.files[0]){
    tcCargarArchivo(t.files[0]);
  }
}
function tcCargarArchivo(file){
  var st = tcImport;
  tcLeerArchivo(file).then(function(filas){
    var est = tcEstructura(filas);
    if(!est.filas.length || !est.cols.length){ toast('El archivo no tiene lecturas reconocibles'); return; }
    st.est = est; st.archivo = file.name; st.colT = est.tiempo; st.unidad = 'min'; st.offset = 0;
    st.map = tcMapaInicial();
    renderImportThermo();
  }).catch(function(err){ toast(err.message || 'No se pudo leer el archivo'); });
}
function tcMapaInicial(){
  var st = tcImport, map = {};
  var d = st.codigo ? disenoPorCodigo(st.codigo) : null;
  if(!d || !st.est) return map;
  var temps = st.est.temps.filter(function(i){ return i !== st.colT; });
  tcReplicas(d).forEach(function(r, k){ map[r.i] = {col:temps[k] != null ? String(temps[k]) : '', contacto:r.contacto}; });
  return map;
}
function tcGuardarImport(){
  var st = tcImport;
  var d = st.codigo ? disenoPorCodigo(st.codigo) : null;
  if(!d){ toast('Elige el diseño'); return; }
  if(!st.est){ toast('Elige el archivo del equipo'); return; }
  var eq = document.getElementById('tc-equipo');
  st.equipo = eq ? eq.value : '';
  if(Inventario.conectado() && !st.equipo){ toast('Elige el equipo'); return; }
  var nuevos = [];
  tcReplicas(d).forEach(function(r){
    var m = st.map[r.i] || {};
    if(m.col === '' || m.col == null) return;
    var contacto = m.contacto || r.contacto;
    var pts = tcSerie(st.est, st.colT, Number(m.col), tcMs(contacto), st.unidad, st.offset);
    if(pts.length < 5) return;
    var calc = tcCalcular(pts);
    var e = {id:siguienteCodigoThermo(), diseno:d.codigo, titulo:diseñoTitulo(d), proyecto:proyectoNombre(d.proyectoId), rep:r.i, replicaCodigo:r.codigo,
      contacto:contacto, equipo:st.equipo, archivo:st.archivo, canal:st.est.cols[Number(m.col)].nombre, puntos:pts, calc:calc,
      fragua:{ini:calc ? calc.ini : null, fin:calc ? calc.fin : null, metodo:'fracciones'},
      registrado_por:yoId(), registrado_en:new Date().toISOString()};
    ensayosThermo.push(e);
    nuevos.push(e);
  });
  if(!nuevos.length){ toast('Asigna al menos una columna de temperatura con lecturas'); return; }
  nuevos.forEach(function(e){ tcPasarAFresco(e); e.enFresco = true; registrarHistorial('Importó', 'Thermocrete', e.id + ' · ' + e.diseno + ' R' + (e.rep + 1) + ' · ' + e.puntos.length + ' lecturas', {proyecto:e.proyecto, ref:e.id}); });
  saveThermo();
  cerrarModal('tc-modal');
  tcSel = nuevos[0].id;
  toast(nuevos.length === 1 ? 'Ensayo ' + nuevos[0].id + ' guardado' : nuevos.length + ' ensayos guardados');
  if(panelActual !== 'thermocrete') showPanel('thermocrete'); else renderThermocrete();
}

/* ---------- eventos ---------- */
document.addEventListener('click', function(ev){
  if(!ev.target.closest('#panel-thermocrete')) return;
  var t = ev.target;
  if(t.closest('[data-tc-cmp]') || t.closest('.tc-check')){
    var cb = t.closest('.tc-check') ? t.closest('.tc-check').querySelector('input') : t;
    if(t.tagName !== 'INPUT') return;
    tcCmp[cb.dataset.tcCmp] = cb.checked;
    renderThermocrete();
    return;
  }
  var it = t.closest('[data-tc-ver]');
  if(it){ tcSel = it.dataset.tcVer; tcModo = ''; document.querySelectorAll('#panel-thermocrete .tc-item').forEach(function(x){ x.classList.toggle('activo', x === it); }); renderTcDetalle(); return; }
  var mo = t.closest('[data-tc-modo]');
  if(mo){ tcModo = tcModo === mo.dataset.tcModo ? '' : mo.dataset.tcModo; renderTcDetalle(); return; }
  var b = t.closest('[data-tc]');
  if(!b) return;
  var e = tcPorId(tcSel);
  if(b.dataset.tc === 'importar') abrirImportarThermo('');
  else if(b.dataset.tc === 'comparar') tcComparar();
  else if(b.dataset.tc === 'excel' && e) tcExcel(e);
  else if(b.dataset.tc === 'anular' && e) tcAnular(e);
  else if(b.dataset.tc === 'recalcular' && e){
    if(!exigir('resultados:registrar')) return;
    e.calc = tcCalcular(e.puntos);
    e.fragua = {ini:e.calc ? e.calc.ini : null, fin:e.calc ? e.calc.fin : null, metodo:'fracciones'};
    tcPasarAFresco(e); e.enFresco = true; saveThermo(); renderTcDetalle(); toast('Fragua recalculada');
  }
});
document.addEventListener('input', function(ev){
  if(ev.target.id === 'tc-q'){
    tcFiltro.q = ev.target.value;
    var lista = tcFiltrados();
    var box = document.querySelector('#panel-thermocrete .tc-lista');
    if(box) box.innerHTML = lista.length ? lista.map(tcItemHtml).join('') : '<div class="tc-vacio-lista">Sin ensayos</div>';
  }
});
document.addEventListener('change', function(ev){
  if(ev.target.id === 'tc-proy'){ tcFiltro.proy = ev.target.value; tcSel = null; renderThermocrete(); }
});
/* Soltar el archivo del equipo sobre la pantalla vacía abre la importación con el archivo ya leído */
['dragover', 'dragleave', 'drop'].forEach(function(n){
  document.addEventListener(n, function(ev){
    var z = ev.target.closest && ev.target.closest('#tc-suelta');
    if(!z) return;
    ev.preventDefault();
    z.classList.toggle('encima', n === 'dragover');
    if(n !== 'drop' || !ev.dataTransfer.files[0] || !can('resultados:registrar')) return;
    abrirImportarThermo('');
    tcCargarArchivo(ev.dataTransfer.files[0]);
  });
});
PANEL_HOOKS.thermocrete = function(){ tcModo = ''; renderThermocrete(); };
