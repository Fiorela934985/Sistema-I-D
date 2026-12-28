/* Sistema I+D — Nuevo proyecto en un solo formulario (17025, 7.1):
   nombre, responsable, inicio estimado, fin estimado (opcional), objetivos en texto (Objetivo 1, 2…) y ensayos
   físicos o químicos. El código y el tipo se asignan solos; las edades de rotura se definen en cada diseño.
   El mismo formulario edita un proyecto existente; al guardar cambios pide el motivo. */
'use strict';

var asis = null; // {ficha, esNuevo, original, textos:[], origObj:[]}

function asegurarModalAsistente(){
  if(document.getElementById('asistente-proy-modal')) return;
  var m = document.createElement('div');
  m.id = 'asistente-proy-modal';
  m.className = 'sid-modal';
  m.innerHTML = '<div class="modal-card wide pf-card"><div class="modal-header"><h3 id="asis-titulo">Nuevo proyecto</h3><button class="modal-close" data-close="asistente-proy-modal">×</button></div>' +
    '<div class="modal-body" id="asis-cuerpo"></div>' +
    '<div class="modal-actions pf-acciones"><span class="asis-error" id="asis-error"></span><button class="btn-add ghost" data-close="asistente-proy-modal">Cancelar</button><button class="btn-add" id="asis-guardar">Crear proyecto</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('asis-guardar').addEventListener('click', guardarAsistente);
  var cuerpo = document.getElementById('asis-cuerpo');
  cuerpo.addEventListener('change', function(e){
    var lbl = e.target.closest('.pf-ens');
    if(lbl && e.target.type === 'checkbox'){ var st = cuerpo.scrollTop; leerAsistente(); renderAsistente(); cuerpo.scrollTop = st; }
  });
  cuerpo.addEventListener('click', function(e){
    var b = e.target.closest('[data-asis-acc]');
    if(!b) return;
    leerAsistente();
    var acc = b.dataset.asisAcc;
    if(acc === 'obj-agregar'){ asis.textos.push(''); asis.origObj.push(null); }
    else if(acc === 'obj-quitar'){ var i = Number(b.dataset.i); asis.textos.splice(i, 1); asis.origObj.splice(i, 1); if(!asis.textos.length){ asis.textos = ['']; asis.origObj = [null]; } }
    else if(acc === 'etapa-todos'){
      var et = b.dataset.etapa, ids = Lab.ensayos(true).filter(function(x){ return x.etapa === et; }).map(function(x){ return x.id; });
      var todos = ids.every(function(id){ return asis.ficha.ensayos.indexOf(id) > -1; });
      asis.ficha.ensayos = asis.ficha.ensayos.filter(function(id){ return ids.indexOf(id) === -1; }).concat(todos ? [] : ids);
    }
    var st = cuerpo.scrollTop;
    renderAsistente();
    cuerpo.scrollTop = st;
    if(acc === 'obj-agregar'){ var ins = document.querySelectorAll('#asis-cuerpo [data-obj-i]'); if(ins.length) ins[ins.length - 1].focus(); }
  });
}

function abrirAsistenteProyecto(fichaExistente){
  asegurarModalAsistente();
  var flujo = (Lab.flujo(FLUJO_POR_DEFECTO) && Lab.flujo(FLUJO_POR_DEFECTO).activo) ? Lab.flujo(FLUJO_POR_DEFECTO) : Lab.flujos(true)[0];
  var base = fichaExistente ? JSON.parse(JSON.stringify(fichaExistente)) : {
    id:Lab.idNuevo('pry'), nombre:'', codigo:siguienteCodigoProyecto(), tipo_flujo_id:flujo ? flujo.id : '', responsable_id:usuarioActual ? usuarioActual.id : '',
    equipo:[], fecha_inicio:todayISO(), fecha_fin:'', objetivos:[], ensayos:flujo ? ensayosDelFlujo(flujo.id) : [], edades:flujo ? flujo.edades_defecto.slice() : [1,3,7,28],
    creado_por:usuarioActual ? usuarioActual.id : '', creado_en:new Date().toISOString()};
  base.objetivos = base.objetivos || []; base.equipo = base.equipo || []; base.edades = base.edades && base.edades.length ? base.edades : [1,3,7,28];
  asis = {ficha:base, esNuevo:!fichaExistente, original:fichaExistente ? JSON.parse(JSON.stringify(fichaExistente)) : null,
    textos:base.objetivos.map(textoObjetivo), origObj:base.objetivos.slice()};
  /* A primera vista, un solo objetivo; «+ Agregar objetivo» suma más si hacen falta */
  if(!asis.textos.length){ asis.textos = ['']; asis.origObj = [null]; }
  document.getElementById('asis-titulo').textContent = fichaExistente ? 'Editar proyecto' : 'Nuevo proyecto';
  document.getElementById('asis-guardar').textContent = fichaExistente ? 'Guardar cambios' : 'Crear proyecto';
  renderAsistente();
  abrirModal('asistente-proy-modal');
  setTimeout(function(){ var n = document.getElementById('asis-nombre'); if(n) n.focus(); }, 60);
}

function usuariosAsignables(){ return usuarios.filter(function(u){ return u.activo; }).sort(function(a,b){ return (a.nombre||'').localeCompare(b.nombre||''); }); }

function pfGrupoEnsayos(titulo, grupo, ensayos, f){
  var bloques = ETAPAS_ENSAYO.filter(function(et){ return grupoDeEtapa(et.id) === grupo; }).map(function(et){
    var del = ensayos.filter(function(e){ return e.etapa === et.id; });
    if(!del.length) return '';
    var n = del.filter(function(e){ return f.ensayos.indexOf(e.id) > -1; }).length;
    return '<div class="pf-etapa"><div class="pf-etapa-cab"><b>' + esc(grupo === 'quimico' ? 'Químicos' : et.label) + '</b><em>' + n + '/' + del.length + '</em><button type="button" class="pf-todos" data-asis-acc="etapa-todos" data-etapa="' + et.id + '">' + (n === del.length ? 'Ninguno' : 'Todos') + '</button></div>' +
      '<div class="pf-ens-lista">' + del.map(function(e){
        var on = f.ensayos.indexOf(e.id) > -1;
        return '<label class="pf-ens' + (on ? ' on' : '') + '"><input type="checkbox" data-asis-ensayo value="' + esc(e.id) + '"' + (on ? ' checked' : '') + '><span class="pf-ens-t"><b>' + esc(e.nombre) + '</b>' + (e.metodo ? '<small>' + esc(e.metodo) + '</small>' : '') + '</span></label>';
      }).join('') + '</div></div>';
  }).join('');
  return '<div class="pf-grupo"><div class="pf-grupo-t">' + titulo + '</div>' + (bloques || '<div class="me-vacio">Sin ensayos en el catálogo</div>') + '</div>';
}

function renderAsistente(){
  var f = asis.ficha;
  mostrarErrorAsistente('');
  var ensayos = Lab.ensayos(true).concat(f.ensayos.map(Lab.ensayo).filter(function(e){ return e && !e.activo; }));
  document.getElementById('asis-cuerpo').innerHTML =
    '<div class="sec-n"><i>1</i>Datos</div>' +
    '<div class="pf-datos">' +
      '<div class="pp-field pf-nombre"><label for="asis-nombre">Nombre</label><input type="text" id="asis-nombre" maxlength="120" value="' + esc(f.nombre) + '"></div>' +
      '<div class="pp-field"><label for="asis-responsable">Responsable</label><select id="asis-responsable"><option value="">Elegir…</option>' + usuariosAsignables().map(function(u){
        return '<option value="' + esc(u.id) + '"' + (u.id === f.responsable_id ? ' selected' : '') + '>' + esc(u.nombre || u.usuario) + '</option>'; }).join('') + '</select></div>' +
      '<div class="pp-field"><label for="asis-inicio">Inicio estimado</label><input type="date" id="asis-inicio" value="' + esc(f.fecha_inicio) + '"></div>' +
      '<div class="pp-field"><label for="asis-fin">Fin estimado <small>(opcional)</small></label><input type="date" id="asis-fin" value="' + esc(f.fecha_fin) + '"></div>' +
    '</div>' +
    '<div class="sec-n"><i>2</i>Objetivos</div>' +
    '<div class="pf-objs">' + asis.textos.map(function(t, i){
      return '<div class="pf-obj"><span class="pf-obj-l">Objetivo ' + (i + 1) + '</span><textarea rows="1" data-obj-i="' + i + '" maxlength="200">' + esc(t) + '</textarea>' +
        (asis.textos.length > 1 ? '<button type="button" class="pf-quitar" data-asis-acc="obj-quitar" data-i="' + i + '" aria-label="Quitar objetivo ' + (i + 1) + '">×</button>' : '') + '</div>';
    }).join('') + '<button type="button" class="pf-mas" data-asis-acc="obj-agregar">+ Agregar objetivo</button></div>' +
    '<div class="sec-n"><i>3</i>Ensayos</div>' +
    '<div class="pf-ensayos">' + pfGrupoEnsayos('Ensayos físicos', 'fisico', ensayos, f) + pfGrupoEnsayos('Ensayos químicos', 'quimico', ensayos, f) + '</div>';
}

function leerAsistente(){
  var f = asis.ficha;
  var v = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ''; };
  if(!document.getElementById('asis-nombre')) return;
  f.nombre = v('asis-nombre'); f.responsable_id = v('asis-responsable');
  f.fecha_inicio = v('asis-inicio'); f.fecha_fin = v('asis-fin');
  document.querySelectorAll('#asis-cuerpo [data-obj-i]').forEach(function(t){ asis.textos[Number(t.dataset.objI)] = t.value.trim(); });
  f.ensayos = Array.prototype.map.call(document.querySelectorAll('#asis-cuerpo [data-asis-ensayo]:checked'), function(x){ return x.value; });
  /* Un objetivo que no se tocó se guarda igual que estaba; uno escrito se guarda como texto */
  f.objetivos = [];
  asis.textos.forEach(function(t, i){
    if(!t) return;
    var o = asis.origObj[i];
    if(o && textoObjetivo(o) === t && (!o.ensayo_id || f.ensayos.indexOf(o.ensayo_id) > -1)) f.objetivos.push(o);
    else f.objetivos.push({id:(o && o.id) || Lab.idNuevo('obj'), descripcion:t, ensayo_id:null, edad_dias:null, operador:null, valor_min:null, valor_max:'', unidad:''});
  });
}
function validarAsistente(){
  var f = asis.ficha;
  if(!f.nombre) return 'Escribe el nombre del proyecto';
  var otro = PROYECTO_CATALOGO.some(function(x){ return x.toLowerCase() === f.nombre.toLowerCase() && (!asis.original || x !== asis.original.nombre); });
  if(otro) return 'Ya existe un proyecto con ese nombre';
  if(!f.responsable_id) return 'Elige el responsable';
  if(!f.fecha_inicio) return 'Indica el inicio estimado';
  if(f.fecha_fin && f.fecha_fin < f.fecha_inicio) return 'El fin no puede ser anterior al inicio';
  if(!f.ensayos.length) return 'Marca al menos un ensayo';
  return '';
}
function mostrarErrorAsistente(t){ var el = document.getElementById('asis-error'); if(el) el.textContent = t; }
function guardarAsistente(){
  leerAsistente();
  var err = validarAsistente();
  if(err){ mostrarErrorAsistente(err); return; }
  var f = asis.ficha;
  if(asis.esNuevo){
    if(!exigir('proyectos:editar')) return;
    guardarFicha(f, '').then(function(){
      cerrarModal('asistente-proy-modal');
      toast('Proyecto ' + f.nombre + ' creado');
      abrirExpediente(f.nombre, 'resumen');
    }).catch(function(){});
    return;
  }
  var dif = diferencias(asis.original, f, CAMPOS_FICHA);
  if(!dif){ cerrarModal('asistente-proy-modal'); toast('No hubo cambios'); return; }
  var legible = {antes:{}, despues:{}};
  var resumir = function(k, v){
    if(k === 'ensayos') return (v || []).map(function(id){ var e = Lab.ensayo(id); return e ? e.nombre : id; }).join(', ');
    if(k === 'responsable_id') return nombreDe(v);
    if(k === 'objetivos') return (v || []).map(textoObjetivo).join(' | ');
    return v;
  };
  Object.keys(dif.despues).forEach(function(k){ legible.antes[k] = resumir(k, dif.antes[k]); legible.despues[k] = resumir(k, dif.despues[k]); });
  pedirMotivo('Editar proyecto ' + asis.original.nombre, resumenCambioHtml(legible, {nombre:'Nombre', responsable_id:'Responsable', fecha_inicio:'Inicio', fecha_fin:'Fin', objetivos:'Objetivos', ensayos:'Ensayos'}), function(motivo){
    guardarFicha(f, motivo).then(function(){
      cerrarModal('asistente-proy-modal');
      toast('Proyecto actualizado');
      abrirExpediente(f.nombre, expedienteTab);
    }).catch(function(){});
  });
}
document.getElementById('proy-nuevo-btn').addEventListener('click', function(){ if(exigir('proyectos:editar')) abrirAsistenteProyecto(null); });
