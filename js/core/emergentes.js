/* Sistema I+D — Ventanas emergentes al pasar el cursor.
   · Globos: cualquier elemento con title o data-tip muestra un globo propio (sin la ayuda nativa del navegador).
   · Tarjetas: al pasar por un código de diseño (DID-), probeta (ID-, P-ID-, C-ID-), proyecto (PRY-) o ensayo
     de Thermocrete (TC-) se abre su resumen con el avance y un acceso directo. */
'use strict';

var tipEl = document.createElement('div');
tipEl.className = 'gl-tip';
document.body.appendChild(tipEl);
var tipT = null, tipDe = null;
function mostrarTip(el){
  var txt = el.dataset.tip;
  if(!txt) return;
  tipEl.textContent = txt;
  tipEl.classList.add('show');
  var r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  var x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  var y = r.top - h - 8, abajo = y < 8;
  if(abajo) y = r.bottom + 8;
  tipEl.classList.toggle('abajo', abajo);
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}
function ocultarTip(){ clearTimeout(tipT); tipEl.classList.remove('show'); tipDe = null; }
document.addEventListener('mouseover', function(e){
  var el = e.target.closest ? e.target.closest('[title],[data-tip]') : null;
  if(!el || el.closest('#sidebar') || el.closest('.hc-card')){ if(tipDe && !el) ocultarTip(); return; }
  if(el.hasAttribute('title')){ var t = el.getAttribute('title'); if(t) el.dataset.tip = t; el.removeAttribute('title'); }
  if(el === tipDe) return;
  ocultarTip();
  tipDe = el;
  tipT = setTimeout(function(){ if(tipDe === el && document.body.contains(el)) mostrarTip(el); }, 280);
});
document.addEventListener('mouseout', function(e){
  if(tipDe && (!e.relatedTarget || !tipDe.contains(e.relatedTarget))) ocultarTip();
});
document.addEventListener('mousedown', ocultarTip, true);
window.addEventListener('scroll', ocultarTip, true);

/* ---------- tarjetas de resumen ---------- */
var hcEl = document.createElement('div');
hcEl.className = 'hc-card';
document.body.appendChild(hcEl);
var hcT = null, hcOcultarT = null, hcDe = null;
var RX_HC = [
  [/^DID-\d{3,}$/, 'diseno'],
  [/^(?:[PC]-)?ID-\d{3,}$/, 'probeta'],
  [/^PRY-\d{4}-\d{3,}$/, 'proyecto'],
  [/^TC-\d{4}-\d{3,}$/, 'thermo']
];
function hcObjetivo(el){
  if(!el || !el.closest) return null;
  var x = el.closest('[data-hc]');
  if(x){ var p = x.dataset.hc.split(':'); return {el:x, tipo:p[0], id:p.slice(1).join(':')}; }
  if(el.closest('input,select,textarea,option,.hc-card,#sidebar,.tb-search,.modal-header')) return null;
  if(el.children.length > 1) return null;
  var txt = (el.textContent || '').trim();
  if(txt.length < 6 || txt.length > 16) return null;
  for(var i = 0; i < RX_HC.length; i++) if(RX_HC[i][0].test(txt)) return {el:el, tipo:RX_HC[i][1], id:txt};
  return null;
}
var PASOS_HC = [['agregados', 'Agregados'], ['diseno', 'Réplicas'], ['elaboracion', 'Elaboración'], ['fresco', 'Fresco'], ['endurecido', 'Endurecido']];
function pasosDiseno(d){
  var f = faltaDiseno(d), tipos = {};
  f.forEach(function(x){
    var k = x.tipo === 'atrasado' ? 'endurecido' : x.tipo;
    if(x.atrasado) tipos[k] = 'atr'; else if(!tipos[k]) tipos[k] = 'pend';
  });
  if(tipos.diseno) tipos.elaboracion = tipos.elaboracion || 'pend';
  return PASOS_HC.filter(function(p){ return d.flujo || (p[0] !== 'agregados' && p[0] !== 'diseno' && p[0] !== 'elaboracion'); }).map(function(p){
    return {k:p[0], l:p[1], est:tipos[p[0]] || 'ok', txt:(f.filter(function(x){ return x.tipo === p[0] || (p[0] === 'endurecido' && x.tipo === 'atrasado'); }).map(function(x){ return x.texto; })[0] || '')};
  });
}
function pasosHtml(d, conTexto){
  return '<div class="hc-pasos">' + pasosDiseno(d).map(function(p){
    return '<div class="hc-paso ' + p.est + '"><i></i><span>' + esc(p.l) + '</span>' + (conTexto && p.txt && p.est !== 'ok' && /\d/.test(p.txt) ? '<small>' + esc(p.txt.replace(/^(Falta|Atrasado): ?/, '')) + '</small>' : '') + '</div>';
  }).join('') + '</div>';
}
function hcFila(l, v){ return v ? '<div class="hc-f"><span>' + l + '</span><b>' + v + '</b></div>' : ''; }
function hcDiseno(d){
  if(!d) return '';
  var cs = cargasDeDiseno(d).filter(function(c){ return !c.anulada; });
  var pend = cs.filter(function(c){ return c.estado === 'pendiente'; }).sort(function(a,b){ return (a.fechaEnsayo || '').localeCompare(b.fechaEnsayo || ''); });
  var est = estadoCalculado(d);
  return '<div class="hc-cab"><span class="hc-cod">' + esc(d.codigo) + '</span><span class="hc-est ' + (est === 'Cerrado' ? 'ok' : 'ab') + '">' + est + '</span></div>' +
    '<div class="hc-tit">' + esc(diseñoTitulo(d)) + '</div>' +
    '<div class="hc-filas">' + hcFila('Proyecto', esc(proyectoNombre(d.proyectoId) || '—')) + hcFila("f'c", d.fc ? esc(d.fc) : '') + hcFila('a/mc', d.amcEfectiva ? esc(fmt(d.amcEfectiva, 2)) : '') +
      hcFila('Asignado', esc(nombreDe(d.asignadoA) || 'Sin asignar')) + hcFila('Réplicas', (d.replicaObjs || []).length || d.replicas || '') + '</div>' +
    pasosHtml(d, true) +
    (pend.length ? '<div class="hc-prox' + (cargaAtrasada(pend[0]) ? ' atr' : '') + '"><span>' + (cargaAtrasada(pend[0]) ? 'Rotura atrasada' : 'Próxima rotura') + '</span><b>' + pend[0].dia + ' d · ' + esc(textoVentana(pend[0])) + '</b></div>' : '') +
    '<div class="hc-acc"><button class="btn-add" data-hc-acc="flujo" data-codigo="' + esc(d.codigo) + '">Abrir flujo</button></div>';
}
function hcProbeta(cod){
  var d = null, rep = null;
  disenos.some(function(x){ return (x.replicaObjs || []).some(function(r){ if(r.codigo === cod){ d = x; rep = r; return true; } return false; }); });
  var cs = roturaCargas.filter(function(c){ return c.codigo === cod && !c.anulada; }).sort(function(a,b){ return a.dia - b.dia; });
  if(!d && cs.length) d = disenoPorCodigo(cs[0].disenoCodigoDiseno);
  if(!d && !cs.length) return '';
  var el = rep && rep.elaboracion ? rep.elaboracion : (cs[0] ? {fecha:cs[0].fechaElaboracion, hora:cs[0].horaElaboracion} : {});
  return '<div class="hc-cab"><span class="hc-cod">' + esc(cod) + '</span><span class="hc-est neutro">' + esc((rep && rep.tipo) || (cs[0] && cs[0].tipo) || 'Probeta') + '</span></div>' +
    '<div class="hc-tit">' + esc(d ? diseñoTitulo(d) : (cs[0].producto || '')) + (rep ? ' · R' + rep.n : '') + '</div>' +
    '<div class="hc-filas">' + hcFila('Diseño', d ? esc(d.codigo) : '') + hcFila('Elaboración', el.fecha ? isoToDMY(el.fecha) + (el.hora ? ' ' + esc(el.hora) : '') : '') + hcFila('Proyecto', esc((d && proyectoNombre(d.proyectoId)) || (cs[0] && cs[0].proyecto) || '')) + '</div>' +
    (cs.length ? '<div class="hc-edades">' + cs.map(function(c){
      var st = c.estado === 'completado' ? 'ok' : cargaAtrasada(c) ? 'atr' : 'pend';
      return '<div class="hc-edad ' + st + '"><b>' + c.dia + ' d</b><span>' + (st === 'ok' ? (c.promedio ? esc(c.promedio) + ' kg/cm²' : 'Ensayada') : st === 'atr' ? 'Atrasada' : (c.fechaEnsayo ? isoToDMY(c.fechaEnsayo).slice(0, 5) : '—')) + '</span></div>';
    }).join('') + '</div>' : '') +
    (d ? '<div class="hc-acc"><button class="btn-add" data-hc-acc="flujo" data-codigo="' + esc(d.codigo) + '">Abrir flujo</button></div>' : '');
}
function hcProyecto(cod){
  var f = fichasProyecto.filter(function(x){ return x.codigo === cod; })[0];
  if(!f) return '';
  var r = resumenProyecto(f);
  return '<div class="hc-cab"><span class="hc-cod">' + esc(cod) + '</span><span class="hc-est ' + (r.estado === 'Cerrado' ? 'ok' : 'ab') + '">' + r.estado + '</span></div>' +
    '<div class="hc-tit">' + esc(f.nombre) + '</div>' +
    '<div class="hc-barra"><i style="width:' + r.avancePct + '%"></i></div>' +
    '<div class="hc-filas">' + hcFila('Avance', r.avancePct + ' %') + hcFila('Diseños', r.disenos.length + ' · ' + r.abiertos.length + ' abiertos') + hcFila('Responsable', esc(nombreDe(f.responsable_id) || 'Sin responsable')) +
      hcFila('Roturas atrasadas', r.atrasadas ? '<span class="cv-alto">' + r.atrasadas + '</span>' : '') + hcFila('Próxima rotura', r.proximaRotura ? r.proximaRotura.dia + ' d · ' + isoToDMY(r.proximaRotura.fechaEnsayo).slice(0, 5) : '') + '</div>';
}
function hcThermo(id){
  var e = typeof tcPorId === 'function' ? tcPorId(id) : null;
  if(!e) return '';
  var f = e.fragua || {}, c = e.calc || {};
  return '<div class="hc-cab"><span class="hc-cod">' + esc(e.id) + '</span><span class="hc-est neutro">Thermocrete</span></div>' +
    '<div class="hc-tit">' + esc(e.diseno) + ' · R' + (e.rep + 1) + '</div>' +
    '<div class="hc-filas">' + hcFila('Fragua inicial', hhmm(f.ini)) + hcFila('Fragua final', hhmm(f.fin)) + hcFila('T° pico', c.tmax != null ? c.tmax + ' °C' : '') + '</div>';
}
function mostrarHc(o){
  var html = o.tipo === 'diseno' ? hcDiseno(disenoPorCodigo(o.id)) : o.tipo === 'probeta' ? hcProbeta(o.id) : o.tipo === 'proyecto' ? hcProyecto(o.id) : o.tipo === 'thermo' ? hcThermo(o.id) : '';
  if(!html) return;
  ocultarTip();
  hcEl.innerHTML = html;
  hcEl.classList.add('show');
  var r = o.el.getBoundingClientRect(), w = hcEl.offsetWidth, h = hcEl.offsetHeight;
  var x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left));
  var y = r.bottom + 8;
  if(y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 8);
  hcEl.style.left = x + 'px'; hcEl.style.top = y + 'px';
}
function ocultarHc(){ clearTimeout(hcT); hcEl.classList.remove('show'); hcDe = null; }
document.addEventListener('mouseover', function(e){
  if(e.target.closest && e.target.closest('.hc-card')){ clearTimeout(hcOcultarT); return; }
  var o = hcObjetivo(e.target);
  if(o){
    clearTimeout(hcOcultarT);
    if(hcDe === o.el) return;
    clearTimeout(hcT);
    hcDe = o.el;
    hcT = setTimeout(function(){ if(hcDe === o.el && document.body.contains(o.el)) mostrarHc(o); }, 420);
    return;
  }
  if(hcDe || hcEl.classList.contains('show')){ clearTimeout(hcT); clearTimeout(hcOcultarT); hcOcultarT = setTimeout(ocultarHc, 260); }
});
document.addEventListener('click', function(e){
  var b = e.target.closest('[data-hc-acc]');
  if(b){
    ocultarHc();
    if(b.dataset.hcAcc === 'flujo'){ var d = disenoPorCodigo(b.dataset.codigo); if(d) abrirFlujoDiseno(d); }
    return;
  }
  if(!e.target.closest('.hc-card')) ocultarHc();
});
window.addEventListener('scroll', function(){ if(hcEl.classList.contains('show')) ocultarHc(); }, true);

/* ---------- avance del diseño como pasos compactos (reemplaza los textos "Falta: …") ---------- */
chipsFaltaHtml = function(d){
  var pasos = pasosDiseno(d);
  var pend = pasos.filter(function(p){ return p.est !== 'ok'; });
  var tip = pend.length ? pend.map(function(p){ return p.l + (p.txt ? ': ' + p.txt.replace(/^(Falta|Atrasado): ?/, '') : ''); }).join(' · ') : 'Completo';
  return '<span class="pasos-mini" data-tip="' + esc(tip) + '">' + pasos.map(function(p){ return '<i class="' + p.est + '"></i>'; }).join('') +
    (pend.some(function(p){ return p.est === 'atr'; }) ? '<em class="atr">Atrasado</em>' : pend.length ? '<em>' + esc(pend[0].l) + '</em>' : '<em class="ok">Completo</em>') + '</span>';
};

/* ---------- filtros de los Formatos: búsqueda y proyecto a la vista; el resto en una ventana "Filtros" ---------- */
filtrosFormatoHtml = function(pre){
  return '<div class="fmt-filtros ff-compacto" data-fmt="' + pre + '">' +
    '<div class="ff-buscar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input type="search" data-ff="codigo" placeholder="Buscar código o nombre"></div>' +
    '<select data-ff="proyecto">' + opcionesProyectosHtml('') + '</select>' +
    '<div class="ff-mas"><button type="button" class="ff-btn" data-ff-toggle><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filtros<b class="ff-n"></b></button>' +
      '<div class="ff-pop">' +
        '<label>Iteración<select data-ff="iteracion">' + opcionesIteracionesHtml('', '') + '</select></label>' +
        '<label>Responsable<select data-ff="responsable"><option value="">Todos</option>' + usuariosActivos().map(function(u){ return '<option value="' + esc(u.id) + '">' + esc(u.nombre || u.usuario) + '</option>'; }).join('') + '</select></label>' +
        '<div class="ff-fechas"><label>Desde<input type="date" data-ff="desde"></label><label>Hasta<input type="date" data-ff="hasta"></label></div>' +
        '<div class="ff-pie"><button type="button" class="btn-link" data-ff-limpiar>Limpiar</button></div>' +
      '</div></div>' +
  '</div>';
};
function contarFiltrosOcultos(bar){
  var n = 0;
  bar.querySelectorAll('.ff-pop [data-ff]').forEach(function(x){ if(x.value) n++; });
  var b = bar.querySelector('.ff-n');
  if(b){ b.textContent = n || ''; b.style.display = n ? '' : 'none'; }
}
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-ff-toggle]');
  document.querySelectorAll('.ff-mas.abierto').forEach(function(m){ if(!m.contains(e.target)) m.classList.remove('abierto'); });
  if(t) t.parentNode.classList.toggle('abierto');
  var l = e.target.closest('[data-ff-limpiar]');
  if(l) setTimeout(function(){ contarFiltrosOcultos(l.closest('.fmt-filtros')); }, 0);
});
document.addEventListener('change', function(e){ var bar = e.target.closest && e.target.closest('.fmt-filtros.ff-compacto'); if(bar) contarFiltrosOcultos(bar); });
