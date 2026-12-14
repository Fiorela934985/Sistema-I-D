/* Sistema I+D — Radar del proyecto abierto.
   Vive en una esquina del proyecto, pequeño; se agranda cuando hace falta y, agrandado, permite sumar otros proyectos
   para compararlos. Etapas = avance de cada paso del flujo; Indicadores = el proyecto frente a todo el laboratorio. */
'use strict';

var pradEstado = load('sid_prad', {tam:'chico', modo:'etapas'});
var pradCmp = [], pradProy = null, pradChart = null;
function guardarPrad(){ save('sid_prad', pradEstado); }
var ICO_RADAR = '<path d="M12 2l9 6.5-3.5 10.5h-11L3 8.5z"/><path d="M12 7l4.5 3.3-1.8 5.2H9.3l-1.8-5.2z"/>';
var ICO_AGRANDAR = '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>';
var ICO_ACHICAR = '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>';
var ICO_MIN = '<path d="M5 12h14"/>';

function pradDatos(nombres){
  if(pradEstado.modo === 'etapas') return nombres.map(function(n){ return {nombre:n, valores:valoresEtapas(fichaDeProyecto(n))}; });
  var todos = ejesRadar(metricasTodosLosProyectos());
  return nombres.map(function(n){ return todos.filter(function(x){ return x.nombre === n; })[0] || {nombre:n, valores:[0, 0, 0, 0, 0, 0]}; });
}
function pradColor(i){ return i === 0 ? '#0a8fbf' : PALETA[(i + 1) % PALETA.length]; }
function pradHex(c, a){ var h = c.replace('#', ''); return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')'; }

function pintarRadarProyecto(){
  var wrap = document.getElementById('proy-expediente');
  if(!wrap || !expedienteProyecto || !fichaDeProyecto(expedienteProyecto)) return;
  if(pradProy !== expedienteProyecto){ pradProy = expedienteProyecto; pradCmp = []; }
  var caja = document.getElementById('prad');
  if(!caja){ caja = document.createElement('div'); caja.id = 'prad'; }
  wrap.appendChild(caja);
  var tam = pradEstado.tam, grande = tam === 'grande';
  if(pradChart){ pradChart.destroy(); pradChart = null; }
  if(tam === 'min'){
    caja.className = 'prad min';
    caja.innerHTML = '<button class="prad-pill" data-prad="chico" aria-label="Mostrar el radar del proyecto">' + svgIco(ICO_RADAR) + '<span>Radar</span></button>';
    return;
  }
  var nombres = [expedienteProyecto].concat(pradCmp.filter(function(n){ return n !== expedienteProyecto && fichaDeProyecto(n); }));
  var otros = fichasProyecto.filter(function(f){ return !f.anulado && f.nombre !== expedienteProyecto; });
  caja.className = 'prad ' + tam;
  caja.innerHTML = (grande ? '<div class="prad-velo" data-prad="chico"></div>' : '') +
    '<div class="prad-card" role="' + (grande ? 'dialog' : 'region') + '" aria-label="Radar del proyecto">' +
      '<div class="prad-cab"><span class="prad-tit">' + svgIco(ICO_RADAR) + '<b>' + (grande ? 'Radar · ' + esc(expedienteProyecto) : 'Radar') + '</b></span>' +
        '<span class="prad-seg">' + [['etapas', 'Etapas'], ['indicadores', 'Indicadores']].map(function(m){ return '<button class="' + (pradEstado.modo === m[0] ? 'on' : '') + '" data-prad-modo="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</span>' +
        '<span class="prad-acc"><button data-prad="' + (grande ? 'chico' : 'grande') + '" data-tip="' + (grande ? 'Achicar' : 'Agrandar') + '" aria-label="' + (grande ? 'Achicar' : 'Agrandar') + '">' + svgIco(grande ? ICO_ACHICAR : ICO_AGRANDAR) + '</button>' +
        '<button data-prad="min" data-tip="Ocultar" aria-label="Ocultar el radar">' + svgIco(ICO_MIN) + '</button></span></div>' +
      '<div class="prad-graf"><canvas id="prad-canvas"></canvas></div>' +
      (grande ? '<div class="prad-pie"><span class="prad-ley">' + nombres.map(function(n, i){ return '<span><i style="background:' + pradColor(i) + '"></i>' + esc(n) + '</span>'; }).join('') + '</span>' +
        (otros.length ? '<div class="prad-cmp"><small>Comparar con</small><div>' + otros.map(function(f){
          var on = pradCmp.indexOf(f.nombre) > -1;
          return '<button class="' + (on ? 'on' : '') + '" data-prad-cmp="' + esc(f.nombre) + '">' + esc(f.nombre) + '</button>';
        }).join('') + '</div></div>' : '') + '</div>' : '') +
    '</div>';
  if(typeof Chart === 'undefined') return;
  var datos = pradDatos(nombres);
  pradChart = new Chart(document.getElementById('prad-canvas'), {
    type:'radar',
    data:{labels:(pradEstado.modo === 'etapas' ? EJES_ETAPAS : EJES_RADAR), datasets:datos.map(function(x, i){
      var col = pradColor(i);
      return {label:x.nombre, data:x.valores, borderColor:col, backgroundColor:pradHex(col, i ? .08 : .18), borderWidth:grande ? 2.5 : 1.8,
        pointRadius:grande ? 3.5 : 2, pointHoverRadius:5, pointBackgroundColor:'#fff', pointBorderColor:col, pointBorderWidth:1.5, fill:true, tension:0};
    })},
    options:{responsive:true, maintainAspectRatio:false, animation:{duration:grande ? 300 : 0},
      scales:{r:{min:0, max:100, angleLines:{color:'rgba(120,140,150,.25)'}, grid:{circular:false, color:'rgba(120,140,150,.25)'},
        ticks:{display:grande, stepSize:25, backdropColor:'transparent', color:'#6b7a84', font:{size:10}},
        pointLabels:{color:'#4d5b64', font:{size:grande ? 12 : 9, weight:'600'}, padding:grande ? 10 : 3}}},
      plugins:{legend:{display:false}, tooltip:{callbacks:{label:function(c){ return ' ' + c.dataset.label + ': ' + c.parsed.r + '%'; }}}}}
  });
}

/* Cada vez que se dibuja el proyecto abierto, el radar vuelve a su esquina */
var _renderExpRadar = renderExpediente;
renderExpediente = function(){
  _renderExpRadar.apply(this, arguments);
  pintarRadarProyecto();
};
var _cerrarExpRadar = cerrarExpediente;
cerrarExpediente = function(){
  if(pradChart){ pradChart.destroy(); pradChart = null; }
  _cerrarExpRadar.apply(this, arguments);
};
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-prad]'), m = e.target.closest('[data-prad-modo]'), c = e.target.closest('[data-prad-cmp]');
  if(!t && !m && !c) return;
  if(t){ pradEstado.tam = t.dataset.prad; guardarPrad(); }
  if(m){ pradEstado.modo = m.dataset.pradModo; guardarPrad(); }
  if(c){ var n = c.dataset.pradCmp; pradCmp = pradCmp.indexOf(n) > -1 ? pradCmp.filter(function(x){ return x !== n; }) : pradCmp.concat([n]); }
  pintarRadarProyecto();
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape' && pradEstado.tam === 'grande' && document.getElementById('prad')){ pradEstado.tam = 'chico'; guardarPrad(); pintarRadarProyecto(); }
});
