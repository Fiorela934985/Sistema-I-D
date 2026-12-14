/* Sistema I+D — Thermocrete: monitoreo de fraguado (comparar curvas, archivador, ranking y control de calidad).
   Cálculos del programa «Monitoreo de fraguado» del laboratorio, sin cambios. Los ensayos se guardan en ensayosThermo
   y al vincularlos a una réplica pasan sus tiempos a Estado fresco. Va en shadow DOM para no mezclar estilos. */
(function(){
'use strict';
const raiz=document.getElementById('tc-root').attachShadow({mode:'open'});
raiz.innerHTML=String.raw`<style>
:host{
  --celeste:#0a8fbf;--celeste-d:#0a7fab;--celeste-l:#e6f5fb;
  --verde:#4caf3e;--verde-d:#2e7d22;--verde-l:#edf7eb;
  --ink:#1d2327;--ink-2:#55606a;--mut:#8b959c;--line:#e2e7ea;--line-2:#f0f3f5;
  --warn:#a36b00;--warn-l:#fff5dc;--bad:#c62828;--bad-l:#fdecec;
}
*{box-sizing:border-box;min-width:0}
.fg{font-family:Arial,Helvetica,sans-serif;color:var(--ink);font-size:14px;font-variant-numeric:tabular-nums}
button,input,select{font:inherit;color:inherit}
button{cursor:pointer}
.hide{display:none!important}

.b{border:1px solid var(--line);background:#fff;border-radius:6px;padding:8px 14px;font-size:13px;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.b:hover{border-color:var(--celeste);color:var(--celeste-d)}
.b.cel{background:var(--celeste);border-color:var(--celeste);color:#fff;font-weight:bold}
.b.cel:hover{background:var(--celeste-d);color:#fff}
.b.sm{padding:6px 11px;font-size:12.5px}
.b svg{width:15px;height:15px}
select.s{border:1px solid var(--line);border-radius:6px;padding:7px 28px 7px 10px;font-size:13px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%2355606a' stroke-width='1.5' fill='none'/%3E%3C/svg%3E") no-repeat right 10px center;appearance:none;max-width:320px}

/* ===== Secciones ===== */
.sec-h{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--line)}
.sec-h h2{margin:0;font-size:16px;font-weight:bold;display:flex;align-items:center;gap:10px}
.sec-h h2 .num{width:24px;height:24px;border-radius:50%;background:var(--verde);color:#fff;font-size:12.5px;display:grid;place-items:center}
.sec-h .r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.lbl{font-size:12.5px;color:var(--ink-2)}
.tabs{display:inline-flex;border:1px solid var(--line);border-radius:6px;overflow:hidden}
.tabs button{border:0;background:#fff;padding:7px 14px;font-size:13px;color:var(--ink-2);border-right:1px solid var(--line)}
.tabs button:last-child{border-right:0}
.tabs button.on{background:var(--celeste);color:#fff;font-weight:bold}

/* ===== 1. Resumen ===== */
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);border-radius:8px}
@media(max-width:900px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
.k{padding:14px 18px;border-right:1px solid var(--line)}
.k:last-child{border-right:0}
@media(max-width:900px){.k:nth-child(2){border-right:0}.k:nth-child(-n+2){border-bottom:1px solid var(--line)}}
.k .l{font-size:12px;color:var(--ink-2)}
.k .v{font-size:26px;font-weight:bold;margin-top:4px}
.k .v small{font-size:13px;font-weight:normal;color:var(--ink-2);margin-left:3px}
.k .d{font-size:12px;color:var(--ink-2);margin-top:3px;display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.k.c .v{color:var(--celeste-d)}.k.g .v{color:var(--verde-d)}
.sq{width:10px;height:10px;border-radius:2px;flex:none;display:inline-block}

/* ===== 2. Curvas ===== */
.mon{display:grid;grid-template-columns:minmax(0,1fr) 280px;border:1px solid var(--line);border-radius:8px}
@media(max-width:1100px){.mon{grid-template-columns:minmax(0,1fr) 230px}}
@media(max-width:700px){.mon{grid-template-columns:1fr}}
.stage{padding:14px 16px 12px;border-right:1px solid var(--line)}
@media(max-width:700px){.stage{border-right:0;border-bottom:1px solid var(--line)}}
.help{font-size:12.5px;color:var(--ink-2);margin:0 0 6px;min-height:16px}
.chart-wrap{position:relative;height:clamp(420px,60vh,660px)}
.chart-wrap canvas{cursor:default}
.chart-wrap.movible canvas{cursor:grab}
.chart-wrap.moviendo canvas{cursor:grabbing}
.stage,.chart-wrap,.ctl,.nav2,.det-c{-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.chart-wrap canvas,.det-c canvas{touch-action:pan-y}
.nav2{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px}
.tabs.sm button{padding:5px 11px;font-size:12px}
.tabs button:disabled{opacity:.35;cursor:default}
.pan-w{flex:1;min-width:200px;display:flex;align-items:center;gap:6px}
.pan-w.off{opacity:.4;pointer-events:none}
.pan{flex:1;min-width:120px;accent-color:var(--celeste)}
.pan-b{width:28px;height:28px;border:1px solid var(--line);border-radius:8px;background:#fff;font-size:18px;line-height:1;color:var(--ink-2);display:grid;place-items:center;flex:none}
.pan-b:hover{border-color:var(--celeste);color:var(--celeste-d)}
.pan-t{font-size:12px;color:var(--ink-2);min-width:104px;text-align:right;white-space:nowrap}
.ctl{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-top:10px;margin-top:6px;border-top:1px solid var(--line-2)}
.pb{width:34px;height:34px;border-radius:50%;border:0;background:var(--verde);color:#fff;display:grid;place-items:center;flex:none}
.pb:hover{background:var(--verde-d)}
.pb svg{width:13px;height:13px}
.clock{font-size:15px;font-weight:bold;min-width:58px}
.range{flex:1;min-width:140px;accent-color:var(--verde)}
.sp{display:inline-flex;border:1px solid var(--line);border-radius:5px;overflow:hidden}
.sp button{border:0;background:#fff;font-size:12px;color:var(--ink-2);padding:4px 8px}
.sp button.on{background:var(--verde);color:#fff}
.live{font-size:12px;color:var(--mut);display:inline-flex;align-items:center;gap:6px;min-width:120px}
.live i{width:8px;height:8px;border-radius:50%;background:#c4cbd0}
.live.on{color:var(--verde-d);font-weight:bold}
.live.on i{background:var(--verde);animation:bl 1s steps(2) infinite}
@keyframes bl{50%{opacity:.2}}
.keys{font-size:12px;color:var(--ink-2);display:flex;gap:12px}
.keys span{display:inline-flex;align-items:center;gap:4px}
.keys svg{width:9px;height:9px}
.opt{position:relative;margin-left:auto}
.opt-p{position:absolute;right:0;bottom:calc(100% + 8px);z-index:20;background:#fff;border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:12px 14px;width:250px;display:flex;flex-direction:column;gap:10px;font-size:13px}
.opt-p label{display:flex;align-items:center;justify-content:space-between;gap:10px}
.opt-p input[type=checkbox]{accent-color:var(--verde);width:15px;height:15px}
.opt-p input[type=number]{width:64px;border:1px solid var(--line);border-radius:5px;padding:4px 6px;text-align:right}
.opt-p hr{border:0;border-top:1px solid var(--line-2);margin:0}
.opt-p .lk{border:0;background:none;padding:0;color:var(--celeste-d);text-align:left}

.ch{display:flex;flex-direction:column}
.ch-h{padding:14px 14px 10px;border-bottom:1px solid var(--line)}
.ch-h .r{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}
.ch-h b{font-size:14px}
.ch-h .t{font-size:12px;color:var(--celeste-d);font-weight:bold}
.ch-h select{width:100%;max-width:none}
.ch-list{overflow:auto;flex:1;max-height:clamp(380px,56vh,620px)}
@media(max-width:700px){.ch-list{max-height:none}}
.cr{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--line-2);cursor:pointer}
.cr:hover{background:var(--celeste-l)}
.cr.off .inf,.cr.off .val{opacity:.35}
.cb{width:16px;height:16px;border-radius:3px;border:2px solid;display:grid;place-items:center}
.cb svg{width:10px;height:10px}
.cr .inf{text-align:left}
.cr .n{font-size:13px;font-weight:bold;display:flex;align-items:center;gap:6px}
.cr .n span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr .n .pt{margin-left:0;flex:none}
.cr .s{font-size:11.5px;color:var(--ink-2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr .val{text-align:right;white-space:nowrap}
.cr .val b{font-size:16px}
.cr .val small{font-size:11px;color:var(--ink-2);margin-left:2px}
.ch-f{display:flex;justify-content:space-between;gap:8px;padding:10px 14px;border-top:1px solid var(--line)}
.lk{border:0;background:none;padding:0;font-size:12.5px;color:var(--celeste-d)}
.lk:hover{text-decoration:underline}
.lk.red{color:var(--bad)}



/* ===== Vistas ===== */
.ch-x{border:0;background:none;color:var(--mut);font-size:16px;line-height:1;padding:2px 4px;border-radius:4px}
.ch-x:hover{background:#fdecec;color:var(--bad)}
.ch-empty{padding:18px 14px;font-size:12.5px;color:var(--ink-2)}
.tag-m{font-size:10px;font-weight:bold;color:#fff;background:#e08a00;border-radius:3px;padding:1px 5px;margin-left:6px;vertical-align:1px}

/* ===== Archivador ===== */
.arch-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.arch-top h2{margin:0;font-size:16px}
.crumb{font-size:14px;color:var(--ink-2)}
.crumb a{color:var(--celeste-d);cursor:pointer;text-decoration:none}
.crumb a:hover{text-decoration:underline}
.crumb b{color:var(--ink)}
.search{margin-left:auto;border:1px solid var(--line);border-radius:6px;padding:8px 12px;width:260px;font-size:13px}
.folders{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
.fold{border:1px solid var(--line);border-radius:8px;padding:16px;cursor:pointer;display:flex;gap:14px;align-items:center;background:#fff;transition:.15s}
.fold:hover{border-color:var(--celeste);background:var(--celeste-l)}
.fold svg{width:40px;height:40px;flex:none}
.fold b{display:block;font-size:14px}
.fold small{display:block;font-size:12px;color:var(--ink-2);margin-top:3px}
.arch-act{display:flex;gap:8px;align-items:center;margin:0 0 10px;flex-wrap:wrap}
.arch-act .lbl{margin-right:auto}
td.ck,th.ck{width:36px;text-align:center}
td.ck input,th.ck input{accent-color:var(--verde);width:15px;height:15px}
.acts{display:flex;gap:6px;justify-content:flex-end}
.acts button{border:1px solid var(--line);background:#fff;border-radius:5px;padding:4px 9px;font-size:12px}
.acts button:hover{border-color:var(--celeste);color:var(--celeste-d)}
.acts button.del:hover{border-color:var(--bad);color:var(--bad)}
.cmpdot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--verde);margin-left:6px}

/* ===== Detalle de ensayo ===== */
.det{position:fixed;inset:0;z-index:70;background:rgba(29,35,39,.35);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:28px 16px}
.det.show{display:flex}
.det-in{background:#fff;border-radius:10px;width:min(1180px,100%);box-shadow:0 20px 60px rgba(0,0,0,.25)}
.det-h{display:flex;align-items:flex-start;gap:12px;padding:16px 20px;border-bottom:3px solid var(--celeste);flex-wrap:wrap}
.det-h .t{flex:1}
.det-h h3{margin:0;font-size:18px;display:flex;align-items:center;gap:8px}
.det-h p{margin:3px 0 0;font-size:12.5px;color:var(--ink-2)}
.mk{display:inline-flex;border:1px solid var(--line);border-radius:6px;overflow:hidden}
.mk button{border:0;background:#fff;padding:8px 14px;font-size:13px;color:var(--ink-2)}
.mk button+button{border-left:1px solid var(--line)}
.mk button.on.fi{background:var(--verde);color:#fff;font-weight:bold}
.mk button.on.ff{background:var(--celeste);color:#fff;font-weight:bold}
.ib{width:36px;height:36px;border:1px solid var(--line);border-radius:6px;background:#fff;display:grid;place-items:center;color:var(--ink-2)}
.ib:hover{border-color:var(--celeste);color:var(--celeste-d)}
.ib.x:hover{border-color:var(--bad);color:var(--bad)}
.ib svg{width:16px;height:16px}
.dk{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;padding:16px 20px 6px}
@media(max-width:900px){.dk{grid-template-columns:repeat(3,minmax(0,1fr))}}
.dk div{background:#f3f6f8;border-radius:8px;padding:11px 14px}
.dk div.fi{background:var(--verde-l)}.dk div.ff{background:var(--celeste-l)}
.dk span{display:block;font-size:11px;font-weight:bold;color:var(--ink-2);text-transform:uppercase;letter-spacing:.3px}
.dk b{display:block;font-size:21px;margin-top:4px}
.dk div.fi b{color:var(--verde-d)}.dk div.ff b{color:var(--celeste-d)}
.dk small{display:block;font-size:11px;color:var(--ink-2);margin-top:2px}
.det-c{position:relative;height:420px;margin:8px 20px 0}
.det-c canvas{cursor:default}
.det-c.marking canvas{cursor:crosshair}
.hint{position:absolute;right:14px;top:8px;background:var(--celeste-l);color:var(--celeste-d);font-size:12px;font-weight:bold;padding:5px 10px;border-radius:6px;pointer-events:none}
.det-b{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px;padding:14px 20px 22px}
@media(max-width:900px){.det-b{grid-template-columns:1fr}}
.det-b h4{margin:10px 0 6px;font-size:12px;color:var(--verde-d);text-transform:uppercase;letter-spacing:.4px}
.dl{display:grid;grid-template-columns:1fr auto;margin:0}
.dl dt,.dl dd{margin:0;padding:6px 0;border-bottom:1px solid var(--line-2);font-size:12.5px}
.dl dt{color:var(--ink-2)}
.dl dd{text-align:right;padding-left:12px;font-weight:bold}

/* ===== 3. Resultados ===== */
.bar2{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.bar2 .r{margin-left:auto;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.bar2 input[type=number]{width:54px;border:1px solid var(--line);border-radius:5px;padding:6px;text-align:right}
.ts{overflow:auto;border:1px solid var(--line);border-radius:8px}
table{border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap}
thead th{background:var(--celeste);color:#fff;font-weight:bold;font-size:12px;text-align:left;padding:9px 12px}
td{padding:9px 12px;border-bottom:1px solid var(--line-2)}
tbody tr{cursor:pointer}
tbody tr:nth-child(even) td{background:#fafcfd}
tbody tr:hover td{background:var(--celeste-l)}
tbody tr:last-child td{border-bottom:0}
.n{text-align:right}
.best{color:var(--verde-d);font-weight:bold}
.ret{color:var(--warn)}.acc{color:var(--verde-d)}
.pt{font-size:10.5px;background:var(--verde);color:#fff;border-radius:3px;padding:1px 5px;margin-left:6px;font-weight:bold}
.foot{font-size:12px;color:var(--mut);margin:10px 0 0;line-height:1.5}
.rkb{display:inline-block;height:10px;border-radius:2px;vertical-align:middle}
td.bw{width:28%}
td.pos{width:40px;font-weight:bold;color:var(--ink-2)}
tr.first td.pos{color:var(--verde-d)}
.q{display:inline-flex;align-items:center;gap:6px;font-size:12.5px}
.q i{width:9px;height:9px;border-radius:50%;flex:none}
.q.na i{background:#c4cbd0}.q.na{color:var(--mut)}
.src{font-size:10px;font-weight:bold;color:var(--celeste-d);border:1px solid #9fd3e6;border-radius:3px;padding:0 4px;margin-left:6px;vertical-align:1px}
.q.ok i{background:var(--verde)}.q.warn i{background:#e0a100}.q.bad i{background:var(--bad)}
.st{font-size:12px;font-weight:bold;padding:3px 9px;border-radius:4px}
.st.ok{background:var(--verde-l);color:var(--verde-d)}.st.warn{background:var(--warn-l);color:var(--warn)}.st.bad{background:var(--bad-l);color:var(--bad)}

/* ===== Vacío ===== */
.empty{border:2px dashed #b8dcea;border-radius:10px;padding:90px 20px;text-align:center;cursor:pointer;background:#fff}
.empty:hover{border-color:var(--celeste);background:var(--celeste-l)}
.empty h2{margin:0 0 6px;font-size:19px}
.empty p{margin:0 0 18px;color:var(--ink-2)}
.veil{position:fixed;inset:0;z-index:80;background:rgba(232,246,251,.9);border:3px dashed var(--celeste);display:none;align-items:center;justify-content:center;font-size:19px;font-weight:bold;color:var(--celeste-d)}
.veil.show{display:flex}

@media(max-width:640px){.opt{margin-left:0}.opt-p{right:auto;left:0}}
@media(prefers-reduced-motion:reduce){.live.on i{animation:none}}

/* ===== Dentro del Sistema I+D ===== */
:host{display:block}
.fg{background:#fff;border-radius:20px;padding:18px 22px 26px;box-shadow:0 12px 26px -24px rgba(20,90,120,.5)}
main{display:flex;flex-direction:column}
.barra{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:20px}
.views{display:inline-flex;gap:6px;margin-right:auto}
.views button{border:0;background:var(--celeste-l);border-radius:12px;padding:10px 18px;font-size:14px;font-weight:bold;color:var(--celeste-d)}
.views button.on,.tabs button.on{background:linear-gradient(120deg,#0a7fab,#0b8f9c);color:#fff}
.b,select.s,.search,.tabs,.mk,.ib{border-radius:11px}
.kpis,.mon,.ts,.fold,.dk div{border-radius:16px}
.b.cel{background:#0a7fab;border-color:#0a7fab}
thead th{background:#0a7fab}
.det-in{border-radius:20px;overflow:hidden}
.det{z-index:4000}.veil{z-index:4001;border-radius:0}
.vin{display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding:12px 20px 0;font-size:12.5px;color:var(--ink-2)}
.vin select{margin-left:6px;color:var(--ink)}
.n-arch{font-weight:normal}
button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--celeste);outline-offset:2px}
.asg-l{padding:6px 20px}
.asg-r{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 120px;gap:8px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line-2)}
.asg-r:last-child{border-bottom:0}
.asg-n b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.asg-n small{display:block;color:var(--mut);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.asg-r select.s{max-width:none;width:100%}
.asg-cab{font-size:11.5px;color:var(--mut);padding-bottom:0;border-bottom:0}
.asg-f{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 18px;border-top:1px solid var(--line)}
@media(max-width:700px){.asg-r{grid-template-columns:1fr 1fr}.asg-n{grid-column:1/-1}.asg-cab{display:none}}
@media(max-width:640px){.fg{padding:12px}.det{padding:8px}.vin select{max-width:200px}}
</style><div class="fg"><input type="file" id="file" accept=".txt,.pdf,.csv,.xlsx,.xls,text/plain,application/pdf" multiple hidden>
<div class="veil" id="veil">Suelta los archivos aquí</div>
<div class="barra"><nav class="views" id="views"><button data-v="cmp" class="on">Comparar</button><button data-v="arch">Archivador<span id="n-arch"></span></button></nav>
<button class="b" id="btn-png">Descargar gráfico</button><button class="b" id="btn-csv">Descargar resultados</button><button class="b cel" id="btn-up">Cargar archivos</button></div>
<main>
  <!-- ======== COMPARAR ======== -->
  <div id="v-cmp">
    <section class="empty" id="empty">
      <h2>No hay ensayos en comparación</h2>
      <p>Suelta aquí los TXT o PDF del ThermoCrete, o elige ensayos del Archivador.</p>
      <span class="b cel">Seleccionar archivos</span>
    </section>

    <div id="work" class="hide" style="display:flex;flex-direction:column;gap:26px">
      <section>
        <div class="sec-h"><h2><span class="num">1</span>Resumen</h2></div>
        <div class="kpis" id="kpis"></div>
      </section>

      <section>
        <div class="sec-h">
          <h2><span class="num">2</span><span id="ttl">Curvas de temperatura</span></h2>
          <div class="tabs" id="t-mode"><button data-v="T" class="on">Temperatura</button><button data-v="rate">Velocidad de calentamiento</button></div>
        </div>
        <div class="mon">
          <div class="stage">
            <p class="help" id="help"></p>
            <div class="chart-wrap" id="cwrap"><canvas id="chart"></canvas></div>
            <div class="nav2">
              <span class="lbl">Ver</span>
              <div class="tabs sm" id="t-win"><button data-v="" class="on">Todo</button><button data-v="12">12 h</button><button data-v="6">6 h</button><button data-v="3">3 h</button></div>
              <div class="pan-w" id="pan-w"><button class="pan-b" data-pan="-1" aria-label="Mover a la izquierda">&#8249;</button><input type="range" class="pan" id="pan" min="0" max="1000" value="0" aria-label="Desplazar el gráfico"><button class="pan-b" data-pan="1" aria-label="Mover a la derecha">&#8250;</button><span class="pan-t" id="pan-t"></span></div>
            </div>
            <div class="ctl">
              <button class="pb" id="btn-play" title="Reproducir"></button>
              <span class="clock" id="clock">00:00</span>
              <input type="range" class="range" id="prog" min="0" max="1000" value="1000">
              <span class="keys" style="margin-left:auto"><span><svg viewBox="0 0 10 10"><rect x="0" y="0" width="3" height="10" fill="#55606a"/></svg>Inicio de fragua (línea continua)</span><span><svg viewBox="0 0 10 10"><rect x="0" y="0" width="3" height="4" fill="#55606a"/><rect x="0" y="6" width="3" height="4" fill="#55606a"/></svg>Fin de fragua (línea punteada)</span></span>
            </div>
          </div>
          <aside class="ch">
            <div class="ch-h">
              <div class="r"><b>En comparación</b><span class="t" id="ch-t">T máx</span></div>
              <button class="b sm" id="btn-add" style="width:100%;justify-content:center">+ Agregar desde el Archivador</button>
            </div>
            <div class="ch-list" id="ch-list"></div>
            <div class="ch-f"><span></span><button class="lk red" id="btn-clear">Vaciar comparación</button></div>
          </aside>
        </div>
      </section>

      <section>
        <div class="sec-h">
          <h2><span class="num">3</span>Resultados</h2>
          <div class="r">
            <div class="tabs" id="t-ana"><button data-v="res" class="on">Tabla</button><button data-v="rank">Ranking</button><button data-v="qc">Control de calidad</button></div>
            <button class="b sm" id="btn-copy">Copiar</button><button class="b sm" id="btn-dl">Descargar</button>
          </div>
        </div>
        <div class="bar2 hide" id="bar-res"></div>
        <div class="bar2 hide" id="bar-rank"><span class="lbl">Ordenar por</span><select class="s" id="sel-rank"></select></div>
        <div class="ts" id="tbl"></div>
        <p class="foot" id="foot"></p>
      </section>
    </div>
  </div>

  <!-- ======== ARCHIVADOR ======== -->
  <div id="v-arch" class="hide">
    <div class="arch-top">
      <div class="crumb" id="crumb"></div>
      <input class="search" id="q" type="search" placeholder="Buscar por Mix ID, nombre o proyecto">
    </div>
    <div id="arch"></div>
  </div>
</main>
<div class="det" id="det"><div class="det-in" id="det-in"></div></div>
<div class="det" id="asg"><div class="det-in" id="asg-in" style="width:min(860px,100%)"></div></div></div>`;
const PALETTE=['#0099cc','#4caf3e','#1c3f94','#e08a00','#c62828','#7b3fa0','#00897b','#8d6e63','#d81b60','#455a64','#9e9d24','#5d4037'];
const AGE=12,T0=-10,EA_R=40000/8.314;
const S={curves:[],mode:'T',xRef:'mix',marks:true,smooth:true,trim:true,showRef:false,xMax:null,zoom:null,frI:21,frF:42,ana:'res',rank:'fi',hl:null,view:'cmp',folder:null,q:'',det:null,mark:null};
const play={on:false,t:null,speed:2,last:0,raf:0};
let chart=null,hoverX=null,dragStart=null,dragNow=null,P=new Map();

const $=id=>raiz.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
function fmtH(h){if(h==null||!isFinite(h))return '—';const m=Math.round(h*60);const s=m<0?'-':'';const a=Math.abs(m);return s+pad(Math.floor(a/60))+':'+pad(a%60);}
function fmtD(h){if(h==null||!isFinite(h))return '—';const m=Math.round(h*60);if(m===0)return '0 min';const s=m>0?'+':'−';const a=Math.abs(m);return a<60?`${s}${a} min`:`${s}${Math.floor(a/60)} h ${pad(a%60)}`;}
const fmt=(v,d=1)=>v==null||!isFinite(v)?'—':v.toFixed(d);
const fmtS=(v,d=1)=>v==null||!isFinite(v)?'—':(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const num=s=>s==null?NaN:parseFloat(String(s).trim().replace(',','.'));
const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;};
const IC={
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/></svg>',
  chk:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>'
};
/* ============ Lectura TXT ============ */
function parseTC(text,fileName){
  const lines=text.split(/\r?\n/);const meta={};let inData=false,header=null;const t=[],tc=[],tr=[];let iT=0,iC=1,iR=2;
  for(const raw of lines){
    const line=raw.trim();if(!line)continue;
    if(/^\*+\s*data start/i.test(line)){inData=true;continue;}
    if(/^\*+\s*data end/i.test(line)){inData=false;continue;}
    if(line.startsWith('***'))continue;
    if(inData){
      let parts=raw.split('\t');if(parts.length<2)parts=raw.split(/;|\s{2,}/);
      if(!header){header=parts.map(s=>s.trim());const f=re=>header.findIndex(h=>re.test(h));iT=Math.max(0,f(/^time/i));const c=f(/tcell|t\s*celda|temp/i);iC=c>=0?c:1;iR=f(/tref/i);continue;}
      const x=num(parts[iT]),y=num(parts[iC]);if(!isFinite(x)||!isFinite(y))continue;
      t.push(x);tc.push(y);tr.push(iR>=0?num(parts[iR]):NaN);
    }else{const p=raw.split('\t');if(p.length>=2)meta[p[0].trim()]=p.slice(1).join(' ').trim();else if(!meta._software)meta._software=line;}
  }
  if(t.length<5)throw new Error('sin datos');
  const hd=header?(header[iT]||''):'';const unit=/min/i.test(hd)?60:/\bh\b|hour|hora/i.test(hd)?3600:1;
  let offsetH=0;const dS=new Date((meta['Start Date']||'')+'T'+(meta['Start Time']||'00:00'));const dM=new Date((meta['Mix Date']||'')+'T'+(meta['Mix Time']||'00:00'));
  if(!isNaN(dS)&&!isNaN(dM))offsetH=(dS-dM)/3.6e6;
  const info=(meta['Addl Info 3']||'').replace(/\s+/g,' ').trim();
  return {id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),file:fileName,meta,t:t.map(v=>v*unit),tc,tr,offsetH,
    label:info||meta['Mix ID']||fileName.replace(/\.txt$/i,''),proj:(meta['Addl Info 1']||'').trim()||'Sin proyecto',visible:true,color:null};
}

/* ============ Cálculos ============ */
function rateSeries(c,base){const n=c.t.length,out=new Array(n).fill(null),w=1800;let a=0,b=0;for(let i=0;i<n;i++){while(c.t[a]<c.t[i]-w)a++;while(b<n-1&&c.t[b+1]<=c.t[i]+w)b++;const dt=(c.t[b]-c.t[a])/3600;if(dt>=0.5)out[i]=(base[b]-base[a])/dt;}return out;}
function smoothArr(ys,k){const n=ys.length,o=new Array(n);for(let i=0;i<n;i++){let s=0,q=0;for(let j=Math.max(0,i-k);j<=Math.min(n-1,i+k);j++){if(ys[j]!=null&&isFinite(ys[j])){s+=ys[j];q++;}}o[i]=q?s/q:null;}return o;}
function ratePeaks(c,rate,i0,rMax){
  if(rMax==null||rMax<=0)return 1;const pk=[];const w=2700;
  for(let i=i0;i<rate.length;i++){const v=rate[i];if(v==null||v<0.5*rMax)continue;let mx=true;
    for(let j=i-1;j>=0&&c.t[i]-c.t[j]<=w;j--)if(rate[j]!=null&&rate[j]>v){mx=false;break;}
    if(mx)for(let j=i+1;j<rate.length&&c.t[j]-c.t[i]<=w;j++)if(rate[j]!=null&&rate[j]>=v){mx=false;break;}
    if(mx)pk.push(i);}
  let n=pk.length?1:0;
  for(let k=1;k<pk.length;k++){const a=pk[k-1],b=pk[k];if(c.t[b]-c.t[a]<3600)continue;let mn=Infinity;for(let j=a;j<=b;j++)if(rate[j]!=null&&rate[j]<mn)mn=rate[j];if(mn<=0.85*Math.min(rate[a],rate[b]))n++;}
  return n;
}
function metrics(c){
  const T=c.tc,n=T.length,off=c.offsetH;
  let iMax=0;for(let i=1;i<n;i++)if(T[i]>T[iMax])iMax=i;
  let i0=0;while(i0<iMax&&c.t[i0]<1800)i0++;
  let iMin=i0;for(let i=i0+1;i<=iMax;i++)if(T[i]<T[iMin])iMin=i;
  const tMin=T[iMin],tMax=T[iMax],rise=tMax-tMin;
  const cross=f=>{const g=tMin+f*rise;for(let i=iMin+1;i<=iMax;i++){if(T[i]>=g){const t0=c.t[i-1],t1=c.t[i],y0=T[i-1],y1=T[i];return (y1===y0?t1:t0+(g-y0)*(t1-t0)/(y1-y0))/3600+off;}}return null;};
  const rate=rateSeries(c,T);let iR=-1;for(let i=i0;i<=iMax;i++)if(rate[i]!=null&&(iR<0||rate[i]>rate[iR]))iR=i;
  const fi=cross(S.frI/100),ff=cross(S.frF/100);
  let M=0,te=0,TI=0;const acc=(Tm,Tr,dt)=>{M+=Math.max(0,Tm-T0)*dt;te+=Math.exp(-EA_R*(1/(Tm+273.15)-1/293.15))*dt;if(isFinite(Tr))TI+=(Tm-Tr)*dt;};
  acc(T[i0],c.tr[i0],Math.min(off,AGE));
  for(let i=1;i<n;i++){const a0=off+c.t[i-1]/3600;if(a0>=AGE)break;const a1=Math.min(off+c.t[i]/3600,AGE);const dt=a1-a0;if(dt>0)acc((T[i-1]+T[i])/2,(c.tr[i-1]+c.tr[i])/2,dt);}
  const endAge=off+c.t[n-1]/3600;const trv=c.tr.filter(v=>isFinite(v));const rMax=iR>=0?rate[iR]:null;
  const R={tIni:T[i0],tMin,hMin:c.t[iMin]/3600+off,tMax,rise,hMax:c.t[iMax]/3600+off,fi,ff,intv:fi!=null&&ff!=null?ff-fi:null,
    rMax,hR:iR>=0?c.t[iR]/3600+off:null,M12:M,te12:te,TI12:TI,ageOk:endAge>=AGE,endAge,dur:c.t[n-1]/3600,n,
    peakOk:iMax<n-3&&(tMax-T[n-1])>=0.3,trRange:trv.length?Math.max(...trv)-Math.min(...trv):null,peaks:ratePeaks(c,rate,i0,rMax)};
  if(c.eq){const q=c.eq;if(q.tmax!=null&&isFinite(q.tmax)){R.tMax=q.tmax;R.rise=q.tmax-R.tMin;}if(q.hMax!=null)R.hMax=q.hMax;if(q.fi!=null)R.fi=q.fi;if(q.ff!=null)R.ff=q.ff;R.intv=R.fi!=null&&R.ff!=null?R.ff-R.fi:null;R.peakOk=R.hMax!=null&&R.hMax<off+c.t[n-1]/3600-0.3;}
  R.fiSrc=R.ffSrc=c.previo?'guardada':c.eq?'equipo':'auto';
  if(c.manual){if(c.manual.fi!=null){R.fi=c.manual.fi;R.fiSrc='manual';}if(c.manual.ff!=null){R.ff=c.manual.ff;R.ffSrc='manual';}R.intv=R.fi!=null&&R.ff!=null?R.ff-R.fi:null;}
  R.fiAuto=fi;R.ffAuto=ff;R.lvI=tMin+S.frI/100*rise;R.lvF=tMin+S.frF/100*rise;
  return R;
}
function seriesRaw(c){if(S.mode==='T')return c.tc;if(S.mode==='dT')return c.tc.map((v,i)=>isFinite(c.tr[i])?v-c.tr[i]:null);return rateSeries(c,c.tc);}
const toX=(c,h)=>h==null?null:(S.xRef==='mix'?h:h-c.offsetH);
function prep(){
  P=new Map();
  vis().forEach((c,i)=>{c.color=PALETTE[i%PALETTE.length];});
  for(const c of S.curves){
    const xs=c.t.map(v=>v/3600+(S.xRef==='mix'?c.offsetH:0));
    let ys=seriesRaw(c);if(S.smooth)ys=smoothArr(ys,S.mode==='rate'?4:2);
    let s=0;const cut=S.mode==='rate'?2400:600;if(S.trim||S.mode==='rate')while(s<c.t.length-2&&c.t[s]<cut)s++;
    P.set(c.id,{xs:xs.slice(s),ys:ys.slice(s),tr:c.tr.slice(s),m:metrics(c)});
  }
}
function interpXY(xs,ys,x){const n=xs.length;if(!n||x<xs[0]||x>xs[n-1])return null;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(xs[m]<=x)lo=m;else hi=m;}const y0=ys[lo],y1=ys[hi];if(y0==null||y1==null)return y0??y1;return xs[hi]===xs[lo]?y0:y0+(y1-y0)*(x-xs[lo])/(xs[hi]-xs[lo]);}

/* ============ Archivo: los ensayos del sistema (se sincronizan con el laboratorio) ============ */
/* Las lecturas se guardan completas, como diferencias en milésimas, para que ocupen poco */
const empaca=a=>{let p=0;return a.map(v=>{if(v==null||!isFinite(v))return '';const k=Math.round(v*1000),d=k-p;p=k;return d;}).join(',');};
const desempaca=s=>{let p=0;return String(s||'').split(',').map(x=>x===''?NaN:(p+=Number(x))/1000);};
const CMP='sid_fraguas_cmp';
function guardarCmp(){let a=[];try{a=JSON.parse(localStorage.getItem(CMP))||[];}catch(e){}localStorage.setItem(CMP,JSON.stringify(a.filter(id=>!byId(id)).concat(vis().map(c=>c.id))));}
const origen=c=>c.src==='pdf'?'PDF':c.previo?'Excel':'TXT';
const enPanel=()=>panelActual==='thermocrete'||(!!fmtProy()&&expedienteTab==='thermo');
function otroFormato(f){abrirImportarThermo('');tcCargarArchivo(f);}
function aCurva(e){
  const c={id:e.id,file:e.archivo||'',label:e.label||e.titulo||e.diseno,proj:e.proyecto||'Sin proyecto',diseno:e.diseno||'',rep:e.rep||0,color:null};
  if(e.serie){
    Object.assign(c,{src:e.src||'',meta:e.meta||{},t:desempaca(e.serie.t),tc:desempaca(e.serie.tc),offsetH:e.offsetH||0});
    c.tr=e.serie.tr?desempaca(e.serie.tr):c.t.map(()=>NaN);
    if(e.eq)c.eq=e.eq;if(e.manual)c.manual=e.manual;
    return c;
  }
  /* ensayos importados con la versión anterior: conservan la fragua con que se guardaron */
  const p=e.puntos||[],f=e.fragua||{},k=e.calc||{},h0=p.length?p[0][0]:0;
  Object.assign(c,{previo:true,label:e.diseno+' · R'+((e.rep||0)+1),meta:{'Mix ID':e.id,'Test Cell':e.canal||'','Mix Date':(e.contacto||'').slice(0,10),'Mix Time':(e.contacto||'').slice(11,16)},
    t:p.map(q=>(q[0]-h0)*3600),tc:p.map(q=>q[1]),tr:p.map(()=>NaN),offsetH:h0});
  const b=e.base||(f.metodo==='manual'?{}:{fi:f.ini,ff:f.fin});
  c.eq={fi:b.fi,ff:b.ff,tmax:k.tmax,hMax:k.hmax,ct:[]};
  c.manual=e.manual||(f.metodo==='manual'&&!e.base?{fi:f.ini,ff:f.fin}:undefined);if(!c.manual)delete c.manual;
  return c;
}
function resumen(c,e){
  const m=metrics(c),man=m.fiSrc==='manual'||m.ffSrc==='manual',r1=v=>v==null?null:Math.round(v*10)/10;
  if(!e.serie&&!e.base)e.base=e.fragua&&e.fragua.metodo!=='manual'?{fi:e.fragua.ini,ff:e.fragua.fin}:{};
  e.fragua={ini:m.fi,fin:m.ff,metodo:man?'manual':c.src==='pdf'?'equipo':'fracciones'};
  e.calc={tmin:r1(m.tMin),tmax:r1(m.tMax),hmax:m.hMax,hmin:m.hMin,dt:r1(m.rise)};
  if(c.manual)e.manual=c.manual;else delete e.manual;
}
function guardar(c){
  const e=tcPorId(c.id);if(!e)return;
  const antes=Object.assign({},e.fragua);resumen(c,e);e.actualizado_por=yoId();e.actualizado_en=new Date().toISOString();
  registrarHistorial('Modificó','Thermocrete',e.id+' · FI '+fmtH(e.fragua.ini)+' · FF '+fmtH(e.fragua.fin),{ref:e.id,antes:{fi:fmtH(antes.ini),ff:fmtH(antes.fin)},despues:{fi:fmtH(e.fragua.ini),ff:fmtH(e.fragua.fin)}});
  if(e.diseno){tcPasarAFresco(e);e.enFresco=true;}
  saveThermo();
}
/* Si el Mix ID o el nombre es el código de un diseño o de una réplica, queda vinculado solo */
function buscarVinculo(c){
  const k=[c.meta['Mix ID'],c.label].map(x=>normalizar(x||'').trim()).filter(Boolean);
  for(const d of tcDisenosElegibles()){
    for(const r of tcReplicas(d))if(r.codigo&&k.includes(normalizar(r.codigo).trim()))return {d,rep:r.i};
    if(k.includes(normalizar(d.codigo).trim()))return {d,rep:0};
  }
  return null;
}
function aplicarVinculo(c,e,d,rep){
  const r=d?tcReplicas(d)[rep]:null;
  e.diseno=c.diseno=d?d.codigo:'';e.rep=c.rep=d?rep:0;e.titulo=d?diseñoTitulo(d):c.label;e.replicaCodigo=r?r.codigo:'';
  if(d)e.proyecto=c.proj=proyectoNombre(d.proyectoId)||c.proj;
}
function nuevo(c){
  if(fmtProy())c.proj=fmtProy();const M=c.meta,v=buscarVinculo(c);c.id=siguienteCodigoThermo();
  const e={id:c.id,diseno:'',rep:0,titulo:c.label,label:c.label,proyecto:c.proj,contacto:(M['Mix Date']||M['Start Date']||'')+'T'+(M['Mix Time']||M['Start Time']||'00:00').slice(0,5),
    archivo:c.file,canal:M['Test Cell']||'',src:c.src||'',meta:M,offsetH:c.offsetH,eq:c.eq||null,
    serie:{t:empaca(c.t),tc:empaca(c.tc),tr:c.tr.some(x=>isFinite(x))?empaca(c.tr):''},registrado_por:yoId(),registrado_en:new Date().toISOString()};
  if(v)aplicarVinculo(c,e,v.d,v.rep);
  resumen(c,e);ensayosThermo.push(e);
  if(v){tcPasarAFresco(e);e.enFresco=true;}
  registrarHistorial('Importó','Thermocrete',e.id+' · '+c.label+' · '+c.t.length+' lecturas',{proyecto:e.proyecto,ref:e.id});
  return e;
}
/* Une el ensayo a un diseño y réplica (o lo suelta) y pasa la fragua a Estado fresco */
function enlazar(c,e,cod,rep){
  const va=e.diseno?disenoPorCodigo(e.diseno):null,ra=va&&va.resultados&&(va.resultados.replicas||[])[e.rep];
  if(ra&&ra.thermoRef===e.id){ra.thermoIni='';ra.thermoFin='';delete ra.thermoRef;va.editedAt=Date.now();window.save('sid10_disenos',disenos);}
  const antes=e.diseno?e.diseno+' R'+(e.rep+1):'Sin diseño';
  aplicarVinculo(c,e,cod?disenoPorCodigo(cod):null,rep);e.enFresco=!!e.diseno;
  if(e.diseno)tcPasarAFresco(e);
  registrarHistorial('Vinculó','Thermocrete',e.id+' · '+(e.diseno?e.diseno+' R'+(e.rep+1):'Sin diseño'),{proyecto:e.proyecto,ref:e.id,antes:{diseno:antes},despues:{diseno:e.diseno?e.diseno+' R'+(e.rep+1):'Sin diseño'}});
}
/* Cambia el proyecto del ensayo; si el diseño vinculado es de otro proyecto, se suelta */
function asignarProyecto(c,e,proj){
  proj=proj||'Sin proyecto';if((e.proyecto||'Sin proyecto')===proj)return;
  const antes=e.proyecto||'Sin proyecto';
  if(e.diseno){const d=disenoPorCodigo(e.diseno);if(!d||proyectoNombre(d.proyectoId)!==proj)enlazar(c,e,'',0);}
  e.proyecto=c.proj=proj;
  registrarHistorial('Asignó','Thermocrete',e.id+' · '+proj,{proyecto:proj,ref:e.id,antes:{proyecto:antes},despues:{proyecto:proj}});
}
const sinProy=p=>!p||p==='Sin proyecto';
function proyectosLista(actual){
  const L=(typeof PROYECTO_CATALOGO!=='undefined'?PROYECTO_CATALOGO:[]).slice();
  tcDisenosElegibles().forEach(d=>{const n=proyectoNombre(d.proyectoId);if(n&&!L.includes(n))L.push(n);});
  if(!sinProy(actual)&&!L.includes(actual))L.push(actual);
  return L.sort((a,b)=>a.localeCompare(b,'es'));
}
const disenosDe=proj=>tcDisenosElegibles().filter(d=>sinProy(proj)||proyectoNombre(d.proyectoId)===proj);
const opProy=(sel,no)=>`<option value="">Sin proyecto</option>${proyectosLista(sel).map(p=>`<option value="${esc(p)}"${p===sel?' selected':''}>${esc(p)}</option>`).join('')}`;
function vincular(c,cod,rep){
  if(!exigir('resultados:registrar'))return renderDet();
  const e=tcPorId(c.id);if(!e)return;
  enlazar(c,e,cod,rep);saveThermo();
  renderAll();renderDet();toast(e.diseno?'Fragua copiada a Estado fresco':'Ensayo sin diseño');
}
function cambiarProyecto(c,proj){
  if(!exigir('resultados:registrar'))return renderDet();
  const e=tcPorId(c.id);if(!e)return;
  asignarProyecto(c,e,proj);saveThermo();
  renderAll();renderDet();toast('Ensayo asignado a '+(proj||'Sin proyecto'));
}

/* ============ Asignar los ensayos recién cargados ============ */
const A={ids:[],sel:{}};
function abrirAsignar(ids){
  A.ids=ids.slice();A.sel={};
  ids.forEach(id=>{const c=byId(id);if(c)A.sel[id]={proj:sinProy(c.proj)?'':c.proj,dis:c.diseno||'',rep:c.rep||0};});
  if(!Object.keys(A.sel).length)return;
  renderAsg();$('asg').classList.add('show');document.body.style.overflow='hidden';
}
function cerrarAsignar(){$('asg').classList.remove('show');A.ids=[];if(!S.det)document.body.style.overflow='';}
function renderAsg(){
  const filas=A.ids.map(byId).filter(Boolean);
  $('asg-in').innerHTML=`<div class="det-h"><div class="t"><h3>Asignar ${filas.length===1?'ensayo':filas.length+' ensayos'}</h3><p>Proyecto, diseño y réplica. La fragua pasa sola a Estado fresco.</p></div><button class="ib x" data-asg-x title="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <div class="asg-l"><div class="asg-r asg-cab"><span>Archivo</span><span>Proyecto</span><span>Diseño</span><span>Réplica</span></div>${filas.map(c=>{
    const s=A.sel[c.id],d=s.dis?disenoPorCodigo(s.dis):null,ds=disenosDe(s.proj);if(d&&!ds.includes(d))ds.unshift(d);
    return `<div class="asg-r" data-id="${esc(c.id)}"><div class="asg-n"><b>${esc(c.label)}</b><small>${esc(c.id+' · '+(c.file||''))}</small></div>
      <select class="s" data-f="proj">${opProy(s.proj)}</select>
      <select class="s" data-f="dis"><option value="">${ds.length?'Sin diseño':'No hay diseños'}</option>${ds.map(x=>`<option value="${esc(x.codigo)}"${x.codigo===s.dis?' selected':''}>${esc(x.codigo+' · '+diseñoTitulo(x))}</option>`).join('')}</select>
      <select class="s" data-f="rep"${d?'':' disabled'}>${d?tcReplicas(d).map(r=>`<option value="${r.i}"${r.i===s.rep?' selected':''}>R${r.n}${r.codigo?' · '+esc(r.codigo):''}</option>`).join(''):'<option>—</option>'}</select></div>`;}).join('')}</div>
  <div class="asg-f"><button class="b" data-asg-x>Asignar después</button><button class="b cel" data-asg-ok>Guardar</button></div>`;
}
function guardarAsignar(){
  if(!exigir('resultados:registrar'))return;
  let n=0;
  A.ids.forEach(id=>{
    const c=byId(id),e=tcPorId(id),s=A.sel[id];if(!c||!e||!s)return;
    const p0=e.proyecto,d0=e.diseno,r0=e.rep;
    asignarProyecto(c,e,s.proj);
    if(s.dis!==(e.diseno||'')||(s.dis&&s.rep!==e.rep))enlazar(c,e,s.dis,s.rep);
    if(p0!==e.proyecto||d0!==e.diseno||r0!==e.rep)n++;
  });
  saveThermo();cerrarAsignar();renderAll();
  toast(n?n+' ensayo(s) asignado(s)':'Sin cambios');
}
$('asg').addEventListener('change',e=>{
  const row=e.target.closest('.asg-r[data-id]'),f=e.target.dataset.f;if(!row||!f)return;
  const s=A.sel[row.dataset.id],v=e.target.value;
  if(f==='proj'){s.proj=v;const d=s.dis?disenoPorCodigo(s.dis):null;if(d&&!sinProy(v)&&proyectoNombre(d.proyectoId)!==v){s.dis='';s.rep=0;}}
  else if(f==='dis'){s.dis=v;s.rep=0;const d=v?disenoPorCodigo(v):null;if(d&&proyectoNombre(d.proyectoId))s.proj=proyectoNombre(d.proyectoId);}
  else s.rep=+v;
  renderAsg();
});
$('asg').addEventListener('click',e=>{
  if(e.target.id==='asg'||e.target.closest('[data-asg-x]')){cerrarAsignar();return;}
  if(e.target.closest('[data-asg-ok]'))guardarAsignar();
});
function vinculoHtml(c){
  const d=c.diseno?disenoPorCodigo(c.diseno):null,lista=disenosDe(c.proj),no=can('resultados:registrar')?'':' disabled';
  if(d&&!lista.includes(d))lista.unshift(d);
  return `<div class="vin"><label>Proyecto <select class="s" id="vp"${no}>${opProy(sinProy(c.proj)?'':c.proj)}</select></label><label>Diseño <select class="s" id="vd"${no}><option value="">Sin diseño</option>${lista.map(x=>`<option value="${esc(x.codigo)}"${x.codigo===c.diseno?' selected':''}>${esc(x.codigo+' · '+diseñoTitulo(x))}</option>`).join('')}</select></label>`+
    (d?`<label>Réplica <select class="s" id="vr"${no}>${tcReplicas(d).map(r=>`<option value="${r.i}"${r.i===c.rep?' selected':''}>R${r.n}${r.codigo?' · '+esc(r.codigo):''}</option>`).join('')}</select></label><span class="st ok">En Estado fresco</span>`:'')+'</div>';
}
function anular(c){
  if(!exigir('resultados:registrar'))return;
  const e=tcPorId(c.id);if(!e)return;
  pedirMotivo('Anular el ensayo '+e.id,'<p>'+esc(c.label)+'. Queda guardado con el motivo.</p>',m=>{
    e.anulada=true;e.motivo_anulacion=m;e.anulada_por=yoId();e.anulada_en=new Date().toISOString();saveThermo();
    registrarHistorial('Anuló','Thermocrete',e.id+' · '+c.label,{ref:e.id,motivo:m,antes:{anulada:false},despues:{anulada:true}});
    S.curves=S.curves.filter(x=>x!==c);guardarCmp();if(!S.curves.some(x=>x.proj===S.folder))S.folder=null;renderAll();toast('Ensayo anulado');
  });
}
function sortCurves(){S.curves.sort((a,b)=>(a.meta['Mix ID']||a.label).localeCompare(b.meta['Mix ID']||b.label,'es',{numeric:true}));}
function cargar(){
  let ids=null;try{ids=JSON.parse(localStorage.getItem(CMP));}catch(e){}
  const p=fmtProy(),L=tcActivos().filter(e=>(e.serie||(e.puntos||[]).length>4)&&(!p||e.proyecto===p));
  if(!ids)ids=L.slice(-4).map(e=>e.id);
  S.curves=L.map(aCurva);S.curves.forEach(c=>{c.cmp=ids.includes(c.id);});sortCurves();
}
async function addFiles(files){
  if(!exigir('resultados:registrar'))return;
  const otro=files.find(f=>/\.(csv|xlsx?)$/i.test(f.name));if(otro){otroFormato(otro);files=files.filter(f=>!/\.(csv|xlsx?)$/i.test(f.name));if(!files.length)return;}
  let ok=0,dup=0,bad=0;const nuevos=[];if(files.some(f=>/\.pdf$/i.test(f.name)))toast('Leyendo reporte PDF…');
  for(const f of files){
    const isPdf=/\.pdf$/i.test(f.name)||f.type==='application/pdf';
    if(!isPdf&&!/\.txt$/i.test(f.name)&&f.type!=='text/plain'){bad++;continue;}
    let list=[];
    try{list=isPdf?await parsePDF(f):[parseTC(await f.text(),f.name)];}catch(e){if(!isPdf&&files.length===1){otroFormato(f);return;}bad++;continue;}
    for(const c of list){
      if(!(num(c.meta['Water/Cement Ratio'])>0)){const a=acFromText((c.meta['Mix ID']||'')+' '+c.label+' '+c.file.replace(/_/g,' ').replace(/AC /i,'A/C '));c.meta['Water/Cement Ratio']=a;}
      const ex=S.curves.find(x=>x.meta['Mix ID']===c.meta['Mix ID']&&x.meta['Test Cell']===c.meta['Test Cell']&&x.meta['Start Time']===c.meta['Start Time']&&x.meta['Start Date']===c.meta['Start Date']);
      if(ex){ex.cmp=true;dup++;continue;}
      if(tcActivos().some(x=>x.meta&&x.meta['Mix ID']===c.meta['Mix ID']&&x.meta['Test Cell']===c.meta['Test Cell']&&x.meta['Start Time']===c.meta['Start Time']&&x.meta['Start Date']===c.meta['Start Date'])){dup++;continue;}
      c.cmp=true;delete c.visible;const e=nuevo(c);S.curves.push(c);ok++;if(!e.diseno)nuevos.push(c.id);}
  }
  saveThermo();guardarCmp();sortCurves();
  setView('cmp');renderAll();
  const m=[ok?ok+' ensayo(s) cargado(s) y guardado(s) en el Archivador':'',dup?dup+' ya estaba(n) en el Archivador':'',bad?bad+' sin formato válido':''].filter(Boolean).join(' · ');if(m)toast(m);
  if(ok||dup)startPlay(0);
  if(nuevos.length)abrirAsignar(nuevos);
}
const vis=()=>S.curves.filter(c=>c.cmp);
const mid=c=>c.meta['Mix ID']||'';
const byId=id=>S.curves.find(c=>c.id===id);
const rowsVis=()=>vis().map(c=>({c,m:P.get(c.id).m}));
function median(a){const s=a.filter(v=>v!=null&&isFinite(v)).sort((x,y)=>x-y);if(!s.length)return null;const k=s.length>>1;return s.length%2?s[k]:(s[k-1]+s[k])/2;}
const best=(rows,k,min)=>rows.filter(r=>r.m[k]!=null).reduce((a,r)=>!a||(min?r.m[k]<a.m[k]:r.m[k]>a.m[k])?r:a,null);

/* ============ Calidad ============ */
const QC=['Inicio de registro','Pico registrado','Registro ≥ 12 h','T referencia','T inicial vs grupo','Picos dT/dt'];
function qcFor(r,med){
  const m=r.m,o=r.c.offsetH,d=med==null?0:m.tIni-med;
  return [
    o<=0.5?['ok',fmtH(o)]:o<=1?['warn',fmtH(o)]:['bad',fmtH(o)],
    m.peakOk?['ok','sí']:['bad','no'],
    m.ageOk?['ok',fmtH(m.endAge)]:['warn',fmtH(m.endAge)],
    m.trRange==null?['na','sin dato']:m.trRange<=1?['ok','±'+fmt(m.trRange/2,2)]:m.trRange<=2?['warn','±'+fmt(m.trRange/2,2)]:['bad','±'+fmt(m.trRange/2,2)],
    Math.abs(d)<=1?['ok',fmtS(d,1)]:Math.abs(d)<=2?['warn',fmtS(d,1)]:['bad',fmtS(d,1)],
    m.peaks<=1?['ok','1']:['warn',String(m.peaks)]
  ];
}
const qcAll=rows=>{const med=median(rows.map(r=>r.m.tIni));return rows.map(r=>({r,q:qcFor(r,med)}));};
const qcState=q=>q.some(x=>x[0]==='bad')?['bad','No conforme']:q.some(x=>x[0]==='warn')?['warn','Revisar']:['ok','Conforme'];


/* ============ Lectura de PDF (reporte ThermoCrete) ============ */
let pdfReady=null;
function pdfLib(){
  if(pdfReady)return pdfReady;
  pdfReady=new Promise((res,mal)=>{
    const s=document.createElement('script');s.src='js/vendor/pdf.min.js';
    s.onload=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc='js/vendor/pdf.worker.min.js';res(pdfjsLib);};
    s.onerror=()=>{pdfReady=null;mal(new Error('lector'));};document.head.appendChild(s);
  });
  return pdfReady;
}
const hhmm=s=>{const m=/^(\d+):(\d{2})$/.exec(String(s||'').trim());return m?(+m[1])+(+m[2])/60:null;};
function pageLines(tc){
  const it=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5]}));
  it.sort((a,b)=>b.y-a.y||a.x-b.x);
  const L=[];
  for(const i of it){const l=L.find(l=>Math.abs(l.y-i.y)<2.5);if(l)l.items.push(i);else L.push({y:i.y,items:[i]});}
  L.forEach(l=>{l.items.sort((a,b)=>a.x-b.x);l.text=l.items.map(i=>i.s).join(' ').replace(/\s+/g,' ').trim();});
  return {items:it,lines:L};
}
function summaryTable(pl){
  const lab=k=>pl.items.find(i=>i.s.trim()===k);
  const rowVals=k=>{const l=lab(k);if(!l)return [];return pl.items.filter(i=>Math.abs(i.y-l.y)<3&&i.x>l.x+40).sort((a,b)=>a.x-b.x).map(i=>i.s.trim()).filter(Boolean);};
  return {tmax:rowVals('Tmax').map(num),ttm:rowVals('Time@Tmax').map(hhmm),ini:rowVals('Init Set').map(hhmm),fin:rowVals('Final Set').map(hhmm),
    ct:[6,12,18,24].map(h=>rowVals('CT@'+h).map(num))};
}
const PDF_KEYS=[['Sample Channel','Test Cell'],['Start Date, Time','_start'],['Stop Date, Time','_stop'],['Mix Date, Time','_mix'],['Mix ID','Mix ID'],['Mix Type','Mix Type'],['Technician','Technician'],['Sample Mass','Mix Mass, g'],['Water/Cement Ratio','Water/Cement Ratio'],['Sand/Mortar Ratio','Sand/Mortar Ratio'],['Reference Cell','Reference Cell'],['Additional Info 1','Addl Info 1'],['Additional Info 2','Addl Info 2'],['Additional Info 3','Addl Info 3'],['Additional Info 4','Addl Info 4'],['Logger 1 SN','Logger 1 SN'],['Logger 2 SN','Logger 2 SN'],['Thermocouple Type','Thermocouple Type'],['Baseline Temperature','_base']];
function sampleMetas(pages){
  const out=[];let cur=null;
  for(const pl of pages)for(const l of pl.lines){
    if(/^Sample \d+$/.test(l.text)){cur={};out.push(cur);continue;}
    if(!cur)continue;
    for(const [k,dst] of PDF_KEYS){if(l.text.startsWith(k+' ')||l.text===k){if(cur[dst]==null)cur[dst]=l.text.slice(k.length).trim();break;}}
  }
  out.forEach(m=>{
    const dt=s=>{const r=/([\d-]+),?\s+([\d:]+)/.exec(s||'');return r?[r[1],r[2]]:['',''];};
    [m['Start Date'],m['Start Time']]=dt(m._start);[m['Stop Date'],m['Stop Time']]=dt(m._stop);[m['Mix Date'],m['Mix Time']]=dt(m._mix);
    if(m['Mix Mass, g'])m['Mix Mass, g']=m['Mix Mass, g'].replace(/\s*g$/,'');
    delete m._start;delete m._stop;delete m._mix;
  });
  return out;
}
async function pageImages(page){
  const ops=await page.getOperatorList();const names=[];
  for(let i=0;i<ops.fnArray.length;i++)if(ops.fnArray[i]===pdfjsLib.OPS.paintImageXObject)names.push(ops.argsArray[i][0]);
  const imgs=[];
  for(const n of names){
    const o=await new Promise(r=>page.objs.get(n,r));if(!o)continue;
    const w=o.width,h=o.height,rgb=new Uint8Array(w*h*3);
    if(o.bitmap){const cn=document.createElement('canvas');cn.width=w;cn.height=h;const g=cn.getContext('2d');g.drawImage(o.bitmap,0,0);const d=g.getImageData(0,0,w,h).data;for(let i=0,j=0;i<d.length;i+=4,j+=3){rgb[j]=d[i];rgb[j+1]=d[i+1];rgb[j+2]=d[i+2];}}
    else if(o.kind===2)rgb.set(o.data.subarray(0,w*h*3));
    else if(o.kind===3){const d=o.data;for(let i=0,j=0;j<rgb.length;i+=4,j+=3){rgb[j]=d[i];rgb[j+1]=d[i+1];rgb[j+2]=d[i+2];}}
    else continue;
    imgs.push({w,h,rgb});
  }
  return imgs;
}
function digitize(im){
  const W=im.w,H=im.h,d=im.rgb,N=W*H,G=new Float32Array(N),S=new Float32Array(N);
  for(let i=0;i<N;i++){const r=d[i*3],g=d[i*3+1],b=d[i*3+2];G[i]=(r+g+b)/3;S[i]=Math.max(r,g,b)-Math.min(r,g,b);}
  const cnt=(test,dir)=>{const n=dir==='col'?W:H,o=new Array(n).fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(test(i))o[dir==='col'?x:y]++;}return o;};
  const dark=i=>G[i]<140&&S[i]<20;
  const dc=cnt(dark,'col'),dr=cnt(dark,'row');
  const ax=dc.findIndex(v=>v>H*0.5),top=dr.findIndex(v=>v>W*0.5);
  if(ax<0||top<0)return null;
  const maj=i=>Math.abs(G[i]-210)<6&&S[i]<8;
  const mc=cnt(maj,'col'),mr=cnt(maj,'row');
  const merge=v=>{const o=[];v.forEach(x=>{const l=o[o.length-1];if(l&&x-l[l.length-1]<=1)l.push(x);else o.push([x]);});return o.map(k=>k.reduce((a,b)=>a+b,0)/k.length);};
  const vc=merge([...Array(W).keys()].filter(x=>x>ax+1&&mc[x]>H*0.3)),hr=merge([...Array(H).keys()].filter(y=>y>top+1&&mr[y]>W*0.3));
  if(vc.length<2||hr.length<2)return null;
  const sx=(vc[vc.length-1]-vc[0])/(vc.length-1),sy=(hr[hr.length-1]-hr[0])/(hr.length-1);
  const gr=cnt(i=>Math.abs(G[i]-230.5)<2&&S[i]<4,'row');let yl=-1;for(let y=0;y<H;y++)if(gr[y]>150)yl=y;
  const bottom=top+Math.round((yl-top)/sy)*sy,right=Math.min(W-1,Math.round(vc[vc.length-1]+sx));
  /* colores de la leyenda */
  const leg=[];
  for(let y=top;y<Math.min(H,top+120);y++){
    const m=new Map();for(let x=W-60;x<W;x++){const i=y*W+x;if(S[i]>150){const k=d[i*3]+','+d[i*3+1]+','+d[i*3+2];m.set(k,(m.get(k)||0)+1);}}
    let best=null,bn=0;m.forEach((v,k)=>{if(v>bn){bn=v;best=k;}});
    if(bn>=3&&(!leg.length||y-leg[leg.length-1].y>4))leg.push({y,c:best.split(',').map(Number)});
  }
  if(!leg.length)return null;
  let ll=W,lb=top;
  for(let y=Math.max(top,leg[0].y-4);y<Math.min(H,leg[leg.length-1].y+14);y++)for(let x=W-60;x<W;x++){const i=y*W+x;if(S[i]>150){ll=Math.min(ll,x-3);lb=Math.max(lb,y+3);}}
  const curves=leg.map(({c})=>{
    const pts=[];
    for(let x=ax+1;x<=right;x++){
      const ys=[];
      for(let y=top;y<bottom;y++){if(x>=ll&&y<lb)continue;const i=(y*W+x)*3;if(Math.abs(d[i]-c[0])+Math.abs(d[i+1]-c[1])+Math.abs(d[i+2]-c[2])<60)ys.push(y);}
      if(ys.length)pts.push([x,ys[ys.length>>1]+(ys.length%2?0:-0.5)]);
    }
    const f=pts.filter((q,i)=>{const w=pts.slice(Math.max(0,i-4),i+5).map(v=>v[1]).sort((a,b)=>a-b);return Math.abs(q[1]-w[w.length>>1])<=2.5;});
    return f;
  });
  return {ax,top,bottom,sx,sy,curves};
}
function isTemperatureGraph(dg){
  const c=dg.curves.find(p=>p.length>20);if(!c)return false;
  let k=0;c.forEach((p,i)=>{if(p[1]<c[k][1])k=i;});
  return (c[k][0]-c[0][0])<0.9*(c[c.length-1][0]-c[0][0]);
}
function calibrate(dg,sm,metas){
  const offs=metas.map(m=>{const a=new Date(m['Start Date']+'T'+m['Start Time']),b=new Date(m['Mix Date']+'T'+m['Mix Time']);return isNaN(a)||isNaN(b)?0:(a-b)/3.6e6;});
  const pk=dg.curves.map(c=>{if(!c.length)return null;const yMin=Math.min(...c.map(p=>p[1]));const xs=c.filter(p=>p[1]<=yMin+0.6).map(p=>p[0]);return [xs.reduce((a,b)=>a+b,0)/xs.length,yMin];});
  const K=pk.map((p,k)=>k).filter(k=>pk[k]&&sm.tmax[k]!=null&&sm.ttm[k]!=null);
  if(!K.length)return null;
  let bx=null;
  for(const st of [0.5,1,2,3,4,6,8,12]){const e=K.reduce((s,k)=>s+Math.abs((pk[k][0]-dg.ax)/dg.sx*st-(sm.ttm[k]-offs[k])),0)/K.length;if(!bx||e<bx.e)bx={e,st};}
  const stX=bx.st;let by=null;
  for(const st of [0.5,1,2,2.5,5,10]){
    const Tb=K.map(k=>sm.tmax[k]-(dg.bottom-pk[k][1])/dg.sy*st);const tb=Math.round((Tb.reduce((a,b)=>a+b,0)/Tb.length)/st)*st;
    let ce=0,n=0;
    K.forEach(k=>{const c=dg.curves[k];
      const tt=c.map(p=>(p[0]-dg.ax)/dg.sx*stX+offs[k]),T=c.map(p=>tb+(dg.bottom-p[1])/dg.sy*st);
      [6,12,18,24].forEach((Hh,j)=>{const ref=sm.ct[j]&&sm.ct[j][k];if(ref==null||!isFinite(ref)||ref<=0)return;let s=0,m=0;for(let i=1;i<tt.length&&tt[i]<=Hh;i++){s+=(Math.max(0,T[i]-20)+Math.max(0,T[i-1]-20))/2*(tt[i]-tt[i-1]);m++;}if(m>2){ce+=Math.abs(s-ref)/ref;n++;}});
    });
    const sp=Math.abs(Math.max(...Tb)-Math.min(...Tb));
    const e=n?ce/n:sp;if(!by||e<by.e)by={e,st,tb};
  }
  return {stX,stY:by.st,Tb:by.tb,offs};
}
function acFromText(s){const m=/A\s*\/\s*C\s*[:=]?\s*([0-9]+[.,][0-9]+)/i.exec(s||'');return m?m[1].replace(',','.'):'';}
async function parsePDF(file){
  const lib=await pdfLib();
  const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,isOffscreenCanvasSupported:false}).promise;
  const pages=[];for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);pages.push({p,pl:pageLines(await p.getTextContent())});}
  const sm=summaryTable(pages[0].pl);
  const metas=sampleMetas(pages.slice(1).map(x=>x.pl));
  if(!metas.length||!sm.tmax.length)throw new Error('formato');
  let dg=null;
  for(const {p} of pages){const ims=await pageImages(p);for(const im of ims){const g=digitize(im);if(g&&isTemperatureGraph(g)){dg=g;break;}}if(dg)break;}
  if(!dg)throw new Error('grafico');
  const cal=calibrate(dg,sm,metas);if(!cal)throw new Error('calibracion');
  const n=Math.min(metas.length,dg.curves.length);const out=[];
  for(let k=0;k<n;k++){
    const pts=dg.curves[k];if(pts.length<10)continue;
    const M=Object.assign({_software:'Pacasmayo ThermoCrete v.1.11 · reporte PDF'},metas[k]);
    const t=pts.map(p=>(p[0]-dg.ax)/dg.sx*cal.stX*3600),tc=pts.map(p=>+(cal.Tb+(dg.bottom-p[1])/dg.sy*cal.stY).toFixed(2));
    const mixId=(M['Mix ID']||'').replace(/\s+/g,' ').trim();
    const proj=((/^(.*?)\s+A\s*\/\s*C\b/i.exec(mixId)||[])[1]||file.name.replace(/\.pdf$/i,'')).trim();
    const short=mixId.startsWith(proj)&&mixId.length>proj.length?mixId.slice(proj.length).trim():mixId;
    out.push({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),file:file.name,src:'pdf',meta:M,t,tc,tr:t.map(()=>NaN),offsetH:cal.offs[k],
      label:short||file.name,proj,visible:true,color:null,
      eq:{tmax:sm.tmax[k],hMax:sm.ttm[k],fi:sm.ini[k],ff:sm.fin[k],ct:sm.ct.map(r=>r[k])}});
  }
  if(!out.length)throw new Error('vacio');
  return out;
}

/* ============ Resumen ============ */
function fmtDur(h){if(h==null||!isFinite(h))return '—';const m=Math.round(h*60);return m<60?`${m} min`:`${Math.floor(m/60)} h ${pad(m%60)} min`;}
const isPatName=c=>/patr[oó]n/i.test(c.label+' '+(c.meta['Addl Info 3']||''));
const patFor=(c,rows)=>{const r=rows.find(x=>x.c.proj===c.proj&&isPatName(x.c));return r||null;};
const dispName=c=>c.src==='pdf'?c.label:`${mid(c)} · ${c.label}`;
function renderKpis(rows){
  const fast=best(rows,'fi',true),sh=best(rows,'intv',true),hot=best(rows,'tMax',false);
  const who=r=>r?`<span class="sq" style="background:${r.c.color}"></span>${esc(dispName(r.c))}`:'—';
  const k=(cls,l,v,d)=>`<div class="k ${cls}"><div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`;
  $('kpis').innerHTML=
    k('','Ensayos en el gráfico',`${rows.length}<small>de ${S.curves.length}</small>`,`${new Set(rows.map(r=>r.c.proj)).size} proyecto(s)`)+
    k('g','Fragua inicial más rápida',fast?fmtH(fast.m.fi)+'<small>h</small>':'—',who(fast))+
    k('g','Duración de fragua más corta',sh?fmtDur(sh.m.intv).replace(/(\d+) h (\d+) min/,'$1<small>h</small> $2<small>min</small>').replace(/^(\d+) min$/,'$1<small>min</small>'):'—',who(sh))+
    k('c','Mayor temperatura',hot?fmt(hot.m.tMax,1)+'<small>°C</small>':'—',who(hot));
}

/* ============ Gráfico ============ */
function fullX(){if(S.xMax)return S.xMax;let mx=0;vis().forEach(c=>{const p=P.get(c.id);if(p.xs.length)mx=Math.max(mx,p.xs[p.xs.length-1]);});return Math.max(2,Math.ceil(mx/2)*2);}
function drawFraguas(ctx,a,x){
  const L=vis();if(!L.length)return;const cl=v=>Math.max(a.left,Math.min(a.right,v));
  const showAll=L.length<=4;
  /* Etiquetas FI/FF sin taparse: cada una va en la primera fila donde no choca con otra */
  const tags=[],filas=[];const lugar=(x0,x1)=>{let r=0;while(filas[r]&&filas[r].some(([a0,a1])=>x0<a1+4&&x1>a0-4))r++;(filas[r]=filas[r]||[]).push([x0,x1]);return r;};
  L.forEach(c=>{
    const m=P.get(c.id).m;const xa=toX(c,m.fi),xb=toX(c,m.ff);if(xa==null)return;
    if(play.t!=null&&play.t<xa)return;
    const dim=S.hl&&S.hl!==c.id;const end=xb==null?null:(play.t!=null?Math.min(xb,play.t):xb);
    const pa=x.getPixelForValue(xa),pb=end==null?null:x.getPixelForValue(end);
    ctx.save();
    const many=!showAll&&!S.hl;
    if(pb!=null&&pb>a.left&&pa<a.right&&!many&&!dim){ctx.fillStyle=rgba(c.color,.10);ctx.fillRect(cl(pa),a.top,cl(pb)-cl(pa),a.bottom-a.top);}
    ctx.globalAlpha=dim?.2:many?.55:1;ctx.strokeStyle=c.color;ctx.lineWidth=many?1.2:1.6;
    if(pa>=a.left&&pa<=a.right){ctx.beginPath();ctx.moveTo(pa,a.top);ctx.lineTo(pa,a.bottom);ctx.stroke();}
    const fDone=xb!=null&&(play.t==null||play.t>=xb);const pf=xb==null?null:x.getPixelForValue(xb);
    if(fDone&&pf>=a.left&&pf<=a.right){ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(pf,a.top);ctx.lineTo(pf,a.bottom);ctx.stroke();ctx.setLineDash([]);}
    const lab=showAll?(!S.hl||S.hl===c.id):S.hl===c.id;
    if(lab&&!dim){
      if(pa>=a.left&&pa<=a.right)tags.push({txt:'FI '+fmtH(m.fi),px:pa,right:false,col:c.color});
      if(fDone&&pf>=a.left&&pf<=a.right)tags.push({txt:'FF '+fmtH(m.ff)+' · '+fmtDur(m.intv),px:pf,right:true,col:c.color});
    }
    ctx.restore();
  });
  /* Las etiquetas van al final, encima de todas las líneas, para que ninguna línea tape las horas */
  ctx.save();ctx.font='bold 11px Arial';ctx.textBaseline='middle';
  tags.forEach(t=>{const w=ctx.measureText(t.txt).width+10;let lx=t.right?t.px+3:t.px-3-w;lx=Math.max(a.left+2,Math.min(lx,a.right-w-2));const y0=a.top+6+lugar(lx,lx+w)*19;
    ctx.fillStyle=t.col;ctx.fillRect(lx,y0,w,16);ctx.fillStyle='#fff';ctx.fillText(t.txt,lx+5,y0+8.5);});
  ctx.restore();
}
const overlay={id:'ov',
  beforeDraw(ch){const{ctx,width,height}=ch;ctx.save();ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.restore();},
  afterDatasetsDraw(ch){
    const{ctx,chartArea:a,scales:{x,y}}=ch;
    ctx.save();ctx.strokeStyle='#9ca6ad';ctx.lineWidth=1;ctx.strokeRect(a.left+.5,a.top+.5,a.right-a.left-1,a.bottom-a.top-1);ctx.restore();
    if(dragStart!=null&&dragNow!=null){ctx.save();ctx.fillStyle='rgba(0,153,204,.08)';const l=Math.min(dragStart,dragNow);ctx.fillRect(l,a.top,Math.abs(dragNow-dragStart),a.bottom-a.top);ctx.restore();}
    drawFraguas(ctx,a,x);
    const t=play.t!=null?play.t:hoverX;if(t==null||dragStart!=null)return;
    const px=x.getPixelForValue(t);if(px<a.left||px>a.right)return;
    ctx.save();ctx.strokeStyle=play.t!=null?'#4caf3e':'rgba(29,35,39,.45)';ctx.lineWidth=play.t!=null?1.5:1;if(play.t==null)ctx.setLineDash([3,3]);
    ctx.beginPath();ctx.moveTo(px,a.top);ctx.lineTo(px,a.bottom);ctx.stroke();ctx.setLineDash([]);
    vis().forEach(c=>{const p=P.get(c.id);const v=interpXY(p.xs,p.ys,t);if(v==null)return;const py=y.getPixelForValue(v);
      if(play.t!=null){ctx.fillStyle=rgba(c.color,.2);ctx.beginPath();ctx.arc(px,py,8,0,7);ctx.fill();}
      ctx.fillStyle='#fff';ctx.strokeStyle=c.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,3.8,0,7);ctx.fill();ctx.stroke();});
    const lab=fmtH(t);ctx.font='bold 11px Arial';const w=ctx.measureText(lab).width+12;const lx=Math.max(a.left,Math.min(px-w/2,a.right-w));
    ctx.fillStyle=play.t!=null?'#4caf3e':'#0099cc';ctx.fillRect(lx,a.top-19,w,17);ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(lab,lx+6,a.top-10.5);ctx.restore();
  }
};
function buildDatasets(){
  const ds=[];const lim=play.t;
  vis().forEach(c=>{
    const p=P.get(c.id);const dim=S.hl&&S.hl!==c.id;const col=dim?rgba(c.color,.15):c.color;const pts=[];
    for(let i=0;i<p.xs.length;i++){if(lim!=null&&p.xs[i]>lim){if(i>0){const v=interpXY(p.xs,p.ys,lim);if(v!=null)pts.push({x:lim,y:v});}break;}pts.push({x:p.xs[i],y:p.ys[i]});}
    ds.push({data:pts,borderColor:col,borderWidth:S.hl===c.id?3.4:2.5,pointRadius:0,tension:.3,spanGaps:true,borderCapStyle:'round'});
    if(S.showRef&&S.mode==='T')ds.push({data:pts.map((q,i)=>({x:q.x,y:p.tr[i]})).filter(q=>isFinite(q.y)),borderColor:rgba(c.color,dim?.1:.55),borderDash:[4,4],borderWidth:1,pointRadius:0});
    if(S.marks&&S.mode==='T'){const m=p.m;const mk=[];
      [[m.fi,'circle'],[m.ff,'rectRot'],[m.hMax,'triangle']].forEach(([h,s])=>{const xx=toX(c,h);if(xx==null||(lim!=null&&xx>lim))return;const yy=interpXY(p.xs,p.ys,xx);if(yy!=null)mk.push({x:xx,y:yy,s});});
      ds.push({type:'scatter',data:mk,pointStyle:mk.map(q=>q.s),pointRadius:5,pointBorderWidth:1.5,pointBorderColor:'#fff',pointBackgroundColor:col});}
  });
  return ds;
}
function yRange(){const ys=[];vis().forEach(c=>P.get(c.id).ys.forEach(v=>{if(v!=null&&isFinite(v))ys.push(v);}));if(!ys.length)return {};const mn=Math.min(...ys),mx=Math.max(...ys);if(S.mode==='rate')return {min:Math.floor(mn*2)/2,max:Math.ceil(mx*2)/2};return {min:Math.floor(mn/2)*2,max:Math.ceil((mx+.4)/2)*2};}
function renderChart(){
  const ds=buildDatasets();const fx=fullX();
  const span=S.zoom?S.zoom[1]-S.zoom[0]:fx;
  const xMin=span<=6?0.25:span>36?1:0.5,xMaj=span<=6?1:span>36?4:2;
  /* Las horas del eje nunca se tapan: cada etiqueta tiene al menos 70 px */
  const pxH=(($('cwrap').clientWidth||900)-90)/span;
  const xLab=[1,2,3,4,6,12].map(k=>xMaj*k).find(s=>s*pxH>=70)||xMaj*12;
  const isMaj=(v,s)=>Math.abs(v/s-Math.round(v/s))<1e-6;
  const yMin=S.mode==='rate'?0.25:0.5,yMaj=S.mode==='rate'?0.5:2;
  const f={family:'Arial',size:11.5};
  const opts={responsive:true,maintainAspectRatio:false,animation:false,parsing:false,normalized:true,
    layout:{padding:{top:22,right:8}},plugins:{tooltip:{enabled:false},legend:{display:false}},
    scales:{
      x:{type:'linear',min:S.zoom?S.zoom[0]:0,max:S.zoom?S.zoom[1]:fx,title:{display:true,text:S.xRef==='mix'?'Tiempo desde el mezclado (Tmix), hh:mm':'Tiempo desde el inicio del registro, hh:mm',color:'#1d2327',font:{family:'Arial',size:12.5,weight:'bold'}},
        ticks:{color:'#1d2327',stepSize:xMin,autoSkip:false,maxRotation:0,font:f,callback:v=>isMaj(v,xLab)?fmtH(v):''},
        grid:{color:c=>c.tick&&isMaj(c.tick.value,xMaj)?'#d6dde1':'#f0f3f5',tickLength:4},border:{display:false}},
      y:{...yRange(),title:{display:true,text:S.mode==='T'?'Temperatura, °C':'Velocidad de calentamiento, °C/h',color:'#1d2327',font:{family:'Arial',size:12.5,weight:'bold'}},
        ticks:{color:'#1d2327',stepSize:yMin,autoSkip:false,font:f,callback:v=>isMaj(v,yMaj)?v.toFixed(1):''},
        grid:{color:c=>c.tick&&isMaj(c.tick.value,yMaj)?'#d6dde1':'#f0f3f5',tickLength:4},border:{display:false}}
    }};
  if(chart){chart.data.datasets=ds;chart.options=opts;chart.update('none');}
  else chart=new Chart($('chart'),{type:'line',data:{datasets:ds},options:opts,plugins:[overlay]});
  pintarPan();
  $('ttl').textContent=S.mode==='T'?'Curvas de temperatura':'Velocidad de calentamiento';
  $('help').textContent=vis().length>4?'Pasa el mouse sobre un ensayo de la lista para ver su fragua · elige 12 h, 6 h o 3 h y muévete con el desplazador.':'Franja de color = tiempo de fragua de cada ensayo (FI → FF) · elige 12 h, 6 h o 3 h y muévete con el desplazador o arrastrando el gráfico.';
}
/* Ventana visible: Todo o 12/6/3 h que se mueven de un lado a otro con el desplazador (o arrastrando el gráfico) */
function pintarPan(){
  const fx=fullX(),z=S.zoom,w=z?z[1]-z[0]:fx;
  [...$('t-win').children].forEach(b=>{const h=+b.dataset.v;b.disabled=!!h&&h>=fx;b.classList.toggle('on',z?Math.abs(h-w)<1e-6:!b.dataset.v);});
  $('pan-w').classList.toggle('off',!z);
  $('cwrap').classList.toggle('movible',!!z);
  $('pan').value=z&&fx>w?Math.round(z[0]/(fx-w)*1000):0;
  $('pan-t').textContent=z?fmtH(z[0])+' – '+fmtH(z[1]):'0:00 – '+fmtH(fx);
}
/* El inicio de la ventana cae en pasos de 15 min (30 min en 12 h) para que las horas del eje siempre se vean */
const pasoVentana=w=>w<=6?0.25:0.5;
function moverVentana(inicio){
  if(!S.zoom)return;const fx=fullX(),w=S.zoom[1]-S.zoom[0],st=pasoVentana(w);const a=Math.max(0,Math.min(fx-w,Math.round(inicio/st)*st));
  if(Math.abs(a-S.zoom[0])<1e-9)return;
  S.zoom=[a,a+w];renderChart();updateValues();
}
function ponerVentana(h){
  pausePlay();play.t=null;setPlayUI();const fx=fullX();
  if(!h||h>=fx){S.zoom=null;renderChart();updateValues();return;}
  /* Al acercar desde "Todo", la ventana se centra en la fragua (promedio de FI y FF de los ensayos visibles) */
  const fr=[];vis().forEach(c=>{const m=P.get(c.id).m;[m.fi,m.ff].forEach(v=>{const xx=toX(c,v);if(xx!=null&&isFinite(xx))fr.push(xx);});});
  const centro=S.zoom?(S.zoom[0]+S.zoom[1])/2:fr.length?fr.reduce((s,v)=>s+v,0)/fr.length:h/2;const st=pasoVentana(h);const a=Math.max(0,Math.min(fx-h,Math.round((centro-h/2)/st)*st));
  S.zoom=[a,a+h];renderChart();updateValues();
}


/* ============ Ensayos ============ */
function renderChannels(){
  const RV=rowsVis();const L=vis();
  $('ch-list').innerHTML=L.length?L.map(c=>{const m=P.get(c.id).m;const man=m.fiSrc==='manual'||m.ffSrc==='manual';return `<div class="cr" data-id="${c.id}">
    <span class="sq" style="background:${c.color};width:12px;height:12px"></span>
    <div class="inf" title="Abrir ensayo"><div class="n"><span>${esc(dispName(c))}</span>${(()=>{const p=patFor(c,RV);return p&&p.c===c?'<span class="pt">PATRÓN</span>':'';})()}</div>
    <div class="s">${fmtH(m.fi)} → ${fmtH(m.ff)} · ${fmtDur(m.intv)}${man?' · manual':''}${c.src==='pdf'?' · PDF':''}</div></div>
    <div class="val"><b data-v>${fmt(m.tMax,1)}</b><small data-u>°C</small></div>
    <button class="ch-x" data-a="rm" title="Quitar de la comparación">×</button>
  </div>`;}).join(''):'<div class="ch-empty">No hay ensayos en comparación.</div>';
  updateValues();
}
function updateValues(){
  const t=play.t!=null?play.t:hoverX;const u=S.mode==='rate'?'°C/h':'°C';
  $('ch-t').textContent=t==null?(S.mode==='T'?'Valor: T máx':'Valor: máximo'):'Valor a las '+fmtH(t);
  raiz.querySelectorAll('#ch-list .cr').forEach(el=>{
    const c=byId(el.dataset.id);if(!c)return;const p=P.get(c.id);let v;
    if(t==null)v=S.mode==='T'?p.m.tMax:p.m.rMax;else v=interpXY(p.xs,p.ys,t);
    el.querySelector('[data-v]').textContent=v==null||!isFinite(v)?'—':v.toFixed(S.mode==='T'?1:2);el.querySelector('[data-u]').textContent=u;
  });
}

/* ============ Reproducción ============ */
function setPlayUI(){
  $('btn-play').innerHTML=play.on?IC.pause:IC.play;$('btn-play').title=play.on?'Pausar':'Reproducir';
  const fx=fullX();const t=play.t==null?fx:play.t;$('clock').textContent=fmtH(t);$('prog').value=Math.round(t/fx*1000);
  
}
function frame(ts){if(!play.on)return;const fx=fullX();const dt=Math.min(.1,(ts-play.last)/1000);play.last=ts;play.t+=dt*fx/12*play.speed;if(play.t>=fx){play.t=null;play.on=false;}renderChart();updateValues();setPlayUI();if(play.on)play.raf=requestAnimationFrame(frame);}
function startPlay(from){cancelAnimationFrame(play.raf);S.zoom=null;play.t=from;play.on=true;play.last=performance.now();setPlayUI();play.raf=requestAnimationFrame(frame);}
function pausePlay(){play.on=false;cancelAnimationFrame(play.raf);setPlayUI();}

/* ============ Resultados ============ */
function resData(rows,full){
  const pat=rows.some(r=>patFor(r.c,rows));
  const head=['Ensayo','Mix ID','Proyecto','a/c','Inicio de fragua (h)','Fin de fragua (h)','Duración de la fragua'];
  if(pat)head.push('Inicio frente al patrón del proyecto');
  head.push('T máx (°C)','Hora T máx','ΔT (°C)','Velocidad máx (°C/h)');
  if(full)head.push('T inicial (°C)','Hora mezcla','Mezclado → registro (h)','Fin de inducción (h)','Hora velocidad máx','Madurez Nurse-Saul 12 h (°C·h)','Edad equivalente 12 h (h)','Índice térmico 12 h (°C·h)','Origen');
  const body=rows.map(({c,m})=>{
    const pp=patFor(c,rows);const isP=!!pp&&pp.c===c;const st=m.ageOk?'':'*';
    const d=pp&&!isP&&m.fi!=null&&pp.m.fi!=null?m.fi-pp.m.fi:null;
    const r=[c.label,mid(c),c.proj,c.meta['Water/Cement Ratio']||'',fmtH(m.fi),fmtH(m.ff),fmtDur(m.intv)];
    if(pat)r.push(isP?'patrón':!pp?'sin patrón':d==null?'—':(d>0?'Retarda ':d<0?'Acelera ':'Igual ')+fmtDur(Math.abs(d)).replace(/^0 min$/,''));
    r.push(fmt(m.tMax,2),fmtH(m.hMax),fmt(m.rise,2),fmt(m.rMax,2));
    if(full)r.push(fmt(m.tIni,2),c.meta['Mix Time']||'',fmtH(c.offsetH),fmtH(m.hMin),fmtH(m.hR),fmt(m.M12,0)+st,fmt(m.te12,1)+st,m.trRange==null?'—':fmt(m.TI12,0)+st,origen(c));
    return {c,m,isP,d,r};
  });
  return {head,body,pat};
}
const RANKS={
  fi:{l:'Fragua inicial (más rápida primero)',h:'F. inicial',k:'fi',asc:true,f:fmtH,u:'h',dif:fmtD},
  fiL:{l:'Fragua inicial (más lenta primero)',h:'F. inicial',k:'fi',asc:false,f:fmtH,u:'h',dif:fmtD},
  ff:{l:'Fragua final (más rápida primero)',h:'F. final',k:'ff',asc:true,f:fmtH,u:'h',dif:fmtD},
  intv:{l:'Duración de la fragua (más corta primero)',h:'Duración de la fragua',k:'intv',asc:true,f:fmtDur,u:'',dif:fmtD},
  intvL:{l:'Duración de la fragua (más larga primero)',h:'Duración de la fragua',k:'intv',asc:false,f:fmtDur,u:'',dif:fmtD},
  tMax:{l:'Temperatura máxima (mayor primero)',h:'T máx',k:'tMax',asc:false,f:v=>fmt(v,2),u:'°C',dif:v=>fmtS(v,2)+' °C'},
  tMaxL:{l:'Temperatura máxima (menor primero)',h:'T máx',k:'tMax',asc:true,f:v=>fmt(v,2),u:'°C',dif:v=>fmtS(v,2)+' °C'},
  hMax:{l:'Hora de T máx (más temprana primero)',h:'Hora T máx',k:'hMax',asc:true,f:fmtH,u:'h',dif:fmtD},
  rise:{l:'Aumento de temperatura ΔT (mayor primero)',h:'ΔT',k:'rise',asc:false,f:v=>fmt(v,2),u:'°C',dif:v=>fmtS(v,2)+' °C'},
  rMax:{l:'Velocidad máxima (mayor primero)',h:'Velocidad máx',k:'rMax',asc:false,f:v=>fmt(v,2),u:'°C/h',dif:v=>fmtS(v,2)+' °C/h'},
  M12:{l:'Madurez a 12 h (mayor primero)',h:'Madurez 12 h',k:'M12',asc:false,f:v=>fmt(v,0),u:'°C·h',dif:v=>fmtS(v,0)+' °C·h'}
};
function rankData(rows){
  const R=RANKS[S.rank],pat=rows.some(r=>patFor(r.c,rows));
  const L=rows.filter(r=>r.m[R.k]!=null).sort((a,b)=>R.asc?a.m[R.k]-b.m[R.k]:b.m[R.k]-a.m[R.k]);const top=L.length?L[0].m[R.k]:0;
  const head=['#','Ensayo','Mix ID','Proyecto',R.u?`${R.h} (${R.u})`:R.h,'Diferencia con el 1.º'];if(pat)head.push('Diferencia con el patrón del proyecto');
  const body=L.map((r,i)=>{const pp=patFor(r.c,rows);const isP=!!pp&&pp.c===r.c;const v=r.m[R.k];const row=[i+1,r.c.label,mid(r.c),r.c.proj,R.f(v),i===0?'—':R.dif(v-top)];if(pat)row.push(isP?'patrón':!pp||pp.m[R.k]==null?'sin patrón':R.dif(v-pp.m[R.k]));return {c:r.c,v,isP,row};});
  return {R,head,body,pat};
}
function qcData(rows){const qa=qcAll(rows);return {head:['Ensayo','Mix ID',...QC,'Estado'],body:qa.map(({r,q})=>({c:r.c,q,st:qcState(q)}))};}
function renderTable(){
  const rows=rowsVis();const box=$('tbl');
  $('bar-rank').classList.toggle('hide',S.ana!=='rank');
  const nq=qcAll(rows).filter(x=>qcState(x.q)[0]!=='ok').length;
  $('t-ana').children[2].textContent=`Control de calidad${nq?` (${nq})`:''}`;
  if(!rows.length){box.innerHTML='<p style="padding:16px;color:var(--mut);margin:0">Sin ensayos visibles.</p>';$('foot').textContent='';return;}
  const name=c=>{const m=P.get(c.id).m;return `<span class="sq" style="background:${c.color};margin-right:8px"></span>${esc(c.label)}${c.src==='pdf'?'<span class="src">PDF</span>':''}${m.fiSrc==='manual'||m.ffSrc==='manual'?'<span class="tag-m">MANUAL</span>':''}`;};
  if(S.ana==='res'){
    const D=resData(rows,false);const bf=best(rows,'fi',true),bt=best(rows,'tMax',false),bs=best(rows,'intv',true);
    const iP=D.pat?7:-1,off=D.pat?1:0;
    box.innerHTML=`<table><thead><tr>${D.head.map((h,i)=>`<th class="${i>=3?'n':''}">${h}</th>`).join('')}</tr></thead><tbody>`+
      D.body.map(o=>`<tr data-id="${o.c.id}">${o.r.map((v,i)=>{
        if(i===0)return `<td>${name(o.c)}${o.isP?'<span class="pt">PATRÓN</span>':''}</td>`;
        let cl=i>=3?'n':'';
        if(i===4&&rows.length>1&&bf&&bf.c===o.c)cl+=' best';
        if(i===6){cl+=' dur';if(rows.length>1&&bs&&bs.c===o.c)cl+=' best';}
        if(i===7+off&&rows.length>1&&bt&&bt.c===o.c)cl+=' best';
        if(i===iP&&o.d!=null)cl+=o.d>0?' ret':o.d<0?' acc':'';
        return `<td class="${cl}">${esc(v)}</td>`;}).join('')}</tr>`).join('')+'</tbody></table>';
    $('foot').textContent=`Inicio y fin de fragua estimados con el aumento de temperatura (ASTM C1753)${rows.some(r=>r.c.src==='pdf')?'; en los ensayos PDF son los valores del reporte del equipo':''}. Duración de la fragua = fin − inicio. En verde: el mejor valor de cada columna.${D.pat?' "Inicio frente al patrón del proyecto" compara cada mezcla con el ensayo de su mismo proyecto que tiene PATRÓN en el nombre.':''}`;
  }else if(S.ana==='rank'){
    const D=rankData(rows);const vals=D.body.map(o=>o.v);const mn=Math.min(...vals),mx=Math.max(...vals);
    const w=v=>mx===mn?100:15+85*(D.R.asc?(mx-v):(v-mn))/(mx-mn);
    box.innerHTML=`<table><thead><tr>${D.head.map((h,i)=>i===4?`<th class="n">${h}</th><th></th>`:`<th class="${i>=5?'n':''}">${h}</th>`).join('')}</tr></thead><tbody>`+
      D.body.map((o,k)=>`<tr data-id="${o.c.id}" class="${k===0?'first':''}">${o.row.map((v,i)=>i===0?`<td class="pos">${v}</td>`:i===1?`<td>${name(o.c)}${o.isP?'<span class="pt">PATRÓN</span>':''}</td>`:i===4?`<td class="n${k===0?' best':''}">${esc(v)}${D.R.u&&v!=='—'?' '+D.R.u:''}</td><td class="bw"><span class="rkb" style="width:${w(o.v)}%;background:${o.c.color}"></span></td>`:`<td class="${i>=5?'n':''}">${esc(v)}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
    $('foot').textContent='';
  }else{
    const D=qcData(rows);
    box.innerHTML=`<table><thead><tr>${D.head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>`+
      D.body.map(o=>`<tr data-id="${o.c.id}"><td>${name(o.c)}</td><td>${esc(mid(o.c))}</td>${o.q.map(x=>`<td><span class="q ${x[0]}"><i></i>${esc(x[1])}</span></td>`).join('')}<td><span class="st ${o.st[0]}">${o.st[1]}</span></td></tr>`).join('')+'</tbody></table>';
    $('foot').textContent='Verde = correcto · amarillo = revisar · rojo = no conforme. Criterios: el registro empezó a más tardar 30 min después del mezclado; se registró el pico de temperatura; hay al menos 12 h de registro; la celda de referencia varió menos de ±0.5 °C; la temperatura inicial está a ±1 °C del resto del grupo; la velocidad tiene un solo pico.';
  }
}
function tableData(){
  const rows=rowsVis();
  if(S.ana==='res'){const D=resData(rows,false);return {name:'Resultados_Fraguas',head:D.head,body:D.body.map(o=>o.r)};}
  if(S.ana==='rank'){const D=rankData(rows);return {name:'Ranking_Fraguas',head:D.head,body:D.body.map(o=>o.row)};}
  const D=qcData(rows);return {name:'Control_Calidad_Fraguas',head:D.head,body:D.body.map(o=>[o.c.label,mid(o.c),...o.q.map(x=>x[1]+(x[0]==='ok'?'':x[0]==='warn'?' (revisar)':' (no conforme)')),o.st[1]])};
}

/* ============ Archivador ============ */
const FOLDER_IC='<svg viewBox="0 0 24 24"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" fill="#0099cc"/><path d="M3 9h18v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" fill="#33b3dd"/></svg>';
function renderArch(){
  const box=$('arch'),cr=$('crumb');const q=S.q.trim().toLowerCase();
  if(!S.curves.length){cr.innerHTML='<b>Archivador de fraguas</b>';box.innerHTML='<section class="empty" id="arch-empty"><h2>El Archivador está vacío</h2><p>Todo lo que cargues (TXT o PDF) se guarda aquí automáticamente, ordenado por proyecto.</p><span class="b cel">Cargar archivos</span></section>';$('arch-empty').onclick=()=>$('file').click();return;}
  if(!S.folder&&!q){
    cr.innerHTML='<b>Archivador de fraguas</b> · '+S.curves.length+' ensayos guardados';
    const projs=[...new Set(S.curves.map(c=>c.proj))].sort((a,b)=>a.localeCompare(b,'es'));
    box.innerHTML='<div class="folders">'+projs.map(p=>{const L=S.curves.filter(c=>c.proj===p);const nc=L.filter(c=>c.cmp).length;const last=L.map(c=>c.meta['Mix Date']||'').sort().pop();
      return `<div class="fold" data-p="${esc(p)}">${FOLDER_IC}<div><b>${esc(p)}</b><small>${L.length} ensayo(s)${last?' · último '+esc(last):''}</small>${nc?`<small style="color:var(--verde-d);font-weight:bold">${nc} en comparación</small>`:''}</div></div>`;}).join('')+'</div>';
    return;
  }
  const L=S.curves.filter(c=>(!S.folder||c.proj===S.folder)&&(!q||(c.label+' '+mid(c)+' '+c.proj+' '+c.file).toLowerCase().includes(q)));
  cr.innerHTML=`<a data-nav="root">Archivador</a> / <b>${S.folder?esc(S.folder):'Resultados de búsqueda'}</b>`;
  const nc=L.filter(c=>c.cmp).length;
  box.innerHTML=`<div class="arch-act"><span class="lbl">${L.length} ensayo(s) · ${nc} en comparación</span>
    <button class="b sm" data-all="1">Marcar todos</button><button class="b sm" data-all="0">Desmarcar todos</button><button class="b sm cel" data-go="1">Ir a comparar →</button></div>
    <div class="ts"><table><thead><tr><th class="ck">Comparar</th><th>Ensayo</th><th>Mix ID</th>${S.folder?'':'<th>Proyecto</th>'}<th class="n">a/c</th><th class="n">Fecha mezcla</th><th class="n">Inicio de fragua</th><th class="n">Fin de fragua</th><th class="n">Duración</th><th class="n">T máx (°C)</th><th>Origen</th><th></th></tr></thead><tbody>`+
    (L.length?L.map(c=>{const m=P.get(c.id).m;const man=m.fiSrc==='manual'||m.ffSrc==='manual';return `<tr data-id="${c.id}"><td class="ck"><input type="checkbox" data-ck ${c.cmp?'checked':''}></td><td>${esc(c.label)}${man?'<span class="tag-m">MANUAL</span>':''}</td><td>${esc(mid(c))}</td>${S.folder?'':`<td>${esc(c.proj)}</td>`}<td class="n">${esc(c.meta['Water/Cement Ratio']||'—')}</td><td class="n">${esc([c.meta['Mix Date'],c.meta['Mix Time']].filter(Boolean).join(' '))}</td><td class="n">${fmtH(m.fi)}</td><td class="n">${fmtH(m.ff)}</td><td class="n">${fmtDur(m.intv)}</td><td class="n">${fmt(m.tMax,1)}</td><td>${origen(c)}</td><td><div class="acts"><button data-open>Ver</button>${can('resultados:registrar')?'<button class="del" data-del>Anular</button>':''}</div></td></tr>`;}).join(''):`<tr><td colspan="12" style="color:var(--mut)">Sin resultados.</td></tr>`)+'</tbody></table></div>';
}
$('arch').addEventListener('click',e=>{
  const f=e.target.closest('.fold');if(f){S.folder=f.dataset.p;S.q='';$('q').value='';renderArch();return;}
  const all=e.target.closest('[data-all]');if(all){const v=all.dataset.all==='1';const q=S.q.trim().toLowerCase();S.curves.filter(c=>(!S.folder||c.proj===S.folder)&&(!q||(c.label+' '+mid(c)+' '+c.proj+' '+c.file).toLowerCase().includes(q))).forEach(c=>{c.cmp=v;guardarCmp();});renderAll();return;}
  if(e.target.closest('[data-go]')){setView('cmp');if(vis().length)startPlay(0);return;}
  const tr=e.target.closest('tr[data-id]');if(!tr)return;const c=byId(tr.dataset.id);if(!c)return;
  if(e.target.closest('[data-ck]')){c.cmp=e.target.checked;guardarCmp();renderAll();return;}
  if(e.target.closest('[data-open]')){openDet(c.id);return;}
  const d=e.target.closest('[data-del]');
  if(d)anular(c);
});
$('crumb').addEventListener('click',e=>{if(e.target.closest('[data-nav]')){S.folder=null;S.q='';$('q').value='';renderArch();}});

/* ============ Detalle del ensayo (marcar FI / FF) ============ */
let chart2=null,hov2=null;
const SRC_TXT={guardada:'guardada',auto:'calculada',equipo:'del equipo (PDF)',manual:'marcada a mano'};
function openDet(id){S.det=id;S.mark=null;hov2=null;renderDet();$('det').classList.add('show');document.body.style.overflow='hidden';}
function closeDet(){$('det').classList.remove('show');S.det=null;S.mark=null;document.body.style.overflow='';if(chart2){chart2.destroy();chart2=null;}}
function detSeries(c){const xs=[],ys=[];let s=0;while(s<c.t.length-2&&c.t[s]<600)s++;const sm=smoothArr(c.tc,2);for(let i=s;i<c.t.length;i++){xs.push(c.t[i]/3600+c.offsetH);ys.push(sm[i]);}return {xs,ys};}
function renderDet(){
  const c=byId(S.det);if(!c){closeDet();return;}
  const m=metrics(c),M=c.meta,man=m.fiSrc==='manual'||m.ffSrc==='manual';
  const rows=rowsVis();const q=qcFor({c,m},median((rows.length?rows:[{m}]).map(r=>r.m.tIni)));
  const r=(k,v)=>v&&v!=='—'?`<dt>${k}</dt><dd>${esc(v)}</dd>`:'';
  $('det-in').innerHTML=`
  <div class="det-h">
    <div class="t"><h3>${esc(c.src==='pdf'?c.label:mid(c)+' · '+c.label)}${man?'<span class="tag-m">MANUAL</span>':''}</h3><p>${esc(c.proj)} · Celda ${esc(M['Test Cell']||'—')} · a/c ${esc(M['Water/Cement Ratio']||'—')} · Mezcla ${esc([M['Mix Date'],M['Mix Time']].filter(Boolean).join(' '))} · ${origen(c)}</p></div>
    ${can('resultados:registrar')?`<div class="mk"><button class="fi ${S.mark==='fi'?'on':''}" data-mk="fi">Marcar FI</button><button class="ff ${S.mark==='ff'?'on':''}" data-mk="ff">Marcar FF</button></div>`:''}
    ${can('resultados:registrar')?`<button class="ib" data-reset title="Volver a la fragua ${c.src==='pdf'?'del equipo':'calculada'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>`:''}
    <button class="ib" data-png title="Descargar gráfico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg></button>
    <button class="ib x" data-close title="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  </div>
  ${vinculoHtml(c)}
  <div class="dk">
    <div class="fi"><span>Inicio de fragua</span><b>${fmtH(m.fi)}</b><small>${SRC_TXT[m.fiSrc]}</small></div>
    <div class="ff"><span>Fin de fragua</span><b>${fmtH(m.ff)}</b><small>${SRC_TXT[m.ffSrc]}</small></div>
    <div><span>Duración de la fragua</span><b>${fmtDur(m.intv)}</b><small>fin − inicio</small></div>
    <div><span>T° pico</span><b>${fmt(m.tMax,1)} °C</b><small>a las ${fmtH(m.hMax)}</small></div>
    <div><span>Alza térmica</span><b>${fmt(m.rise,1)} °C</b><small>T máx − T mín</small></div>
    <div><span>Lecturas</span><b>${m.n}</b><small>cada ${esc(M['Time Increment, hh:mm:ss']||'—')}</small></div>
  </div>
  <div class="det-c ${S.mark?'marking':''}" id="det-c"><canvas id="chart2"></canvas>${S.mark?`<span class="hint">Haz clic en la curva para marcar el ${S.mark==='fi'?'inicio':'fin'} de fragua</span>`:''}</div>
  <div class="det-b">
    <div><h4>Térmico y madurez</h4><dl class="dl">${r('T inicial',fmt(m.tIni,2)+' °C')}${r('T mínima',fmt(m.tMin,2)+' °C')}${r('Fin del periodo de inducción',fmtH(m.hMin)+' h')}${r('Velocidad máxima',fmt(m.rMax,2)+' °C/h a las '+fmtH(m.hR))}${r('Madurez Nurse-Saul 12 h',fmt(m.M12,0)+' °C·h')}${r('Edad equivalente 12 h',fmt(m.te12,1)+' h')}${m.trRange==null?'':r('Índice térmico 12 h',fmt(m.TI12,0)+' °C·h')}
      ${c.src==='pdf'?[6,12,18,24].map((h,i)=>r('Temp. acumulada '+h+' h (equipo)',fmt(c.eq.ct[i],0)+' °C·h')).join(''):''}</dl></div>
    <div><h4>Control de calidad</h4><dl class="dl">${QC.map((h,i)=>`<dt>${h}</dt><dd><span class="q ${q[i][0]}"><i></i>${esc(q[i][1])}</span></dd>`).join('')}</dl></div>
    <div><h4>Mezcla y registro</h4><dl class="dl">${r('Mix ID',M['Mix ID'])}${r('Tipo',M['Mix Type'])}${r('Masa',M['Mix Mass, g']?M['Mix Mass, g']+' g':'')}${r('Técnico',M['Technician'])}${c.src==='pdf'?r('Addl Info 1',M['Addl Info 1'])+r('Addl Info 2',M['Addl Info 2'])+r('Addl Info 3',M['Addl Info 3']):r('Descripción',M['Addl Info 3'])}${r('Inicio de registro',[M['Start Date'],M['Start Time']].filter(Boolean).join(' '))}${r('Mezclado → registro',fmtH(c.offsetH)+' h')}${r('Archivo',c.file)}</dl></div>
  </div>`;
  drawDet(c,m);
}
function drawDet(c,m){
  if(chart2){chart2.destroy();chart2=null;}
  const {xs,ys}=detSeries(c);const pts=xs.map((x,i)=>({x,y:ys[i]}));
  const fx=Math.max(2,Math.ceil(xs[xs.length-1]/2)*2);const st=fx>36?4:2;
  const v=ys.filter(y=>y!=null);const yMin=Math.floor(Math.min(...v)/2)*2,yMax=Math.ceil((Math.max(...v)+.4)/2)*2;
  const plug={id:'det',
    beforeDraw(ch){const g=ch.ctx;g.save();g.fillStyle='#fff';g.fillRect(0,0,ch.width,ch.height);g.restore();},
    afterDatasetsDraw(ch){
      const g=ch.ctx,a=ch.chartArea,x=ch.scales.x,y=ch.scales.y;g.save();
      g.strokeStyle='#9ca6ad';g.strokeRect(a.left+.5,a.top+.5,a.right-a.left-1,a.bottom-a.top-1);
      if(c.src!=='pdf'){[[m.lvI,S.frI+' %'],[m.lvF,S.frF+' %']].forEach(([lv,t])=>{if(lv==null)return;const py=y.getPixelForValue(lv);g.strokeStyle='#b8c2c8';g.setLineDash([2,3]);g.beginPath();g.moveTo(a.left,py);g.lineTo(a.right,py);g.stroke();g.setLineDash([]);g.fillStyle='#8b959c';g.font='11px Arial';g.textAlign='right';g.fillText(t,a.right-6,py-4);});}
      const vline=(h,col,lab)=>{if(h==null)return;const px=x.getPixelForValue(h);if(px<a.left||px>a.right)return;g.strokeStyle=col;g.lineWidth=1.8;g.setLineDash([5,4]);g.beginPath();g.moveTo(px,a.top);g.lineTo(px,a.bottom);g.stroke();g.setLineDash([]);
        g.font='bold 11px Arial';const w=g.measureText(lab).width+12;const lx=Math.min(px+4,a.right-w-2);const ly=lab.startsWith('FI')?a.top+8:a.top+32;g.fillStyle=col;g.fillRect(lx,ly,w,18);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.fillText(lab,lx+6,ly+9.5);};
      if(m.fi!=null&&m.ff!=null){const pa=x.getPixelForValue(m.fi),pb=x.getPixelForValue(m.ff);g.fillStyle='rgba(76,175,62,.07)';g.fillRect(pa,a.top,pb-pa,a.bottom-a.top);}
      vline(m.fi,'#4caf3e','FI '+fmtH(m.fi));vline(m.ff,'#0099cc','FF '+fmtH(m.ff));
      if(S.mark&&hov2!=null){const px=x.getPixelForValue(hov2);const yy=interpXY(xs,ys,hov2);g.strokeStyle=S.mark==='fi'?'#4caf3e':'#0099cc';g.lineWidth=1;g.beginPath();g.moveTo(px,a.top);g.lineTo(px,a.bottom);g.stroke();
        if(yy!=null){const py=y.getPixelForValue(yy);g.fillStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(px,py,5,0,7);g.fill();g.stroke();}
        const t=fmtH(hov2)+(yy!=null?' · '+yy.toFixed(1)+' °C':'');g.font='bold 11px Arial';const w=g.measureText(t).width+12;const lx=Math.max(a.left,Math.min(px-w/2,a.right-w));g.fillStyle='#1d2327';g.fillRect(lx,a.bottom-22,w,18);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.fillText(t,lx+6,a.bottom-12.5);}
      g.restore();}};
  const f={family:'Arial',size:11.5};
  chart2=new Chart($('chart2'),{type:'line',data:{datasets:[{data:pts,borderColor:'#0099cc',borderWidth:2.4,pointRadius:0,tension:.3,fill:'start',backgroundColor:(ctx)=>{const ch=ctx.chart;if(!ch.chartArea)return 'rgba(0,153,204,.1)';const gr=ch.ctx.createLinearGradient(0,ch.chartArea.top,0,ch.chartArea.bottom);gr.addColorStop(0,'rgba(0,153,204,.22)');gr.addColorStop(1,'rgba(0,153,204,.02)');return gr;}}]},
    options:{responsive:true,maintainAspectRatio:false,animation:false,parsing:false,plugins:{legend:{display:false},tooltip:{enabled:false}},layout:{padding:{top:6,right:10}},
      scales:{x:{type:'linear',min:0,max:fx,title:{display:true,text:'Tiempo desde el mezclado (Tmix), hh:mm',font:{family:'Arial',size:12.5,weight:'bold'}},ticks:{stepSize:st,font:f,callback:v=>fmtH(v),maxRotation:0},grid:{color:'#eef1f3'},border:{display:false}},
        y:{min:yMin,max:yMax,title:{display:true,text:'Temperatura, °C',font:{family:'Arial',size:12.5,weight:'bold'}},ticks:{stepSize:2,font:f,callback:v=>v.toFixed(0)},grid:{color:'#eef1f3'},border:{display:false}}}},plugins:[plug]});
  const cv2=$('chart2');
  cv2.onmousemove=e=>{if(!S.mark||!chart2)return;const rc=cv2.getBoundingClientRect(),px=e.clientX-rc.left,a=chart2.chartArea;hov2=px<a.left||px>a.right?null:chart2.scales.x.getValueForPixel(px);chart2.draw();};
  cv2.onmouseleave=()=>{hov2=null;if(chart2)chart2.draw();};
  cv2.onclick=e=>{
    if(!S.mark||!chart2)return;const rc=cv2.getBoundingClientRect(),px=e.clientX-rc.left,a=chart2.chartArea;if(px<a.left||px>a.right)return;
    let h=chart2.scales.x.getValueForPixel(px);if(h<xs[0]||h>xs[xs.length-1]){toast('Haz clic sobre la curva');return;}
    h=Math.round(h*60)/60;
    const other=S.mark==='fi'?m.ff:m.fi;
    if(other!=null&&((S.mark==='fi'&&h>=other)||(S.mark==='ff'&&h<=other))){toast(S.mark==='fi'?'El inicio debe ser antes del fin de fragua':'El fin debe ser después del inicio de fragua');return;}
    c.manual=Object.assign({},c.manual,{[S.mark]:h});const was=S.mark;S.mark=null;hov2=null;guardar(c);prep();renderDet();renderAll();
    toast((was==='fi'?'Inicio':'Fin')+' de fragua marcado a las '+fmtH(h));
  };
}
$('det').addEventListener('change',e=>{const c=byId(S.det);if(!c)return;if(e.target.id==='vp')cambiarProyecto(c,e.target.value);if(e.target.id==='vd')vincular(c,e.target.value,0);if(e.target.id==='vr')vincular(c,c.diseno,+e.target.value);});
$('det').addEventListener('click',e=>{
  if(e.target.id==='det'){closeDet();return;}
  const mk=e.target.closest('[data-mk]');if(mk){S.mark=S.mark===mk.dataset.mk?null:mk.dataset.mk;hov2=null;renderDet();return;}
  if(e.target.closest('[data-close]')){closeDet();return;}
  if(e.target.closest('[data-reset]')){const c=byId(S.det);if(c&&c.manual){delete c.manual;guardar(c);prep();renderDet();renderAll();toast('Fragua restablecida');}return;}
  if(e.target.closest('[data-png]')&&chart2){const c=byId(S.det);const a=document.createElement('a');a.href=chart2.toBase64Image('image/png',1);a.download=`Fragua_${(mid(c)||c.label).replace(/[^\w.-]+/g,'_')}.png`;document.body.appendChild(a);a.click();a.remove();}
});

/* ============ Render ============ */
function renderAll(){
  prep();$('n-arch').textContent=` (${S.curves.length})`;
  if(S.view==='arch'){renderArch();return;}
  const has=vis().length>0;
  $('empty').classList.toggle('hide',has);$('work').classList.toggle('hide',!has);
  if(!has){pausePlay();play.t=null;if(chart){chart.destroy();chart=null;}return;}
  renderKpis(rowsVis());renderChannels();renderChart();renderTable();setPlayUI();
}
function refreshData(){renderAll();}
function setView(v){
  S.view=v;$('v-cmp').classList.toggle('hide',v!=='cmp');$('v-arch').classList.toggle('hide',v!=='arch');
  [...$('views').children].forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  $('btn-png').classList.toggle('hide',v!=='cmp');$('btn-csv').classList.toggle('hide',v!=='cmp');
  if(v==='arch')pausePlay();
  renderAll();
}

/* ============ Exportar ============ */
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('Tabla copiada. Pégala en Excel.');}catch(e){const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');toast('Tabla copiada.');}catch(_){toast('No se pudo copiar.');}a.remove();}}
function download(name,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
const today=()=>new Date().toISOString().slice(0,10);
const toCSV=d=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';return '﻿'+[d.head,...d.body].map(r=>r.map(q).join(';')).join('\r\n');};
$('btn-copy').addEventListener('click',()=>{const d=tableData();copyText([d.head,...d.body].map(r=>r.join('\t')).join('\n'));});
$('btn-dl').addEventListener('click',()=>{if(!exigir('datos:exportar'))return;const d=tableData();download(`${d.name}_${today()}.csv`,toCSV(d),'text/csv;charset=utf-8');});
$('btn-csv').addEventListener('click',()=>{if(!exigir('datos:exportar'))return;const rows=rowsVis();if(!rows.length){toast('No hay ensayos.');return;}const D=resData(rows,true);download(`Resultados_Fraguas_${today()}.csv`,toCSV({head:D.head,body:D.body.map(o=>o.r)}),'text/csv;charset=utf-8');});
function chartImage(){
  const keep=hoverX;hoverX=null;chart.draw();
  const src=chart.canvas,sc=src.width/chart.width;const v=vis();const a=chart.chartArea;
  const cn=document.createElement('canvas');cn.width=src.width;cn.height=src.height;const g=cn.getContext('2d');g.drawImage(src,0,0);
  hoverX=keep;chart.draw();
  g.font=`${12*sc}px Arial`;const L=v.map((c,k)=>`${k+1}: ${dispName(c)}`);
  const tw=Math.max(...L.map(l=>g.measureText(l).width)),lh=18*sc,pd=8*sc,lw=22*sc,bw=tw+lw+pd*3,bh=L.length*lh+pd*1.4,bx=a.right*sc-bw-8*sc,by=a.top*sc+8*sc;
  g.fillStyle='rgba(255,255,255,.95)';g.fillRect(bx,by,bw,bh);g.strokeStyle='#d6dde1';g.strokeRect(bx,by,bw,bh);g.textBaseline='middle';g.textAlign='right';
  L.forEach((l,k)=>{const y=by+pd*.7+lh*k+lh/2;g.fillStyle='#1d2327';g.fillText(l,bx+pd+tw,y);g.fillStyle=v[k].color;g.fillRect(bx+pd*2+tw,y-1.5*sc,lw,3*sc);});
  return cn;
}
$('btn-png').addEventListener('click',()=>{if(!chart||!vis().length){toast('No hay curvas.');return;}const a=document.createElement('a');a.href=chartImage().toDataURL('image/png');a.download='Fraguas_'+today()+'.png';document.body.appendChild(a);a.click();a.remove();});

/* ============ Eventos ============ */
const fileIn=$('file');
$('btn-up').addEventListener('click',()=>fileIn.click());
$('empty').addEventListener('click',()=>fileIn.click());
fileIn.addEventListener('change',e=>{addFiles([...e.target.files]);fileIn.value='';});
let dd=0;
document.addEventListener('dragenter',e=>{if(enPanel()&&e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){dd++;$('veil').classList.add('show');}});
document.addEventListener('dragleave',()=>{dd=Math.max(0,dd-1);if(!dd)$('veil').classList.remove('show');});
document.addEventListener('dragover',e=>{if(enPanel())e.preventDefault();});
document.addEventListener('drop',e=>{if(!enPanel())return;e.preventDefault();dd=0;$('veil').classList.remove('show');if(e.dataTransfer.files.length)addFiles([...e.dataTransfer.files]);});

const chl=$('ch-list');
chl.addEventListener('click',e=>{
  const row=e.target.closest('.cr');if(!row)return;const c=byId(row.dataset.id);if(!c)return;
  if(e.target.closest('[data-a=rm]')){c.cmp=false;guardarCmp();S.hl=null;renderAll();return;}
  openDet(c.id);
});
chl.addEventListener('mouseover',e=>{const r=e.target.closest('.cr');const c=r&&byId(r.dataset.id);const id=c?c.id:null;if(id!==S.hl){S.hl=id;renderChart();}});
chl.addEventListener('mouseleave',()=>{S.hl=null;renderChart();});
$('btn-add').addEventListener('click',()=>setView('arch'));
$('btn-clear').addEventListener('click',e=>{const b=e.currentTarget;if(!b.dataset.arm){b.dataset.arm='1';b.textContent='¿Seguro?';setTimeout(()=>{delete b.dataset.arm;b.textContent='Vaciar comparación';},3000);return;}delete b.dataset.arm;b.textContent='Vaciar comparación';vis().forEach(x=>{x.cmp=false;});guardarCmp();renderAll();});
$('tbl').addEventListener('click',e=>{const tr=e.target.closest('tr[data-id]');if(tr)openDet(tr.dataset.id);});
$('views').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v);});
$('q').addEventListener('input',e=>{S.q=e.target.value;renderArch();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.det)closeDet();});

function tabs(id,fn){$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;[...$(id).children].forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.v);});}
tabs('t-mode',v=>{S.mode=v;S.zoom=null;prep();renderChart();updateValues();});
tabs('t-ana',v=>{S.ana=v;renderTable();});
$('sel-rank').innerHTML=Object.entries(RANKS).map(([k,r])=>`<option value="${k}">${r.l}</option>`).join('');
$('sel-rank').addEventListener('change',e=>{S.rank=e.target.value;renderTable();});
$('btn-play').addEventListener('click',()=>{if(play.on)pausePlay();else startPlay(play.t==null?0:play.t);});
$('prog').addEventListener('input',e=>{pausePlay();const fx=fullX();const v=+e.target.value/1000*fx;play.t=v>=fx?null:v;S.zoom=null;renderChart();updateValues();setPlayUI();});

const cv=$('chart');const pos=e=>{const r=cv.getBoundingClientRect();return {px:e.clientX-r.left,py:e.clientY-r.top};};
/* Arrastrar no marca nada: con una ventana de 12/6/3 h, arrastrar mueve el gráfico de un lado a otro */
let arrastre=null;
cv.addEventListener('mousemove',e=>{
  if(!chart||play.on)return;const{px,py}=pos(e);const a=chart.chartArea;
  if(arrastre){const dh=(px-arrastre.px)/(a.right-a.left)*(arrastre.z[1]-arrastre.z[0]);moverVentana(arrastre.z[0]-dh);return;}
  if(px<a.left||px>a.right||py<a.top||py>a.bottom){if(hoverX!=null){hoverX=null;chart.draw();updateValues();}return;}
  if(play.t!=null)return;hoverX=chart.scales.x.getValueForPixel(px);chart.draw();updateValues();
});
cv.addEventListener('mouseleave',()=>{if(arrastre)return;hoverX=null;if(chart)chart.draw();updateValues();});
cv.addEventListener('mousedown',e=>{if(!chart||play.on||!S.zoom)return;e.preventDefault();arrastre={px:pos(e).px,z:S.zoom.slice()};hoverX=null;$('cwrap').classList.add('moviendo');});
window.addEventListener('mouseup',()=>{if(!arrastre)return;arrastre=null;$('cwrap').classList.remove('moviendo');});
$('t-win').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)ponerVentana(+b.dataset.v||0);});
$('pan').addEventListener('input',e=>{if(!S.zoom)return;const fx=fullX(),w=S.zoom[1]-S.zoom[0];moverVentana(+e.target.value/1000*(fx-w));});
raiz.querySelectorAll('[data-pan]').forEach(b=>b.addEventListener('click',()=>{if(!S.zoom)return;const w=S.zoom[1]-S.zoom[0];moverVentana(S.zoom[0]+(+b.dataset.pan)*w/2);}));
let rz;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(chart)renderChart();},150);});

let visto=false;
window.renderThermocrete=function(){
  if(S.det)closeDet();
  cargar();S.folder=fmtProy()||(S.folder&&S.curves.some(c=>c.proj===S.folder)?S.folder:null);$('btn-up').classList.toggle('hide',!can('resultados:registrar'));setView(S.view);
  if(!visto&&vis().length&&S.view==='cmp'){visto=true;startPlay(0);}
  if(tcProy){const p=tcProy;tcProy='';if(S.curves.some(c=>c.proj===p)){S.folder=p;setView('arch');}}
  if(tcSel){const id=tcSel;tcSel=null;if(byId(id))openDet(id);}
};
})();
