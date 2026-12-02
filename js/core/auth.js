/* Sistema I+D — Usuarios, roles, permisos y sesión */
'use strict';

/* ================= SHA-256 (síncrono, sin dependencias) ================= */
function sha256(ascii){
  function rr(v, a){ return (v >>> a) | (v << (32 - a)); }
  var maxWord = Math.pow(2, 32), result = '', words = [], i, j;
  var asciiBitLength = ascii.length * 8;
  var hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], primeCounter = k.length;
  var isComposite = {};
  for(var candidate = 2; primeCounter < 64; candidate++){
    if(!isComposite[candidate]){
      for(i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (Math.pow(candidate, .5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1/3) * maxWord) | 0;
    }
  }
  hash = hash.slice(0, 8);
  ascii += '\x80';
  while(ascii.length % 64 - 56) ascii += '\x00';
  for(i = 0; i < ascii.length; i++){
    j = ascii.charCodeAt(i);
    if(j >> 8) return '';
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words.length] = ((asciiBitLength / maxWord) | 0);
  words[words.length] = (asciiBitLength);
  for(j = 0; j < words.length;){
    var w = words.slice(j, j += 16), oldHash = hash;
    hash = hash.slice(0, 8);
    for(i = 0; i < 64; i++){
      var w15 = w[i - 15], w2 = w[i - 2];
      var a = hash[0], e = hash[4];
      var temp1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
        (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }
    for(i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for(i = 0; i < 8; i++){
    for(j = 3; j + 1; j--){
      var b = (hash[i] >> (j * 8)) & 255;
      result += ((b < 16) ? 0 : '') + b.toString(16);
    }
  }
  return result;
}
function hashPassword(pass, salt){ return sha256(unescape(encodeURIComponent(salt + '::' + pass))); }
function nuevaSal(){ return Math.random().toString(36).slice(2) + Date.now().toString(36); }

/* ================= PERMISOS Y ROLES ================= */
/* Secciones del menú (prompt maestro, sección 4). Los paneles sin entrada propia en el menú (componentes,
   calendario, archivador) se abren desde dentro de otra sección y conservan su permiso de "ver". */
var PANELES = [
  {id:'inicio', label:'Inicio', grupo:'Inicio'},
  {id:'proyectos', label:'Proyectos', grupo:'Proyectos'},
  {id:'disenos', label:'Formato de Diseños y Estado Fresco', grupo:'Formatos'},
  {id:'roturas', label:'Formato de Roturas I+D', grupo:'Formatos'},
  {id:'reporte-rr', label:'Formato de Cargas y Promediados', grupo:'Formatos'},
  {id:'etiquetas', label:'Etiquetas', grupo:'Formatos'},
  {id:'thermocrete', label:'Thermocrete', grupo:'Ensayos'},
  {id:'equipos', label:'Equipos e insumos', grupo:'Recursos'},
  {id:'componentes', label:'Materiales de diseño', grupo:'Formatos'},
  {id:'archivador', label:'Archivo de diseños', grupo:'Proyectos'},
  {id:'planificacion', label:'Planificación', grupo:'Planificación'},
  {id:'calendario', label:'Calendario', grupo:'Planificación'},
  {id:'personal', label:'Equipo', grupo:'Recursos'},
  {id:'documentos', label:'Documentos', grupo:'Calidad'},
  {id:'no-conforme', label:'Trabajo no conforme', grupo:'Calidad'},
  {id:'historial', label:'Auditoría', grupo:'Auditoría'},
  {id:'reportes', label:'Indicadores', grupo:'Estimaciones IA'},
  {id:'base-historica', label:'Base histórica', grupo:'Estimaciones IA'},
  {id:'prediccion', label:'Predicción', grupo:'Estimaciones IA'},
  {id:'asistente', label:'Asistente I+D', grupo:'Estimaciones IA'},
  {id:'usuarios', label:'Usuarios y roles', grupo:'Administración'},
  {id:'ensayos-metodos', label:'Ensayos y métodos', grupo:'Administración'},
  {id:'ajustes', label:'Ajustes', grupo:'Administración'}
];
/* Acciones (prompt maestro, sección 3). Los mismos identificadores usa el servidor. */
var ACCIONES = [
  {id:'config:laboratorio', label:'Configurar usuarios, ensayos, métodos y flujos'},
  {id:'personal:autorizar', label:'Fichas de personal y autorizaciones de ensayo'},
  {id:'proyectos:editar', label:'Crear proyectos y planes de trabajo'},
  {id:'planes:gestionar', label:'Gestionar planes de trabajo'},
  {id:'actividades:publicar', label:'Asignar y publicar actividades de la semana'},
  {id:'disenos:crear', label:'Crear diseños y asignarlos'},
  {id:'disenos:eliminar', label:'Anular diseños'},
  {id:'resultados:registrar', label:'Registrar ensayos de estado fresco'},
  {id:'roturas:registrar', label:'Registrar elaboración y roturas'},
  {id:'roturas:eliminar', label:'Anular registros de rotura'},
  {id:'informes:aprobar', label:'Aprobar informes'},
  {id:'tnc:cerrar', label:'Cerrar trabajos no conformes'},
  {id:'tnc:reportar', label:'Reportar trabajos no conformes'},
  {id:'inicio:equipo', label:'Ver el Inicio de todo el equipo'},
  {id:'componentes:editar', label:'Crear y editar materiales de diseño'},
  {id:'rr:editar', label:'Crear y editar reportes RR'},
  {id:'evidencias:subir', label:'Subir evidencias fotográficas'},
  {id:'datos:exportar', label:'Exportar datos (Excel / CSV)'},
  {id:'datos:respaldo', label:'Respaldar y restaurar la base completa'}
];
var TODOS_LOS_PERMISOS = PANELES.map(function(p){ return 'ver:' + p.id; }).concat(ACCIONES.map(function(a){ return a.id; }));

var ROLES_DEF = {
  admin: {label:'Administrador', desc:'Configura usuarios, ensayos, métodos y flujos. Puede hacer todo.'},
  lider: {label:'Líder', desc:'Planifica y asigna: crea proyectos y planes, publica la semana, aprueba informes y cierra trabajos no conformes.'},
  tecnico: {label:'Técnico', desc:'Ejecuta: crea diseños (para sí o para otro técnico) y registra los ensayos asignados para los que está autorizado.'}
};
var PERMISOS_VERSION = 2;
var PERMISOS_POR_DEFECTO = {
  admin: TODOS_LOS_PERMISOS.slice(),
  lider: ['ver:inicio','ver:proyectos','ver:disenos','ver:roturas','ver:reporte-rr','ver:etiquetas','ver:thermocrete','ver:equipos','ver:componentes','ver:archivador',
    'ver:planificacion','ver:calendario','ver:personal','ver:documentos','ver:no-conforme','ver:historial',
    'ver:reportes','ver:base-historica','ver:prediccion','ver:asistente','ver:ajustes',
    'personal:autorizar','proyectos:editar','planes:gestionar','actividades:publicar','disenos:crear','disenos:eliminar',
    'resultados:registrar','roturas:registrar','roturas:eliminar','informes:aprobar','tnc:cerrar','tnc:reportar','inicio:equipo',
    'componentes:editar','rr:editar','evidencias:subir','datos:exportar'],
  tecnico: ['ver:inicio','ver:proyectos','ver:disenos','ver:roturas','ver:reporte-rr','ver:etiquetas','ver:thermocrete','ver:equipos','ver:componentes','ver:archivador',
    'ver:planificacion','ver:calendario','ver:personal','ver:documentos','ver:no-conforme','ver:asistente','ver:ajustes',
    'disenos:crear','resultados:registrar','roturas:registrar','tnc:reportar','componentes:editar','rr:editar','evidencias:subir']
};
/* Los permisos guardados de la versión anterior (Administrador / Jefatura / Técnico) se reemplazan por los del prompt maestro */
var permisosPorRol = load('sid_roles_permisos', null);
if(!permisosPorRol || load('sid_roles_version', 1) < PERMISOS_VERSION){
  permisosPorRol = JSON.parse(JSON.stringify(PERMISOS_POR_DEFECTO));
  save('sid_roles_permisos', permisosPorRol);
  save('sid_roles_version', PERMISOS_VERSION);
}
permisosPorRol.admin = TODOS_LOS_PERMISOS.slice(); // el administrador siempre conserva todo
/* Secciones nuevas: quien ya veía la sección de origen también ve la nueva */
[['ver:disenos', 'ver:thermocrete'], ['ver:personal', 'ver:equipos']].forEach(function(par){
  ['lider', 'tecnico'].forEach(function(rol){
    var l = permisosPorRol[rol] || [];
    if(l.indexOf(par[0]) > -1 && l.indexOf(par[1]) === -1){ l.push(par[1]); permisosPorRol[rol] = l; save('sid_roles_permisos', permisosPorRol); }
  });
});
function savePermisosPorRol(){ save('sid_roles_permisos', permisosPorRol); }
/* Con servidor: las acciones las define el servidor (permisos_rol); la visibilidad de secciones sigue la tabla local */
function aplicarPermisosServidor(filas){
  ['lider','tecnico'].forEach(function(rol){
    var ver = (permisosPorRol[rol] || []).filter(function(p){ return p.indexOf('ver:') === 0; });
    var acciones = filas.filter(function(f){ return f.rol === rol; }).map(function(f){ return f.permiso; });
    permisosPorRol[rol] = ver.concat(acciones);
  });
  savePermisosPorRol();
}

/* ================= USUARIOS ================= */
var usuarios = load('sid_usuarios', null);
if(!usuarios){
  // Primer arranque: se crea el administrador con las credenciales que ya usaba el sistema.
  var salAdmin = nuevaSal();
  usuarios = [{id:'u1', usuario:'FSANTOS', nombre:'F. Santos', iniciales:'FS', rol:'admin', activo:true,
    sal:salAdmin, hash:hashPassword('12345678', salAdmin), creado:Date.now(), ultimoAcceso:null}];
  save('sid_usuarios', usuarios);
}
/* Roles de versiones anteriores (Jefatura, y los de prueba ADM, JEF, ANA, TEC, INV, CON) pasan a los del prompt
   maestro: Administrador, Líder y Técnico. Nadie se queda sin acceso. */
var ROL_EQUIVALENTE = {jefatura:'lider', ADM:'admin', JEF:'lider', ANA:'tecnico', TEC:'tecnico', INV:'lider', CON:'lider'};
var rolesCorregidos = false;
usuarios.forEach(function(u){
  if(ROL_EQUIVALENTE[u.rol]){ u.rol = ROL_EQUIVALENTE[u.rol]; rolesCorregidos = true; }
  if(!ROLES_DEF[u.rol]){ u.rol = u.usuario === 'FSANTOS' ? 'admin' : 'tecnico'; rolesCorregidos = true; }
});
if(rolesCorregidos) save('sid_usuarios', usuarios);
function saveUsuarios(){ save('sid_usuarios', usuarios); }
function usuarioPorId(id){ return usuarios.filter(function(u){ return u.id === id; })[0] || null; }
function usuarioPorNombre(nombre){
  var key = String(nombre||'').trim().toUpperCase();
  return usuarios.filter(function(u){ return u.usuario.toUpperCase() === key; })[0] || null;
}

/* ================= SESIÓN ================= */
var usuarioActual = null;
function iniciarSesion(nombre, pass){
  var u = usuarioPorNombre(nombre);
  if(!u || !u.activo) return null;
  if(u.hash !== hashPassword(pass, u.sal)) return null;
  u.ultimoAcceso = Date.now();
  saveUsuarios();
  usuarioActual = u;
  sessionStorage.setItem('sid_sesion', u.id);
  return u;
}
function restaurarSesion(){
  var id = sessionStorage.getItem('sid_sesion');
  var u = id ? usuarioPorId(id) : null;
  if(u && u.activo){ usuarioActual = u; return u; }
  sessionStorage.removeItem('sid_sesion');
  return null;
}
function cerrarSesion(){
  sessionStorage.removeItem('sid_sesion');
  usuarioActual = null;
}
/* Se registra solo dentro del proyecto: en Formatos los permisos de escritura quedan apagados (solo ver) */
var PERMISOS_DE_REGISTRO = ['disenos:crear','disenos:eliminar','resultados:registrar','roturas:registrar','roturas:eliminar','rr:editar'];
function fmtProy(){ return typeof panelActual !== 'undefined' && panelActual === 'proyectos' && typeof expedienteProyecto !== 'undefined' && expedienteProyecto || ''; }
function soloVer(){ return typeof panelActual !== 'undefined' && ['disenos','thermocrete','roturas','reporte-rr'].indexOf(panelActual) > -1; }
function can(permiso){
  if(!usuarioActual) return false;
  if(PERMISOS_DE_REGISTRO.indexOf(permiso) > -1 && soloVer()) return false;
  if(usuarioActual.rol === 'admin') return true;
  return (permisosPorRol[usuarioActual.rol] || []).indexOf(permiso) > -1;
}
function rolLabel(rol){ return (ROLES_DEF[rol] || {label:rol}).label; }
/* Nombre para saludar: si el primer nombre es solo una inicial, se usa completo */
function nombreCorto(u){ var t = String((u && (u.nombre || u.usuario)) || ''), p = t.split(/\s+/)[0]; return p.replace('.', '').length < 2 ? t : p; }
/* Círculo del usuario: solo dos letras, para que siempre quepan */
function avatarIniciales(u){ return inicialesUsuario(u).slice(0, 2); }
function inicialesUsuario(u){
  if(!u) return '';
  if(u.iniciales) return u.iniciales.toUpperCase();
  return (u.nombre||u.usuario).split(/\s+/).map(function(p){ return p.charAt(0); }).join('').slice(0,3).toUpperCase();
}

/* Oculta en toda la interfaz (incluido el contenido que se genera después) los elementos marcados con
   data-perm="..." para los que el usuario no tiene permiso. */
function aplicarPermisos(){
  var faltantes = TODOS_LOS_PERMISOS.filter(function(p){ return !can(p); });
  var css = faltantes.map(function(p){ return '[data-perm="'+p+'"]'; }).join(',');
  var styleEl = document.getElementById('perm-style');
  if(!styleEl){ styleEl = document.createElement('style'); styleEl.id = 'perm-style'; document.head.appendChild(styleEl); }
  styleEl.textContent = css ? css + '{display:none !important;}' : '';
  document.querySelectorAll('.side-nav .nav-item[data-panel]').forEach(function(btn){
    btn.style.display = can('ver:' + btn.dataset.panel) ? '' : 'none';
  });
  document.querySelectorAll('.side-nav .sn-group').forEach(function(g){
    var visibles = Array.prototype.some.call(g.querySelectorAll('.nav-item'), function(b){ return b.style.display !== 'none'; });
    g.style.display = visibles ? '' : 'none';
  });
  document.body.dataset.rol = usuarioActual ? usuarioActual.rol : '';
}
function exigir(permiso, mensaje){
  if(can(permiso)) return true;
  toast(PERMISOS_DE_REGISTRO.indexOf(permiso) > -1 && soloVer() ? 'Se registra dentro del proyecto' : mensaje || 'Tu rol no tiene permiso para esta acción');
  return false;
}
