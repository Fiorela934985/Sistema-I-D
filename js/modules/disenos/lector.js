/* Sistema I+D — Registrar diseño desde la captura de la "Composición de mezcla" (D-CC-F-148).
   La captura se lee en el servidor (/api/leer-mezcla) o se pega la tabla desde Excel; todo queda editable,
   se verifica contra los totales, se asigna un responsable y se registra con su imagen de evidencia. */
'use strict';

/* ================= PROYECTO, ITERACIÓN Y PESTAÑAS ================= */
function fillPpIteracionSelect(proyNombre, selectedVal){
  var sel = document.getElementById('pp-iteracion-select');
  var registradas = proyNombre ? iteracionesDeProyecto(proyNombre) : [];
  var html = '<option value="">Elegí una iteración…</option>';
  html += registradas.map(function(it){ return '<option value="'+esc(it)+'"'+(it===selectedVal?' selected':'')+'>'+esc(it)+'</option>'; }).join('');
  html += '<option value="__nueva__">+ Registrar nueva iteración…</option>';
  sel.innerHTML = html;
  document.getElementById('pp-nueva-iter-panel').style.display = 'none';
}
document.getElementById('pp-proyecto').addEventListener('change', function(){
  fillPpIteracionSelect(proyectoNombre(this.value), '');
});
document.getElementById('pp-iteracion-select').addEventListener('change', function(){
  var esNueva = this.value === '__nueva__';
  document.getElementById('pp-nueva-iter-panel').style.display = esNueva ? 'block' : 'none';
  if(esNueva){
    fillMesSelect(document.getElementById('pp-mes'), mesActual());
    fillNumeralSelect(document.getElementById('pp-numeral'), 'I');
    document.getElementById('pp-usar-numeral').checked = false;
    document.getElementById('pp-numeral').disabled = true;
  }
});
document.getElementById('pp-nueva-iter-confirmar').addEventListener('click', function(){
  var proyNombre = proyectoNombre(document.getElementById('pp-proyecto').value);
  if(!proyNombre){ toast('Elegí primero el Proyecto'); return; }
  var mes = document.getElementById('pp-mes').value;
  if(!mes){ toast('Elegí el mes'); return; }
  var usar = document.getElementById('pp-usar-numeral').checked;
  var numeral = document.getElementById('pp-numeral').value;
  var iter = construirIteracion(mes, usar, numeral);
  registrarIteracion(proyNombre, iter);
  fillPpIteracionSelect(proyNombre, iter);
  toast('Iteración registrada y seleccionada');
});
function showSubTab(name){
  if(name === 'historico') name = 'tabla';
  subTabDisenos = name;
  document.querySelectorAll('#disenos-subtabs .subtab').forEach(function(b){ b.classList.toggle('active', b.dataset.dsub === name); });
  ['tabla','calcular','fresco','historico'].forEach(function(s){ document.getElementById('sub-' + s).style.display = name === s ? 'block' : 'none'; });
  if(name === 'tabla') renderFormatoDisenos();
  if(name === 'fresco') renderFormatoFresco();
  if(name === 'historico'){ rebuildHistProyectoFiltro(); renderDisenosHistorico(); }
  if(name === 'calcular'){
    var proyActual = document.getElementById('pp-proyecto').value, iterActual = document.getElementById('pp-iteracion-select').value;
    fillProyectoCatalogoSelect(document.getElementById('pp-proyecto'), proyActual);
    fillPpIteracionSelect(proyectoNombre(proyActual), iterActual);
    LectorMezcla.refrescar();
  }
  actualizarFlujo();
  window.scrollTo({top:0, behavior:'auto'});
}
document.getElementById('btn-nuevo-diseno').addEventListener('click', function(){ showSubTab('calcular'); });
document.querySelectorAll('#disenos-subtabs .subtab').forEach(function(btn){
  btn.addEventListener('click', function(){ showSubTab(btn.dataset.dsub); });
});
document.getElementById('pp-usar-numeral').addEventListener('change', function(){
  document.getElementById('pp-numeral').disabled = !this.checked;
});

/* ================= LECTOR DE LA COMPOSICIÓN DE MEZCLA ================= */
var LectorMezcla = (function(){
  var TIPOS = ['Cemento','Adición','Agua','Agregado fino','Agregado grueso','Aditivo','Pigmento','Otro'];
  var COL = {'Cemento':'#0a8fbf','Adición':'#7b5cc4','Agua':'#5ec8f0','Agregado fino':'#d9a441','Agregado grueso':'#8a6a4a','Aditivo':'#3f9d36','Pigmento':'#d64545','Otro':'#9aa7ad'};
  var COLS = [
    {k:'m', h:'Materiales', cls:'m'}, {k:'d', h:'D', cls:'d'},
    {k:'ps', h:'Peso Seco', u:'(kg/m3)', dec:0}, {k:'va', h:'Vol. Abs.', u:'(m3)', dec:3},
    {k:'ss', h:'Peso SSS', u:'(kg/m3)', dec:0, hl:1}, {k:'ph', h:'Peso Húmedo', u:'(kg/m3)', dec:0},
    {k:'b', h:'Batch Prueba', dec:2, hl:1, lt:1},
    {k:'v', h:'Volumen C:A', g:'Dosif. en campo', dec:2}, {k:'mb', h:'Masa x bolsa cem', g:'Dosif. en campo', dec:1},
    {k:'c', h:'CVD', dec:2}];
  var K = COLS.map(function(c){ return c.k; });
  var BORR = 'sid_lector_borradores';
  var D = null, imgBlob = null, imgUrl = '', ocupado = false, malas = {}, turno = 0, tGuardar = null;
  var el = function(id){ return document.getElementById(id); };
  function vacia(){ var o = {}; K.forEach(function(k){ o[k] = ''; }); return o; }
  function num(v){
    if(v === null || v === undefined) return NaN;
    var s = String(v).trim().replace('%', '').replace(/\s/g, '');
    if(!/^-?[\d.,]+$/.test(s)) return NaN;
    if(s.indexOf(',') > -1 && s.indexOf('.') > -1) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else s = s.replace(',', '.');
    return parseFloat(s);
  }
  function num0(v){ var x = num(v); return isNaN(x) ? 0 : x; }
  function limpio(v){ var s = String(v === null || v === undefined ? '' : v).replace(/[▼▾⌄]/g, '').trim(); return /^<.*>$/.test(s) ? '' : s; }
  function borradores(){ return load(BORR, []); }

  function clasificar(nombre, d){
    var s = (nombre + ' ' + (d || '')).toUpperCase();
    if(/AGUA|WATER/.test(s)) return 'Agua';
    if(/MASTER|SIKA|RHEO|GLENIUM|PLAST|ADITIVO|POZZOLITH|EUCO|CHRYSO|VISCO|RETARD|ACELER|MAPEI|DYNAMON|%/.test(s)) return 'Aditivo';
    if(/ESCORIA|SLAG|FLY ?ASH|CENIZA|PUZOL|CALIZA|FILLER|MICROS|SILICE|ADICI/.test(s)) return 'Adición';
    if(/PIGMENT|OXIDO|ÓXIDO/.test(s)) return 'Pigmento';
    if(/ARENA|\bAF ?\d|FINO/.test(s)) return 'Agregado fino';
    if(/PIEDRA|\bAG ?\d|GRUESO|H\d{2}|HUSO|GRAVA/.test(s)) return 'Agregado grueso';
    if(/PAC|CEMENTO|TIPO ?I|\bHE\b|\bMS\b|\bIP\b|\bICO\b|\bHS\b/.test(s)) return 'Cemento';
    return 'Otro';
  }

  /* ---------- pantallas ---------- */
  function estado(s){ ['ini','car','res'].forEach(function(x){ el('lm-' + x).hidden = x !== s; }); el('lm-barra').hidden = s !== 'res'; if(s === 'ini') pintarBorradores(); }
  function error(m){ el('lm-err').textContent = m || ''; el('lm-err').hidden = !m; }
  function pintarImagen(blob){
    if(imgUrl) URL.revokeObjectURL(imgUrl);
    imgUrl = blob ? URL.createObjectURL(blob) : '';
    imgBlob = blob || null;
    el('lm-ev').hidden = !blob; el('lm-ev-no').hidden = !!blob; el('lm-releer').disabled = !blob;
    if(blob) el('lm-ev').src = imgUrl;
  }
  function pintarBorradores(){
    var h = borradores(), box = el('lm-borradores');
    box.hidden = !h.length;
    box.innerHTML = h.length ? '<div class="lm-bor-cab"><b>Sin registrar</b><em>' + h.length + '</em></div>' + h.map(function(d){
      return '<div class="lm-bor"><button type="button" class="lm-bor-abrir" data-lm-abrir="' + esc(d.id) + '"><b>' + esc(d.nombre || '(sin nombre)') + '</b><small>' + esc(d.fecha) + ' · ' + d.T.filas.length + ' materiales</small></button>' +
        '<button type="button" class="btn-icon danger" data-lm-quitar="' + esc(d.id) + '" title="Descartar">×</button></div>';
    }).join('') : '';
  }

  /* ---------- tabla ---------- */
  function celda(o, c, id){
    var v = o[c.k] || '';
    return '<td data-k="' + id + ':' + c.k + '" class="' + (c.cls || '') + (c.hl ? ' hl' : '') + (v && isNaN(num(v)) && !c.cls && !/#N\/A/i.test(v) ? ' tx' : '') + '"><input value="' + esc(v) + '" aria-label="' + c.h + '"></td>';
  }
  function render(){
    var T = D.T, r1 = '<th rowspan="2">Tipo</th>', r2 = '', g = false;
    COLS.forEach(function(c){
      if(c.g){ if(!g){ r1 += '<th colspan="2">' + c.g + '</th>'; g = true; } r2 += '<th>' + c.h + '</th>'; return; }
      if(c.lt){ r1 += '<th class="hl">' + c.h + '</th>'; r2 += '<th class="hl lt"><span><input id="lm-batch" inputmode="decimal" value="' + esc(D.batch || '') + '" aria-label="Litros del batch"> L</span></th>'; return; }
      r1 += '<th rowspan="2" class="' + (c.hl ? 'hl' : '') + '">' + c.h + (c.u ? '<small>' + c.u + '</small>' : '') + '</th>';
    });
    el('lm-tabla').innerHTML = '<thead><tr>' + r1 + '<th rowspan="2"></th></tr><tr>' + r2 + '</tr></thead><tbody>' + T.filas.map(function(r, i){
      return '<tr><td class="tp" style="--c:' + (COL[r.tipo] || COL.Otro) + '"><select data-fila="' + i + '" aria-label="Tipo de material">' + TIPOS.map(function(x){ return '<option' + (x === r.tipo ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></td>' +
        COLS.map(function(c){ return celda(r, c, 'f' + i); }).join('') + '<td class="x"><button type="button" data-lm-fila="' + i + '" title="Quitar fila">×</button></td></tr>';
    }).join('') + '</tbody><tfoot><tr><td>Total</td>' + COLS.map(function(c){ return c.cls ? '<td></td>' : celda(T.total, c, 't'); }).join('') + '<td></td></tr></tfoot>';
    refrescar();
  }

  /* ---------- nombre ---------- */
  function cemCode(x){
    var s = x.toUpperCase(), m = /\b(HE|MS|IP|ICO|HS)\b/.exec(s);
    if(m) return m[1];
    if(/TIPO ?V\b/.test(s)) return 'V';
    if(/\bI\b|TIPO ?I\b/.test(s)) return 'I';
    return x.split(/[-\s]/)[0].toUpperCase();
  }
  function piedraCode(x){ var p = x.split('-'); return (p.length > 1 ? p[1] : p[0]).trim().toUpperCase(); }
  function abrev(x){ return x.replace(/[()]/g, ' ').split(/\s+/).filter(Boolean).map(function(w){ return /^\d/.test(w) ? w : w[0].toUpperCase(); }).join(''); }
  function nombresDe(t){ return D.T.filas.filter(function(r){ return r.tipo === t && String(r.m || '').trim(); }).map(function(r){ return String(r.m).trim(); }); }
  function piezas(){
    var adc = nombresDe('Adición').map(abrev).join('+'), a = num(D.amc);
    return {cem:(nombresDe('Cemento').map(cemCode).join('+') || 'X') + (adc ? '+' + adc : ''), pie:nombresDe('Agregado grueso').map(piedraCode).join('+'),
      adi:nombresDe('Aditivo').map(abrev).join('+'), amc:isNaN(a) ? '' : a.toFixed(2), pat:D.patron ? 'PATRON' : ''};
  }
  var FORMATOS = {
    a:function(P){ return [['C',''], [P.cem,'-'], [P.pie,'-'], [P.adi,'-'], [P.pat,'_'], [P.amc,'_']]; },
    b:function(P){ return [['C',''], [P.amc,'-'], [P.cem,'-'], [P.pie,'-'], [P.pat,'_']]; },
    c:function(P){ return [['C',''], [P.cem,'-'], [P.pie,'-'], [P.pat,'_'], [P.amc,'_']]; }
  };
  function armar(f, P){ var s = ''; FORMATOS[f](P).forEach(function(x){ if(x[0]) s += (s ? x[1] : '') + x[0]; }); return s; }
  function norm(s){ return String(s || '').trim().toUpperCase().replace(/\s+/g, ''); }
  function duplicado(){ var x = norm(D.nombre); return x ? disenos.filter(function(d){ return norm(d.nombreTecnico) === x; })[0] || null : null; }

  /* ---------- verificación contra los totales de la misma tabla ---------- */
  function suma(k){ return D.T.filas.reduce(function(s, r){ return s + num0(r[k]); }, 0); }
  function verificar(){
    var T = D.T, avisos = [], bien = [], cuadran = 0;
    malas = {};
    COLS.forEach(function(c){
      if(c.cls) return;
      var tv = num(T.total[c.k]);
      var vals = T.filas.map(function(r){ return num(r[c.k]); }).filter(function(x){ return !isNaN(x); });
      if(isNaN(tv) || vals.length < 2) return;
      var s = vals.reduce(function(a, b){ return a + b; }, 0);
      if(Math.abs(s - tv) <= Math.max(Math.min(1.5, Math.abs(tv) * 0.03), Math.abs(tv) * 0.006)) cuadran++;
      else { malas['t:' + c.k] = 1; avisos.push([c.h + ': suma ' + s.toFixed(c.dec) + ', Total ' + T.total[c.k], 't:' + c.k]); }
    });
    if(cuadran) bien.push(cuadran + ' columnas cuadran con el Total');
    var v = suma('va');
    if(v){ if(Math.abs(v - 1) <= 0.03) bien.push('Volumen ' + v.toFixed(3) + ' m³'); else avisos.push(['Volumen ' + v.toFixed(3) + ' m³ (debe dar cerca de 1)', null]); }
    var L = num(D.batch);
    if(L){
      var fallan = [], k0 = null;
      T.filas.forEach(function(r, i){
        var bt = num(r.b); if(isNaN(bt) || !bt) return;
        var c = ['ph','ss','ps'].map(function(k){ return num(r[k]); }).filter(function(x){ return !isNaN(x); });
        if(c.length && Math.min.apply(null, c.map(function(x){ return Math.abs(x * L / 1000 - bt) / bt; })) > 0.03){ fallan.push(r.m || 'fila ' + (i + 1)); malas['f' + i + ':b'] = 1; k0 = k0 || 'f' + i + ':b'; }
      });
      if(fallan.length) avisos.push(['Batch no cuadra: ' + fallan.join(', '), k0]); else if(suma('b')) bien.push('Batch de ' + L + ' L correcto');
    }
    el('lm-ver').innerHTML = avisos.map(function(a){ return '<button type="button" class="w"' + (a[1] ? ' data-lm-ir="' + a[1] + '"' : '') + '><i>!</i>' + esc(a[0]) + '</button>'; }).join('') +
      bien.map(function(b){ return '<span><i>✓</i>' + esc(b) + '</span>'; }).join('');
    document.querySelectorAll('#lm-tabla td[data-k]').forEach(function(td){ td.classList.toggle('duda', !!malas[td.dataset.k]); });
  }

  function faltaPara(){
    if(!D.nombre.trim()) return 'Escribe el nombre';
    if(duplicado()) return 'Nombre ya usado';
    if(!D.T.filas.some(function(r){ return r.m; })) return 'La tabla está vacía';
    if(!el('pp-proyecto').value) return 'Elige el proyecto';
    var it = el('pp-iteracion-select').value;
    if(!it || it === '__nueva__') return 'Elige la iteración';
    if(!el('lm-resp').value) return 'Asigna un responsable';
    return '';
  }
  function refrescar(){
    if(!D) return;
    var P = piezas();
    if(!D.nombreManual) D.nombre = armar(D.fmt, P);
    if(document.activeElement !== el('lm-nombre')) el('lm-nombre').value = D.nombre;
    el('lm-auto').hidden = !D.nombreManual;
    el('lm-fmt').innerHTML = Object.keys(FORMATOS).map(function(k){ return '<option value="' + k + '"' + (k === D.fmt ? ' selected' : '') + '>' + esc(armar(k, P)) + '</option>'; }).join('');
    el('lm-patron').checked = !!D.patron;
    var dup = duplicado();
    el('lm-dup').textContent = dup ? 'Ya lo usa ' + dup.codigo : '';
    el('lm-nombre').classList.toggle('mal', !!dup);
    el('lm-codigo').textContent = nextCodigoDiseno();
    verificar();
    var f = faltaPara();
    el('lm-falta').textContent = f;
    el('lm-registrar').classList.toggle('apagado', !!f);
  }
  function cambio(){ refrescar(); clearTimeout(tGuardar); tGuardar = setTimeout(guardarBorrador, 500); }
  function guardarBorrador(){
    clearTimeout(tGuardar);
    if(!D) return;
    D.proyecto = el('pp-proyecto').value; D.iteracion = el('pp-iteracion-select').value; D.resp = el('lm-resp').value;
    if(D.iteracion === '__nueva__') D.iteracion = '';
    var h = borradores().filter(function(x){ return x.id !== D.id; });
    h.unshift(JSON.parse(JSON.stringify(D)));
    save(BORR, h);
  }
  function quitarBorrador(id){
    save(BORR, borradores().filter(function(x){ return x.id !== id; }));
    deleteEvidencia('lector_' + id).catch(function(){});
  }

  /* ---------- lectura de la imagen ---------- */
  function lienzo(blob, lado, tipo, calidad){
    return createImageBitmap(blob).then(function(bmp){
      var k = Math.min(3, lado / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
      if(tipo === 'image/jpeg') k = Math.min(1, k);
      cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      var g = cv.getContext('2d');
      g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
      return cv.toDataURL(tipo, calidad);
    });
  }
  var ALIAS = {tp:/^(tp|tipo)$/, m:/^(m|material|materiales|nombre)$/, d:/^(d|cod|codigo|dosis)$/, ps:/^(ps|peso.?seco)$/, va:/^(va|vol.?abs)$/, ss:/^(ss|sss|peso.?sss)$/, ph:/^(ph|peso.?h[uú]medo)$/, b:/^(b|batch|batch.?prueba)$/, v:/^(v|volumen.*)$/, mb:/^(mb|masa.*)$/, c:/^(c|cvd)$/};
  function normObj(x){
    var o = {};
    Object.keys(x || {}).forEach(function(k){ var kk = k.toLowerCase().trim().replace(/\s+/g, '_'); Object.keys(ALIAS).forEach(function(a){ if(ALIAS[a].test(kk) && o[a] === undefined) o[a] = x[k]; }); });
    return o;
  }
  function conDatos(r){ return r.m || ['ps','va','ss','ph','b','c'].some(function(k){ return r[k]; }); }
  function filaDe(x){
    var o = normObj(x), r = vacia(), tp = limpio(o.tp);
    K.forEach(function(k){ r[k] = limpio(o[k]); });
    if(r.d === '%') r.d = '';
    r.tipo = TIPOS.indexOf(tp) > -1 ? tp : clasificar(r.m, r.d);
    return r;
  }
  function desdeJson(j){
    if(!j) return null;
    var filas = (Array.isArray(j.r) ? j.r : []).map(filaDe).filter(conDatos);
    if(!filas.length) return null;
    var tot = vacia(), to = normObj(j.tot || {});
    K.forEach(function(k){ tot[k] = limpio(to[k]); });
    tot.m = tot.d = '';
    return {T:{filas:filas, total:tot}, amc:limpio(j.amc).replace(',', '.'), batch:limpio(j.l).replace(/[^\d.,]/g, '').replace(',', '.')};
  }
  function usarImagen(blob, nuevo){
    if(!blob || !/^image\//.test(blob.type)){ toast('Ese archivo no es una imagen'); return; }
    if(ocupado) return;
    if(nuevo && D) guardarBorrador();
    ocupado = true; error('');
    var mio = ++turno, url = URL.createObjectURL(blob);
    el('lm-car-img').src = url; estado('car');
    var lectura = Nube.activa() ? lienzo(blob, 1568, 'image/png').then(function(d){ return Nube.pedir('POST', '/api/leer-mezcla', {image:d.split(',')[1], mime:'image/png'}); })
      : Promise.reject({mensaje:'La lectura automática necesita el servidor. Pega la tabla desde Excel o llénala a mano.'});
    lectura.then(function(r){
      var res = desdeJson(r && r.data);
      if(!res) throw {mensaje:'No se encontró la tabla en la imagen. Prueba con una captura más completa.'};
      return res;
    }).then(function(res){
      if(mio !== turno) return;
      if(nuevo || !D) abrirNuevo(res, blob);
      else { D.T = res.T; D.amc = res.amc; D.batch = res.batch; abrir(D, blob); }
      toast(res.T.filas.length + ' materiales leídos');
    }).catch(function(e){
      if(mio !== turno) return;
      var m = (e && e.mensaje) || 'No se pudo leer la imagen';
      if(nuevo || !D){ D = null; imgBlob = blob; estado('ini'); error(m); el('lm-mano').textContent = 'Llenar a mano con esta imagen'; }
      else { estado('res'); toast(m); }
    }).then(function(){ if(mio === turno) ocupado = false; URL.revokeObjectURL(url); });
  }
  function abrirNuevo(res, blob){
    var id = 'd' + Date.now();
    if(blob) saveEvidenciaBlob('lector_' + id, blob).catch(function(){ toast('La imagen no se pudo guardar en este navegador'); });
    abrir({id:id, nombre:res.nombre || '', nombreManual:!!res.nombre, patron:!!res.patron, fmt:'a', fecha:isoToDMY(todayISO()), amc:res.amc || '', batch:res.batch || '', fc:res.fc || '', planta:res.planta || '',
      fechaISO:todayISO(), T:res.T, proyecto:res.proyecto, iteracion:res.iteracion, resp:res.resp}, blob);
  }
  function abrir(d, blob){
    D = d; error(''); el('lm-mano').textContent = 'Llenar a mano';
    if(d.proyecto){ fillProyectoCatalogoSelect(el('pp-proyecto'), d.proyecto); fillPpIteracionSelect(proyectoNombre(d.proyecto), d.iteracion || ''); }
    el('lm-resp').innerHTML = opcionesUsuariosHtml(d.resp || '', 'Asignar responsable…', true);
    el('lm-amc').value = d.amc || ''; el('lm-fc').value = d.fc || ''; el('lm-fecha').value = d.fechaISO || todayISO();
    el('lm-planta').innerHTML = '<option value="">—</option>' + PLANTA_LAB.map(function(p){ return '<option' + (p.nombre === d.planta ? ' selected' : '') + '>' + esc(p.nombre) + '</option>'; }).join('');
    pintarImagen(blob); estado('res'); render(); guardarBorrador();
    window.scrollTo({top:0});
  }
  function cerrar(){ turno++; ocupado = false; clearTimeout(tGuardar); D = null; pintarImagen(null); error(''); el('lm-mano').textContent = 'Llenar a mano'; estado('ini'); }

  /* ---------- pegar desde Excel ---------- */
  function pegarExcel(tx, blob){
    var L = tx.replace(/\r/g, '').split('\n').map(function(l){ return l.split('\t').map(limpio); });
    var amc = '', l = '', pos = {}, ini = 0;
    L.forEach(function(r){ var i = r.findIndex(function(x){ return /composici/i.test(x); }); if(i >= 0){ var q = r.slice(i + 1).find(function(x){ return !isNaN(num(x)); }); if(q) amc = q; } });
    var hi = L.findIndex(function(r){ return r.some(function(x){ return /^materiales$/i.test(x); }); });
    if(hi >= 0){
      var h1 = L[hi], h2 = L[hi + 1] || [], mi = h1.findIndex(function(x){ return /^materiales$/i.test(x); }), dos = !h2[mi], H = [], ult = '';
      for(var j = 0; j < Math.max(h1.length, h2.length); j++){ var a = h1[j] || ''; if(a) ult = a; H.push(((a || (dos && h2[j] ? ult : '')) + ' ' + (dos ? h2[j] || '' : '')).toLowerCase()); }
      var fi = function(re){ return H.findIndex(function(x){ return re.test(x.trim()); }); };
      pos = {m:fi(/material/), d:fi(/^d\b/), ps:fi(/seco/), va:fi(/abs/), ss:fi(/sss/), ph:fi(/h[uú]med/), b:fi(/batch|prueba/), v:fi(/volumen\s*c|c:a/), mb:fi(/masa|bolsa/), c:fi(/cvd|costo/)};
      var lm = h1.concat(dos ? h2 : []).join(' ').match(/(\d+[.,]?\d*)\s*L\b/i);
      if(lm) l = lm[1];
      ini = hi + (dos ? 2 : 1);
    } else { ini = L.findIndex(function(r){ return r.filter(Boolean).length > 4; }); K.forEach(function(k, i){ pos[k] = i; }); }
    var filas = [], tot = null;
    for(var i = Math.max(0, ini); i < L.length; i++){
      var c = L[i], o = vacia();
      if(!c.some(Boolean)) continue;
      K.forEach(function(k){ o[k] = pos[k] >= 0 ? (c[pos[k]] || '') : ''; });
      if(pos.d >= 0 && (!o.d || o.d === '%')){ var sig = c[pos.d + 1] || ''; o.d = /\d\s*%/.test(sig) || /^A[FG]/i.test(sig) ? sig : ''; }
      if(/^total$/i.test(c[Math.max(0, pos.m)] || '')){ tot = o; tot.m = tot.d = ''; break; }
      if(conDatos(o)){ o.tipo = clasificar(o.m, o.d); filas.push(o); }
    }
    if(!filas.length){ toast('No encontré la tabla. Copia desde los títulos hasta la fila Total.'); return; }
    if(D) guardarBorrador();
    abrirNuevo({T:{filas:filas, total:tot || vacia()}, amc:amc.replace(',', '.'), batch:l.replace(',', '.')}, blob);
    toast(filas.length + ' materiales pegados desde Excel');
  }

  /* ---------- registrar ---------- */
  function registrar(){
    if(!D || !exigir('disenos:crear')) return;
    refrescar();
    var f = faltaPara();
    if(f){ toast(f); return; }
    var proy = el('pp-proyecto').value, fechaISO = el('lm-fecha').value || todayISO(), resp = el('lm-resp').value;
    var fc = num(D.fc), cvd = num(D.T.total.c);
    var lab = PLANTA_LAB.filter(function(p){ return p.nombre === D.planta; })[0];
    var filas = D.T.filas.filter(function(r){ return r.m; });
    var pesoDe = function(t){ return String(filas.filter(function(r){ return r.tipo === t; }).reduce(function(s, r){ return s + num0(r.ps); }, 0) || ''); };
    var d = {
      codigo:nextCodigoDiseno(), proyectoId:proy, iteracionId:el('pp-iteracion-select').value, nombreTecnico:D.nombre.trim(),
      colaborador:usuarioActual ? inicialesUsuario(usuarioActual) : '', responsable:nombreDe(resp), asignadoA:resp,
      planta:D.planta || '', laboratorio:lab ? lab.lab : '', tipo:'Concreto convencional',
      fc:fc > 0 ? String(fc) : '', resistencia:fc > 0 ? (fc / 10).toFixed(1) : '',
      amcEfectiva:isNaN(num(D.amc)) ? '' : String(num(D.amc)), cementoTipo:nombresDe('Cemento').map(cemCode).join('+'),
      cementoMat:nombresDe('Cemento')[0] || '', aguaMat:nombresDe('Agua')[0] || '', aditivoMat:nombresDe('Aditivo').join(' + '), agregadoGrueso:nombresDe('Agregado grueso')[0] || '',
      cementoPeso:pesoDe('Cemento'), aguaReq:pesoDe('Agua'),
      patron:!!D.patron, batchLitros:D.batch || '', origen:'captura', captura:!!imgBlob,
      mix:filas.map(function(r){ return {nombre:r.m, tipo:r.tipo, dosis:r.d, pesoSeco:num0(r.ps), volAbs:num0(r.va), pesoSSS:num0(r.ss), pesoHumedo:num0(r.ph), batch:num0(r.b), volCampo:r.v, masaBolsa:r.mb, cvd:num0(r.c)}; }),
      totalLeido:D.T.total, cvdTotal:Number((isNaN(cvd) ? suma('c') : cvd).toFixed(2)),
      estado:'Iniciado', replicas:2, diasRotura:edadesDelProtocolo(proyectoNombre(proy)), tipoRotura:'', flujo:3,
      fechaElaboracionISO:fechaISO, horaElaboracion:'10:00', fecha:isoToDMY(fechaISO), ts:new Date(fechaISO + 'T00:00:00').getTime() || Date.now(), favorito:false
    };
    var blob = imgBlob, idBorr = D.id;
    disenos.push(d);
    save('sid10_disenos', disenos);
    if(blob) guardarCaptura(d, blob);
    var pron = pronosticoDeDiseno(d, 28);
    if(pron && !pron.error) registrarPrediccion(d.codigo, 'diseño', pron.valor, 'al registrar el diseño');
    registrarHistorial('Creó', 'Diseño', d.codigo + ' · ' + d.nombreTecnico + ' · ' + proyectoNombre(proy) + ' / ' + d.iteracionId + ' · asignado a ' + d.responsable, {codigo:d.codigo, proyecto:proyectoNombre(proy), ref:d.codigo});
    if(typeof avisarDisenoAsignado === 'function') avisarDisenoAsignado(d);
    cerrar();
    quitarBorrador(idBorr);
    pintarBorradores();
    renderAllDesignViews();
    toast(d.codigo + ' registrado · asignado a ' + d.responsable);
    askReplicasThenPrint(d);
  }
  function guardarCaptura(d, blob){
    var key = 'captura_' + d.codigo;
    saveEvidenciaBlob(key, blob).then(function(){
      indexarEvidencia({key:key, origen:'captura', seccion:'Dosificación', proyecto:proyectoNombre(d.proyectoId), disenoCodigo:d.codigo, disenoNombre:diseñoTitulo(d), descripcion:'Composición de mezcla'});
    }).catch(function(){ toast('La imagen no se pudo guardar en este navegador'); });
    if(Nube.activa()) lienzo(blob, 1600, 'image/jpeg', .82).then(function(url){ return Nube.enviar('POST', '/api/capturas/' + encodeURIComponent(d.codigo), {imagen:url}); }).catch(function(){});
  }
  /* Imagen del diseño: de este navegador o del servidor (para quien lo tiene asignado en otro equipo) */
  function capturaUrl(codigo){
    return loadEvidenciaURL('captura_' + codigo).catch(function(){ return null; }).then(function(u){
      if(u || !Nube.activa()) return u;
      return Nube.pedir('GET', '/api/capturas/' + encodeURIComponent(codigo)).then(function(r){ return r.imagen; }, function(){ return null; });
    });
  }
  function duplicar(d){
    var tot = vacia(), txt = function(v){ return v ? String(v) : ''; };
    Object.assign(tot, d.totalLeido || {});
    abrirNuevo({T:{total:tot, filas:(d.mix || []).map(function(x){
      var r = {m:x.nombre, d:x.dosis || '', ps:txt(x.pesoSeco), va:txt(x.volAbs), ss:txt(x.pesoSSS), ph:txt(x.pesoHumedo), b:txt(x.batch), v:x.volCampo || '', mb:x.masaBolsa || '', c:txt(x.cvd)};
      if(/^[\d.,]+$/.test(r.d)) r.d += '%';
      r.tipo = x.tipo || clasificar(r.m, r.d);
      return r;
    })}, amc:d.amcEfectiva, batch:d.batchLitros, fc:d.fc, planta:d.planta, patron:d.patron, nombre:diseñoTitulo(d) + ' (2)', proyecto:d.proyectoId, iteracion:d.iteracionId, resp:d.asignadoA}, null);
  }

  /* ---------- eventos ---------- */
  function enPantalla(){ return el('sub-calcular').offsetParent !== null && !document.querySelector('.sid-modal.show,#replicas-modal.show,#design-modal.show'); }
  el('lm-drop').addEventListener('click', function(){ el('lm-file').click(); });
  el('lm-file').addEventListener('change', function(){ var x = this.files[0]; this.value = ''; if(x) usarImagen(x, true); });
  el('lm-file-ev').addEventListener('change', function(){
    var x = this.files[0]; this.value = '';
    if(!x || !D) return;
    if(!/^image\//.test(x.type)){ toast('Ese archivo no es una imagen'); return; }
    saveEvidenciaBlob('lector_' + D.id, x).catch(function(){});
    pintarImagen(x);
  });
  ['dragenter','dragover'].forEach(function(ev){ el('lm-drop').addEventListener(ev, function(e){ e.preventDefault(); this.classList.add('sobre'); }); });
  ['dragleave','drop'].forEach(function(ev){ el('lm-drop').addEventListener(ev, function(e){ e.preventDefault(); this.classList.remove('sobre'); }); });
  el('lm-drop').addEventListener('drop', function(e){ var x = e.dataTransfer.files[0]; if(x) usarImagen(x, true); });
  document.addEventListener('paste', function(e){
    if(!usuarioActual || !enPantalla() || !can('disenos:crear')) return;
    var cd = e.clipboardData, it = Array.prototype.find.call(cd.items || [], function(i){ return i.type.indexOf('image/') === 0; }), tx = cd.getData('text/plain') || '';
    if(!it && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && tx.indexOf('\t') === -1) return; // texto normal en un campo
    if(tx.indexOf('\t') > -1 && tx.split(/\r?\n/).length > 2){ e.preventDefault(); pegarExcel(tx, it ? it.getAsFile() : null); }
    else if(it){ e.preventDefault(); usarImagen(it.getAsFile(), true); }
  });
  el('lm-tabla').addEventListener('input', function(e){
    if(e.target.id === 'lm-batch'){ D.batch = e.target.value; cambio(); return; }
    var td = e.target.closest('td[data-k]'); if(!td) return;
    var p = td.dataset.k.split(':'), o = p[0] === 't' ? D.T.total : D.T.filas[Number(p[0].slice(1))];
    o[p[1]] = e.target.value; cambio();
  });
  el('lm-tabla').addEventListener('change', function(e){
    var s = e.target.closest('select[data-fila]');
    if(s){ var r = D.T.filas[Number(s.dataset.fila)]; r.tipo = s.value; r.fijo = true; s.parentNode.style.setProperty('--c', COL[r.tipo]); cambio(); return; }
    var td = e.target.closest('td.m[data-k]');
    if(!td) return;
    var f = D.T.filas[Number(td.dataset.k.slice(1).split(':')[0])];
    if(f.fijo) return;
    f.tipo = clasificar(f.m, f.d);
    var sel = td.parentNode.querySelector('select');
    sel.value = f.tipo; sel.parentNode.style.setProperty('--c', COL[f.tipo]); cambio();
  });
  el('sub-calcular').addEventListener('click', function(e){
    var t = e.target.closest('[data-lm-fila],[data-lm-ir],[data-lm-abrir],[data-lm-quitar]');
    if(!t) return;
    if(t.dataset.lmFila){ D.T.filas.splice(Number(t.dataset.lmFila), 1); render(); cambio(); }
    else if(t.dataset.lmIr){ var i = document.querySelector('#lm-tabla td[data-k="' + t.dataset.lmIr + '"] input'); if(i){ i.scrollIntoView({block:'center'}); i.focus(); } }
    else if(t.dataset.lmQuitar){ if(confirm('¿Descartar este diseño sin registrar?')){ quitarBorrador(t.dataset.lmQuitar); pintarBorradores(); } }
    else {
      var d = borradores().filter(function(x){ return x.id === t.dataset.lmAbrir; })[0];
      if(d) loadEvidenciaURL('lector_' + d.id).then(function(u){ return u ? fetch(u).then(function(r){ return r.blob(); }) : null; }).catch(function(){ return null; }).then(function(b){ abrir(d, b); });
    }
  });
  [['lm-amc','amc'], ['lm-fc','fc'], ['lm-planta','planta'], ['lm-fecha','fechaISO']].forEach(function(x){ el(x[0]).addEventListener('input', function(){ if(D){ D[x[1]] = this.value; cambio(); } }); });
  el('lm-nombre').addEventListener('input', function(){ D.nombre = this.value; D.nombreManual = true; cambio(); });
  el('lm-auto').addEventListener('click', function(){ D.nombreManual = false; cambio(); });
  el('lm-fmt').addEventListener('change', function(){ D.fmt = this.value; D.nombreManual = false; cambio(); });
  el('lm-patron').addEventListener('change', function(){ D.patron = this.checked; cambio(); });
  ['pp-proyecto','pp-iteracion-select','lm-resp'].forEach(function(id){ el(id).addEventListener('change', function(){ if(D) cambio(); }); });
  el('pp-nueva-iter-confirmar').addEventListener('click', function(){ if(D) setTimeout(cambio, 0); });
  el('lm-add').addEventListener('click', function(){ var r = vacia(); r.tipo = 'Otro'; D.T.filas.push(r); render(); cambio(); });
  el('lm-mano').addEventListener('click', function(){ var r = vacia(); r.tipo = 'Cemento'; abrirNuevo({T:{filas:[r], total:vacia()}}, imgBlob); });
  el('lm-releer').addEventListener('click', function(){ if(imgBlob && confirm('Se volverá a leer la imagen y se perderá lo corregido en la tabla. ¿Continuar?')) usarImagen(imgBlob, false); });
  el('lm-cambiar').addEventListener('click', function(){ el('lm-file-ev').click(); });
  el('lm-ev').addEventListener('click', function(){ window.open(imgUrl, '_blank'); });
  el('lm-otra').addEventListener('click', function(){ guardarBorrador(); cerrar(); });
  el('lm-registrar').addEventListener('click', registrar);

  return {duplicar:duplicar, capturaUrl:capturaUrl, refrescar:function(){ if(D) refrescar(); else if(!ocupado) pintarBorradores(); }};
})();

/* ---- Flujo post-registro: réplicas → días de rotura → Roturas automático (con confirmación+redirect) → ¿imprimir? ---- */
var DIAS_COMUNES = [1,3,4,7,28,56,90,180,360];
function askReplicasThenPrint(d){
  document.getElementById('replicas-modal-name').textContent = diseñoTitulo(d);
  document.getElementById('replicas-modal-input').value = d.replicas || 2;
  document.getElementById('replicas-modal-tipo').value = d.tipoRotura || 'Probetas';
  document.getElementById('replicas-modal-asignado').innerHTML = opcionesUsuariosHtml(d.asignadoA || (usuarioActual && usuarioActual.id) || '', '', true);
  document.getElementById('replicas-modal-step1').style.display = 'block';
  document.getElementById('replicas-modal-step2').style.display = 'none';
  document.getElementById('replicas-modal').classList.add('show');
  var cantidadElegida = d.replicas || 2;
  var tipoElegido = d.tipoRotura || 'Probetas';

  function irAPasoDias(count, tipo){
    cantidadElegida = count;
    tipoElegido = tipo;
    var yaElegidos = d.diasRotura && d.diasRotura.length ? d.diasRotura : edadesDelProtocolo(proyectoNombre(d.proyectoId));
    var todos = DIAS_COMUNES.slice();
    yaElegidos.forEach(function(dia){ if(todos.indexOf(dia)===-1) todos.push(dia); });
    todos.sort(function(a,b){ return a-b; });
    document.getElementById('replicas-dias-checks').innerHTML = todos.map(function(dia){
      var checked = yaElegidos.indexOf(dia) > -1;
      return '<label class="pp-check-inline" style="border:1.5px solid var(--line);border-radius:6px;padding:8px 12px;">' +
        '<input type="checkbox" class="dias-check" value="'+dia+'" '+(checked?'checked':'')+'> Día '+dia+
      '</label>';
    }).join('');
    document.getElementById('replicas-modal-step1').style.display = 'none';
    document.getElementById('replicas-modal-step2').style.display = 'block';
  }
  /* Al guardar el diseño con N réplicas nacen juntas Nombre-R1, Nombre-R2…; el código ID nace recién en la elaboración (paso 3) */
  function finishReplicas(diasElegidos){
    var asignado = document.getElementById('replicas-modal-asignado').value;
    if(!asignado){ toast('Elegí a quién se asigna el diseño'); return; }
    var yaElaboradas = (d.replicaObjs || []).filter(function(r){ return r.codigo; });
    d.diasRotura = diasElegidos;
    d.replicas = cantidadElegida;
    d.tipoRotura = tipoElegido;
    if(!d.flujo && !yaElaboradas.length) d.flujo = 3;
    var nuevas = [];
    for(var i=1;i<=cantidadElegida;i++){
      var previa = (d.replicaObjs || []).filter(function(r){ return r.n === i; })[0];
      nuevas.push(previa && previa.codigo ? previa : {n:i, nombre:diseñoTitulo(d)+'-R'+i, codigo:''});
    }
    d.replicaObjs = nuevas;
    var cambioAsignado = d.asignadoA !== asignado;
    d.asignadoA = asignado;
    save('sid10_disenos', disenos);
    if(cambioAsignado && typeof avisarDisenoAsignado === 'function') avisarDisenoAsignado(d);
    registrarHistorial('Registró', 'Réplicas', d.codigo + ' · ' + cantidadElegida + ' réplica(s) · edades ' + diasElegidos.join(', ') + ' · asignado a ' + nombreDe(asignado), {codigo:d.codigo, proyecto: proyectoNombre(d.proyectoId), ref: d.codigo,
      despues:{replicas:nuevas.map(function(r){ return r.nombre; }), edades:diasElegidos, asignado:nombreDe(asignado)}});
    document.getElementById('replicas-modal').classList.remove('show');
    renderAllDesignViews();
    renderRoturasAll();
    toast('Réplicas ' + nuevas.map(function(r){ return 'R' + r.n; }).join(', ') + ' creadas · siguiente paso: Elaboración');
    abrirSalidas(d);
  }
  document.getElementById('replicas-modal-confirm').onclick = function(){
    var v = Number(document.getElementById('replicas-modal-input').value) || 2;
    var tipo = document.getElementById('replicas-modal-tipo').value;
    irAPasoDias(Math.min(6, Math.max(1, v)), tipo);
  };
  document.getElementById('replicas-dias-atras').onclick = function(){
    document.getElementById('replicas-modal-step1').style.display = 'block';
    document.getElementById('replicas-modal-step2').style.display = 'none';
  };
  document.getElementById('replicas-dias-confirm').onclick = function(){
    var elegidos = Array.prototype.slice.call(document.querySelectorAll('.dias-check:checked')).map(function(chk){ return Number(chk.value); }).sort(function(a,b){return a-b;});
    if(!elegidos.length){ toast('Elegí al menos un día de rotura'); return; }
    finishReplicas(elegidos);
  };
  document.getElementById('roturas-auto-modal-close').onclick = function(){
    document.getElementById('roturas-auto-modal').classList.remove('show');
    document.getElementById('print-confirm-modal').classList.add('show');
  };
  document.getElementById('roturas-auto-modal-etiquetas').onclick = function(){
    document.getElementById('roturas-auto-modal').classList.remove('show');
    abrirEtiquetas(d.codigo);
  };
  document.getElementById('roturas-auto-modal-go').onclick = function(){
    document.getElementById('roturas-auto-modal').classList.remove('show');
    irAProyecto(proyectoNombre(d.proyectoId), 'roturas');
  };
  document.getElementById('print-confirm-no').onclick = function(){
    document.getElementById('print-confirm-modal').classList.remove('show');
    showSubTab('historico');
  };
  document.getElementById('print-confirm-yes').onclick = function(){
    document.getElementById('print-confirm-modal').classList.remove('show');
    openDesignModal(d);
    setTimeout(function(){ window.print(); }, 300);
  };
}
