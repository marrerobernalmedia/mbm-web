// Entradas gratis a las grabaciones (Eliam, 11-nov-2026): solo se reservan dentro de la app.
// Datos: grabaciones.json (fecha, lugar, cupo). Servidor: reservas.php. Puerta y lista: entradas-admin.php.
// index.html pone ENTRADAS.seccion() en el Inicio y llama ENTRADAS.pintar() después de cada render.
// Cuba en Casa monta esta misma pieza con window.ENTRADAS_CFG = { base, app, play, ios, esApp, etiqueta } (base = dirección de El Home, donde viven las reservas).
(() => {
  const CFG = window.ENTRADAS_CFG || {}, B = CFG.base || "", APP = CFG.app || "El Home de la Risa";
  const PLAY = CFG.play || "https://play.google.com/store/apps/details?id=com.marrerobernalmedia.elhome";
  const IOS = "ios" in CFG ? CFG.ios : "https://apps.apple.com/app/el-home-de-la-risa/id6836433003";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  // ¿Estamos dentro de la app? (app de iPhone/iPad, o la de Android de Google Play)
  try { if (/^android-app:\/\/com\.marrerobernalmedia\.elhome/.test(document.referrer)) ls.set("mbm_twa", "1"); } catch (e) {}
  const esApp = () => {
    if (CFG.esApp) return !!CFG.esApp();
    const C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) return true;
    if (ls.get("mbm_twa") === "1") return true;
    return /Android/i.test(navigator.userAgent) && window.matchMedia("(display-mode: standalone)").matches;
  };
  const disp = (() => { let d = ls.get("mbm_disp"); if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join(""); ls.set("mbm_disp", d); } return d; })();
  const DIA = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"], MES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const larga = f => { const [y, m, d] = f.split("-").map(Number); const w = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay(); return DIA[w] + " " + d + " de " + MES[m - 1]; };
  const limite = iso => { const d = new Date(iso); return isNaN(d) ? "plazo" : DIA[d.getDay()] + " " + d.getDate() + " de " + MES[d.getMonth()] + " a las " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
  const hoy = () => window.MBM_TODAY || new Date().toISOString().slice(0, 10);

  const css = `
.en-sec{margin-bottom:22px}
.en-tel{display:flex;align-items:stretch;gap:8px}.en-tel span{display:flex;align-items:center;padding:0 12px;border:1px solid #444;border-radius:10px;font-weight:800;color:var(--mute)}.en-tel input{flex:1;min-width:0}
.en-ojo{font-size:13px;line-height:1.4;border-left:3px solid var(--bulb);background:rgba(255,211,107,.08);padding:8px 10px;border-radius:0 8px 8px 0;margin:10px 0}
.en-reconf{border:1px solid var(--bulb);border-radius:12px;padding:12px;margin:10px 0}
.en-conf.en-reconf .si{background:var(--lime);border-color:var(--lime);color:#111;font-size:16px;padding:14px 8px}.en-reconf .en-msg{display:block}
.en-vacio{color:var(--mute);padding:8px 0 30px}
.en-rec{display:block;width:100%;margin:14px 0 6px;padding:12px;border:1px dashed #555;border-radius:12px;background:none;color:var(--fg);font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-align:center}.en-rec small{display:block;font-weight:400;color:var(--mute);font-size:12.5px;margin-top:2px}
.en-sec h2 small{font-weight:600}
.en-list{display:grid;gap:12px}
@media(min-width:900px){.en-list{grid-template-columns:repeat(2,1fr)}}
.en-card{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden}
.en-pic{position:relative;aspect-ratio:16/7;background:#000;overflow:hidden}
.en-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.en-badge{position:absolute;left:10px;top:10px;background:var(--bulb);color:#111;font-weight:800;font-size:12px;letter-spacing:.04em;border-radius:999px;padding:5px 10px}
.en-body{padding:12px 14px 14px}
.en-body h3{margin:0 0 2px;font-size:18px;font-weight:800}
.en-body .en-sub{color:var(--mute);font-size:13.5px}
.en-when{display:flex;gap:10px;align-items:center;margin:10px 0 12px}
.en-cal{flex:none;width:52px;border-radius:10px;overflow:hidden;text-align:center;background:var(--bg2);border:1px solid var(--line)}
.en-cal small{display:block;background:var(--door);color:#fff;font-size:10.5px;font-weight:800;letter-spacing:.06em;padding:2px 0;text-transform:uppercase}
.en-cal b{display:block;font-size:22px;line-height:1.3}
.en-when div:last-child{font-size:13.5px;line-height:1.35}
.en-when em{font-style:normal;color:var(--mute)}
.en-cupo{font-size:12.5px;font-weight:700;color:var(--lime);margin-bottom:8px}
.en-elige{font-size:13px;font-weight:700;color:var(--mute);margin:2px 0 8px}
.en-turno{display:flex;gap:12px;align-items:center;border-top:1px solid var(--line);padding:12px 0 4px}
.en-hora{flex:none;width:86px;text-align:center}.en-hora b{display:block;font-size:19px;font-weight:800;white-space:nowrap}.en-hora small{color:var(--mute);font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.en-tc{flex:1;min-width:0}
.en-cupo.lleno{color:var(--bulb)}
.en-go{width:100%;border:0;border-radius:12px;padding:13px;font-weight:800;font-size:15px;background:var(--lime);color:#111;cursor:pointer;font-family:inherit}
.en-go.mia{background:var(--bulb)}
#enRoot[hidden]{display:none}
.en-sheet{max-height:92vh;overflow-y:auto}
.en-f label{display:block;font-size:13px;font-weight:700;margin:10px 0 4px}
.en-f input{width:100%;padding:12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;font-size:16px}
.en-n{display:flex;align-items:center;gap:12px}
.en-n button{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--fg);font-size:22px;font-weight:700;cursor:pointer}
.en-n b{font-size:24px;min-width:28px;text-align:center}
.en-msg{min-height:20px;font-size:13.5px;margin:8px 0;color:#ff8a8a}
.en-ticket{background:#fff;color:#111;border-radius:16px;padding:16px;text-align:center;margin:6px 0 10px}
.en-ticket .qr svg{width:210px;height:210px;display:block;margin:6px auto}
.en-ticket h4{margin:0;font-size:17px}
.en-ticket p{margin:2px 0;color:#333!important;font-size:13.5px}
.en-ticket .cod{font-size:22px;font-weight:900;letter-spacing:.18em;margin-top:4px}
.en-est{display:inline-block;font-weight:800;font-size:12px;border-radius:999px;padding:4px 10px;margin:4px 0}
.en-est.confirmada{background:#1f7a1f;color:#fff}.en-est.espera{background:#f2c14e;color:#111}
.en-conf{border:1px solid #444;border-radius:12px;padding:12px;margin:8px 0}.en-conf p{margin:0 0 10px;font-weight:700;color:var(--fg)}.en-conf div{display:flex;gap:8px}.en-conf button{flex:1;border-radius:10px;padding:11px 8px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;border:1px solid #444;background:none;color:var(--fg)}.en-conf .si{background:#b3261e;border-color:#b3261e;color:#fff}
.en-pushok{font-size:13.5px;font-weight:700;color:var(--lime);margin:10px 0 4px}
.en-aviso{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 76px);z-index:60;display:flex;align-items:center;gap:10px;background:#1d1a22;border:1px solid #444;border-radius:14px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.5);color:var(--fg);font-size:13.5px;line-height:1.25}
.en-aviso span{flex:1}.en-aviso .ok{border:0;border-radius:10px;background:var(--lime);color:#111;font:inherit;font-weight:800;padding:9px 12px;cursor:pointer;white-space:nowrap}.en-aviso .x{border:0;background:none;color:var(--mute);font-size:20px;line-height:1;padding:4px 6px;cursor:pointer}
@media(min-width:900px){.en-aviso{left:auto;right:20px;bottom:20px;max-width:420px}}
.en-link{background:none;border:0;color:var(--mute);text-decoration:underline;font:inherit;font-size:13px;cursor:pointer;padding:8px 0}
.en-store{display:flex;align-items:center;gap:10px;justify-content:center;background:#000;color:#fff;border:1px solid #444;border-radius:12px;padding:12px;font-weight:800;text-decoration:none;margin:8px 0}
.en-stores{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0;align-items:start}
.en-stores>div{min-width:0;text-align:center}
.en-badge-t{display:block}.en-badge-t img{display:block;height:46px;width:auto;max-width:100%;margin:0 auto}.en-badge-t.off{opacity:.6}
.en-stores .en-store{margin:0;padding:10px 8px;gap:8px;text-align:left;line-height:1.15;font-size:15px}
.en-store small{display:block;font-size:10px;font-weight:600;opacity:.75;white-space:nowrap}
.en-store.off{opacity:.55}
.en-soon{display:block;margin-top:6px;font-size:12px;font-style:normal;font-weight:700;color:var(--mute)}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  let G = null, F = [], cupos = {}, mias = [], cargado = 0, cargando = null;
  const cargar = (forzar) => {
    if (cargando) return cargando;
    if (!forzar && G && Date.now() - cargado < 60000) return Promise.resolve();
    cargando = Promise.all([
      fetch(B ? B + "reservas.php?accion=grabaciones" : "grabaciones.json", { cache: "no-cache" }).then(r => r.json()).catch(() => G || []),
      fetch(B + "reservas.php?accion=cupos", { cache: "no-store" }).then(r => r.json()).catch(() => ({})),
      fetch(B + "reservas.php?accion=mias&disp=" + disp, { cache: "no-store" }).then(r => r.json()).catch(() => null)
    ]).then(([g, c, m]) => {
      G = (g || []).filter(x => x.fecha >= hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha));
      // Turnos (p. ej. 3 PM y 6 PM): cada turno es una función con su propio cupo e id "<grabación>-<turno>"
      G.forEach(x => { x.funciones = (x.turnos && x.turnos.length ? x.turnos : [{ id: "", hora: x.hora, cupo: x.cupo }]).map(t => Object.assign({}, x, { turnos: null, funciones: null, grupo: x.id, id: t.id ? x.id + "-" + t.id : x.id, hora: t.hora || "", cupo: t.cupo })); });
      F = G.flatMap(x => x.funciones);
      cupos = (c && c.cupos) || cupos;
      if (m && m.reservas) { mias = m.reservas; ls.set("mbm_mias", JSON.stringify(mias)); }
      else { try { mias = JSON.parse(ls.get("mbm_mias") || "[]"); } catch (e) {} }
      cargado = Date.now();
    }).finally(() => { cargando = null; });
    return cargando;
  };
  const mia = id => mias.find(r => r.grabacion === id && r.estado !== "cancelada");
  // cupo 0 (o el número enorme que devuelve el servidor) = sin límite de entradas
  const libres = g => { const c = cupos[g.id], cap = c ? c.cupo : g.cupo; if (!(cap > 0) || cap >= 1e6) return Infinity; return c ? Math.max(0, c.cupo - c.ocupadas) : g.cupo; };

  const lugarHtml = g => g.lugar ? `📍 ${esc(g.lugar)}${g.direccion ? `<br><em>${esc(g.direccion)}</em>` : ""}${g.mapa ? `<br><a href="${esc(g.mapa)}" target="_blank" rel="noopener" data-yt style="color:var(--lime);font-weight:700">Cómo llegar →</a>` : ""}` : "<em>El lugar te lo avisamos en la app</em>";
  function turno(f, varios) {
    const r = mia(f.id), l = libres(f), otra = !r && f.grupo !== f.id && F.some(x => x.grupo === f.grupo && x.id !== f.id && mia(x.id));
    const cupo = r ? (r.confirmar ? "⚠️ Confirma tu asistencia" : r.estado === "espera" ? "Estás en la lista de espera" : `Tienes ${r.cantidad} ${r.cantidad == 1 ? "entrada" : "entradas"}`) : !f.abierta ? "Reservas cerradas" : l <= 0 ? "Lleno · lista de espera" : l === Infinity ? "Entradas Gratis" : l <= Math.max(10, f.cupo * 0.25) ? `¡Quedan solo ${l}!` : "Entradas Gratis · Cupo Limitado";
    const btn = r ? `<button class="en-go mia" data-en-ver="${esc(f.id)}">${r.confirmar ? "✅ Confirmar que voy" : "🎟️ Ver mi entrada"}</button>` : !f.abierta || otra ? "" : `<button class="en-go" data-en-res="${esc(f.id)}">🎟️ Reservar${varios ? "" : " gratis"}</button>`;
    return `<div class="en-turno">${f.hora ? `<div class="en-hora"><b>${esc(f.hora)}</b>${varios ? "<small>turno</small>" : ""}</div>` : ""}<div class="en-tc"><div class="en-cupo${l <= 0 && !r ? " lleno" : ""}">${cupo}</div>${btn}</div></div>`;
  }
  function tarjeta(g) {
    const [, m, d] = g.fecha.split("-").map(Number), varios = g.funciones.length > 1;
    return `<div class="en-card"><div class="en-pic"><img src="${esc(B + (g.banner || "og.jpg"))}" alt="" loading="lazy"></div>
<div class="en-body"><h3>${esc(g.titulo)}</h3>${g.sub ? `<div class="en-sub">${esc(g.sub)}</div>` : ""}
<div class="en-when"><div class="en-cal"><small>${MES[m - 1].slice(0, 3)}</small><b>${d}</b></div><div><b>${esc(larga(g.fecha).replace(/^./, c => c.toUpperCase()))}</b>${varios ? ` · ${g.funciones.length} turnos` : ""}<br>${lugarHtml(g)}</div></div>
${varios ? `<div class="en-elige">Elige tu turno:</div>` : ""}${g.funciones.map(f => turno(f, varios)).join("")}</div></div>`;
  }
  const html = () => `` + (!G ? `<p class="en-vacio">Cargando…</p>` : G.length ? `<div class="en-list">${G.map(tarjeta).join("")}</div>${esApp() ? `<button type="button" class="en-rec" data-en-rec>¿Ya reservaste en otra de nuestras apps?<small>Trae tus entradas aquí con tu celular</small></button>` : ""}` : `<p class="en-vacio">Por ahora no hay grabaciones con público anunciadas. Activa los avisos 🔔 y te avisamos cuando se abran las entradas.</p>`);
  function seccion() { return `<section class="en-sec" id="entradasSec">${html()}</section>`; }
  function pintar() {
    const pon = () => { const s = document.getElementById("entradasSec"); if (s) s.innerHTML = html(); };
    pon(); cargar().then(pon);
  }

  // --- hoja (reservar / mi entrada / bajar la app)
  let root;
  function hoja(contenido) {
    if (!root) {
      root = document.createElement("div"); root.id = "enRoot"; root.hidden = true;
      root.innerHTML = `<div class="scrim" data-en-x></div><div class="sheet en-sheet" role="dialog" aria-label="Entradas"></div>`;
      document.body.appendChild(root);
      root.addEventListener("click", e => { if (e.target.closest("[data-en-x]")) cerrar(); });
    }
    root.querySelector(".en-sheet").innerHTML = contenido; root.hidden = false;
  }
  const cerrar = () => { if (root) root.hidden = true; };

  function bajarApp(g) {
    hoja(`<h3>Descarga y Reserva</h3>
<p>Las entradas se reservan solo desde la app de ${esc(APP)}. Bájala gratis y reserva tus entradas para <b>${esc(g.titulo)}</b> (${esc(larga(g.fecha))}${g.hora ? ", turno de las " + esc(g.hora) : ""}). En la app también tendrás tu entrada con código para la puerta y los avisos de la grabación.</p>
<div class="en-stores"><div><a class="en-badge-t" href="${PLAY}" target="_blank" rel="noopener"><img src="${B}tiendas/google-play.png" alt="Disponible en Google Play"></a><em class="en-soon">Ya disponible</em></div>
<div>${IOS ? `<a class="en-badge-t" href="${IOS}" target="_blank" rel="noopener"><img src="${B}tiendas/app-store.svg" alt="App Store"></a><em class="en-soon">Ya disponible</em>` : `<span class="en-store off" style="margin:0"> App Store</span><em class="en-soon">En iPhone, muy pronto</em>`}</div></div>
<button class="close" data-en-x>Cerrar</button>`);
  }

  // Celular de Cuba: 8 números. Si pegan el número con +53 o 53 delante, se le quita.
  const telDig = v => { let d = String(v).replace(/\D/g, "").replace(/^00/, ""); if (d.length > 8 && d.startsWith("53")) d = d.slice(2); return d.slice(0, 8); };
  const telBonito = v => { const d = telDig(v); return d.replace(/^(\d)(\d{0,7})$/, (m, a, b) => b ? a + " " + b : a); };

  // Las reservas son las mismas en todas las apps de la red: con el celular con que se reservó, se traen a esta app (Eliam, 30-nov-2026)
  function recuperar() {
    hoja(`<h3>Trae tus entradas a esta app</h3>
<p>Si ya reservaste en otra de nuestras apps, escribe el celular con el que reservaste y tus entradas aparecen aquí también. No pierdes nada: siguen siendo las mismas.</p>
<form class="en-f" id="enRec">
<label for="enTelR">Tu celular de Cuba</label><div class="en-tel"><span>+53</span><input id="enTelR" name="telefono" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="9" placeholder="5 3787159" required value="${esc(telBonito(ls.get("mbm_tel") || ""))}"></div>
<div style="position:absolute;left:-9999px" aria-hidden="true"><input name="web" tabindex="-1" autocomplete="off"></div>
<div class="en-msg" id="enMsgR" role="status"></div>
<button class="en-go" id="enSendR" type="submit">Buscar mis entradas</button>
</form><button class="close" data-en-x>Cerrar</button>`);
    const tel = root.querySelector("#enTelR");
    tel.addEventListener("input", () => { tel.value = telBonito(tel.value); });
    root.querySelector("#enRec").onsubmit = async e => {
      e.preventDefault();
      const msg = root.querySelector("#enMsgR"), send = root.querySelector("#enSendR");
      if (!/^[56]\d{7}$/.test(telDig(tel.value))) { msg.textContent = "Revisa tu celular: son ocho números y empieza por 5 o por 6."; tel.focus(); return; }
      const fd = new FormData(e.target); fd.set("accion", "recuperar"); fd.set("disp", disp);
      send.disabled = true; msg.textContent = "";
      try {
        const r = await fetch(B + "reservas.php", { method: "POST", body: fd }).then(x => x.json());
        if (!r.ok) throw new Error(r.error || "No se pudo consultar. Prueba otra vez.");
        if (!r.reservas.length) { msg.textContent = "No hay entradas reservadas con ese celular para las próximas grabaciones."; send.disabled = false; return; }
        ls.set("mbm_tel", fd.get("telefono"));
        r.reservas.forEach(x => etiqueta(x.grabacion, x.estado));
        await cargar(true); pintar();
        const g = F.find(x => x.id === r.reservas[0].grabacion);
        if (g) entrada(g); else cerrar();
      } catch (err) { msg.textContent = err.message || "Sin conexión. Prueba otra vez."; send.disabled = false; }
    };
  }

  function formulario(g) {
    const max = Math.max(1, g.max || 4), l = libres(g);
    let n = Math.min(2, max);
    hoja(`<h3>Reservar entradas gratis</h3>
<p><b>${esc(g.titulo)}</b>${g.sub ? " · " + esc(g.sub) : ""}<br>${esc(larga(g.fecha).replace(/^./, c => c.toUpperCase()))}${g.hora ? " · <b>turno de las " + esc(g.hora) + "</b>" : ""}${g.lugar ? "<br>📍 " + esc(g.lugar) + (g.direccion ? ", " + esc(g.direccion) : "") : ""}</p>
${l <= 0 ? `<p style="color:var(--bulb)">Ya no quedan entradas. Si te anotas, quedas en la lista de espera y te avisamos si se libera un lugar.</p>` : ""}
<form class="en-f" id="enForm">
<label for="enNom">Tu nombre</label><input id="enNom" name="nombre" autocomplete="name" maxlength="80" required value="${esc(ls.get("mbm_nom") || "")}">
<label for="enTel">Tu celular de Cuba con WhatsApp</label><div class="en-tel"><span>+53</span><input id="enTel" name="telefono" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="9" placeholder="5 3787159" required aria-describedby="enTelAy" value="${esc(telBonito(ls.get("mbm_tel") || ""))}"></div>
<p id="enTelAy" style="font-size:13px;color:var(--mute);margin:4px 0 8px">Ocho números, como en WhatsApp: +53 5 3787159.</p>
<label>¿Cuántas entradas? <span style="font-weight:400;color:var(--mute)">(máximo ${max} por reserva)</span></label>
<p style="font-size:13px;color:var(--mute);margin:2px 0 8px">Una sola reserva por teléfono. Si vienen más de ${max}, cada persona reserva desde su propia app.</p>
<div class="en-n"><button type="button" data-en-n="-1" aria-label="Menos">−</button><b id="enN">${n}</b><button type="button" data-en-n="1" aria-label="Más">+</button></div>
<div style="position:absolute;left:-9999px" aria-hidden="true"><input name="web" tabindex="-1" autocomplete="off"></div>
<p class="en-ojo">📲 <b>Importante:</b> una semana antes de la grabación te escribimos por WhatsApp a este número para la confirmación final. Si no confirmas en 24 horas, tu reserva se cancela y las entradas pasan a otra persona.</p>
<div class="en-msg" id="enMsg" role="status"></div>
<button class="en-go" id="enSend">${l <= 0 ? "Anotarme en la lista de espera" : "Reservar mis entradas"}</button>
<p style="font-size:12px;margin-top:10px">Usamos tu nombre y teléfono solo para la lista de la puerta y para avisarte de esta grabación. <a href="${CFG.privacidad || "privacidad/"}" target="_blank" rel="noopener" style="color:inherit">Privacidad</a></p>
</form><button class="close" data-en-x>Cancelar</button>`);
    root.querySelectorAll("[data-en-n]").forEach(b => b.onclick = () => { n = Math.max(1, Math.min(max, n + +b.dataset.enN)); root.querySelector("#enN").textContent = n; });
    // El celular: solo números, exactamente 8 (sin el +53), y se va diciendo cuántos faltan
    const tel = root.querySelector("#enTel"), ay = root.querySelector("#enTelAy");
    const telVe = () => {
      const d = telDig(tel.value); tel.value = telBonito(d);
      const mal = d && !/^[56]/.test(d);
      ay.textContent = mal ? "Los celulares de Cuba empiezan por 5 o por 6." : d.length === 8 ? "✓ Número completo: +53 " + telBonito(d) : d.length ? "Faltan " + (8 - d.length) + (8 - d.length === 1 ? " número." : " números.") : "Ocho números, como en WhatsApp: +53 5 3787159.";
      ay.style.color = mal ? "#ff6b6b" : d.length === 8 ? "var(--lime)" : "var(--mute)";
      return !mal && d.length === 8;
    };
    tel.addEventListener("input", telVe); telVe();
    root.querySelector("#enForm").onsubmit = async e => {
      e.preventDefault();
      const f = e.target, msg = root.querySelector("#enMsg"), send = root.querySelector("#enSend");
      if (!telVe()) { msg.textContent = "Revisa tu celular: son ocho números y empieza por 5 o por 6."; tel.focus(); return; }
      const fd = new FormData(f); fd.set("accion", "reservar"); fd.set("grabacion", g.id); fd.set("cantidad", n); fd.set("disp", disp);
      send.disabled = true; msg.textContent = "";
      try {
        const r = await fetch(B + "reservas.php", { method: "POST", body: fd }).then(x => x.json());
        if (!r.ok) throw new Error(r.error || "No se pudo reservar. Prueba otra vez.");
        ls.set("mbm_nom", fd.get("nombre")); ls.set("mbm_tel", fd.get("telefono"));
        mias = mias.filter(x => x.codigo !== r.reserva.codigo).concat(r.reserva); ls.set("mbm_mias", JSON.stringify(mias));
        etiqueta(g.id, r.reserva.estado);
        await cargar(true); pintar(); entrada(g, true);
      } catch (err) { msg.textContent = err.message || "Sin conexión. Prueba otra vez."; send.disabled = false; }
    };
  }

  // Etiqueta en OneSignal para avisar solo a quienes reservaron esa grabación
  function etiqueta(id, estado) {
    if (CFG.etiqueta) { try { CFG.etiqueta("grabacion_" + id.replace(/\W/g, "_"), estado); } catch (e) {} return; }
    try { (window.OneSignalDeferred = window.OneSignalDeferred || []).push(OS => { try { OS.User && OS.User.addTag && OS.User.addTag("grabacion_" + id.replace(/\W/g, "_"), estado); } catch (e) {} }); } catch (e) {}
  }

  let qrP = null;
  const qrLib = () => qrP || (qrP = new Promise((ok, no) => { if (window.qrcode) return ok(); const s = document.createElement("script"); s.src = B + "qrcode.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }));
  function entrada(g, recien) {
    const r = mia(g.id); if (!r) { formulario(g); return; }
    const url = (B || location.origin + location.pathname.replace(/[^/]*$/, "")) + "entradas-admin.php?entrada=" + r.codigo;
    const pushOn = document.getElementById("pushLbl") && /✓/.test(document.getElementById("pushLbl").textContent);
    hoja(`<h3>${recien ? (r.estado === "espera" ? "Estás en la lista de espera" : "¡Listo! Tienes tus entradas") : "Tu entrada"}</h3>
${r.estado === "espera" ? `<p>La grabación está llena. Si alguien cancela, tu reserva pasa sola a confirmada y aquí lo vas a ver.</p>` : `<p>Muestra este código en la puerta. También lo encuentras siempre aquí, en la app.</p>`}
<div class="en-ticket"><h4>${esc(g.titulo)}</h4>${g.sub ? `<p>${esc(g.sub)}</p>` : ""}<p><b>${esc(larga(g.fecha).replace(/^./, c => c.toUpperCase()))}${g.hora ? " · " + esc(g.hora) : ""}</b></p>${g.lugar ? `<p>📍 ${esc(g.lugar)}${g.direccion ? "<br>" + esc(g.direccion) : ""}</p>` : ""}${g.mapa ? `<p><a href="${esc(g.mapa)}" target="_blank" rel="noopener" data-yt style="color:#0a58ca;font-weight:700">Cómo llegar →</a></p>` : ""}
<div class="qr" id="enQr"></div><div class="en-est ${esc(r.estado)}">${r.estado === "espera" ? "LISTA DE ESPERA" : "CONFIRMADA"}</div>
<p style="font-size:16px"><b>${esc(r.nombre)}</b> · ${r.cantidad} ${r.cantidad == 1 ? "entrada" : "entradas"}</p><div class="cod">${esc(r.codigo)}</div></div>
${pushOn ? `<p class="en-pushok">🔔 Avisos activados: te recordamos la grabación ✓</p>` : document.getElementById("pushBtn") && !document.getElementById("pushBtn").hidden ? `<button class="en-go" data-en-push>🔔 Activar avisos para recordarte la grabación</button>` : ""}
${r.confirmar ? `<div class="en-conf en-reconf"><p><b>¿Vienes a la grabación?</b> Confirma antes del ${esc(limite(r.confirmar))} o tu reserva se cancela sola.</p><div><button type="button" class="si" data-en-reconf="${esc(r.codigo)}">Sí, voy · confirmar</button></div><div class="en-msg" id="enRcMsg" role="status"></div></div>`
: r.reconf ? `<p class="en-pushok">✅ Asistencia confirmada. ¡Te esperamos!</p>`
: `<p class="en-ojo">📲 Una semana antes te escribimos por WhatsApp para la confirmación final. Si no confirmas en 24 horas, la reserva se cancela.</p>`}
<p style="font-size:12.5px">Si cambias de planes, cancela para que otra persona pueda ir.</p>
<button class="en-link" data-en-cancel="${esc(r.codigo)}">Cancelar mi reserva</button>
<button class="close" data-en-x>Listo</button>`);
    qrLib().then(() => { const q = qrcode(0, "M"); q.addData(url); q.make(); const el = root.querySelector("#enQr"); if (el) el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }).catch(() => {});
    const rc = root.querySelector("[data-en-reconf]"); if (rc) rc.onclick = async () => {
      rc.disabled = true; const m = root.querySelector("#enRcMsg");
      const fd = new FormData(); fd.set("accion", "reconfirmar"); fd.set("codigo", r.codigo); fd.set("disp", disp);
      try {
        const x = await fetch(B + "reservas.php", { method: "POST", body: fd }).then(y => y.json());
        if (!x.ok) throw new Error(x.error || "No se pudo confirmar. Prueba otra vez.");
        mias = mias.filter(y => y.codigo !== x.reserva.codigo).concat(x.reserva); ls.set("mbm_mias", JSON.stringify(mias));
        await cargar(true); pintar(); entrada(g);
      } catch (err) { m.textContent = err.message || "Sin conexión. Prueba otra vez."; rc.disabled = false; }
    };
    const pb = root.querySelector("[data-en-push]"); if (pb) pb.onclick = () => { document.getElementById("pushBtn").click(); pb.outerHTML = `<p class="en-pushok">🔔 Avisos: acepta el permiso que te pide el teléfono.</p>`; };
    // Confirmación dentro de la app (sin el cuadro del navegador «marrerobernalmedia.com dice»; Eliam, 11-nov-2026)
    root.querySelector("[data-en-cancel]").onclick = e => {
      const btn = e.currentTarget, cod = btn.dataset.enCancel, caja = document.createElement("div");
      caja.className = "en-conf";
      caja.innerHTML = `<p>¿Seguro que quieres cancelar tu reserva?</p><div><button type="button" class="si">Sí, cancelar</button><button type="button" class="no">No, la conservo</button></div>`;
      btn.hidden = true; btn.after(caja); caja.scrollIntoView({ block: "nearest" });
      caja.querySelector(".no").onclick = () => { caja.remove(); btn.hidden = false; };
      caja.querySelector(".si").onclick = async ev => {
        ev.currentTarget.disabled = true;
        const fd = new FormData(); fd.set("accion", "cancelar"); fd.set("codigo", cod); fd.set("disp", disp);
        try { await fetch(B + "reservas.php", { method: "POST", body: fd }); } catch (x) {}
        mias = mias.filter(x => x.codigo !== cod); ls.set("mbm_mias", JSON.stringify(mias)); etiqueta(g.id, "cancelada");
        cerrar(); await cargar(true); pintar();
      };
    };
  }

  document.addEventListener("click", e => {
    if (e.target.closest("[data-en-rec]")) return recuperar();
    const a = e.target.closest("[data-en-res],[data-en-ver]"); if (!a || !G) return;
    const g = F.find(x => x.id === (a.dataset.enRes || a.dataset.enVer)); if (!g) return;
    if (a.dataset.enVer) return entrada(g);
    if (!esApp()) return bajarApp(g);
    formulario(g);
  });
  // Enlace directo (avisos, WhatsApp): ...?entradas=1 abre la pestaña Entradas (lo hace index.html)
  // Al abrir la app: si los avisos no están activados, se ofrece activarlos (Eliam, 11-nov-2026). Si lo cierra, vuelve a ofrecerse a los 3 días.
  setTimeout(() => {
    const btn = document.getElementById("pushBtn"), lbl = document.getElementById("pushLbl");
    if (!btn || btn.hidden || !lbl || /✓/.test(lbl.textContent) || !esApp()) return;
    if (Date.now() - (+ls.get("mbm_aviso_no") || 0) < 3 * 864e5) return;
    const d = document.createElement("div"); d.className = "en-aviso";
    d.innerHTML = `<span>🔔 Activa los avisos: te recordamos tu grabación y cada estreno.</span><button type="button" class="ok">Activar</button><button type="button" class="x" aria-label="Cerrar">×</button>`;
    document.body.appendChild(d);
    d.querySelector(".ok").onclick = () => { btn.click(); d.remove(); };
    d.querySelector(".x").onclick = () => { ls.set("mbm_aviso_no", String(Date.now())); d.remove(); };
  }, 5000);
  window.ENTRADAS = { seccion, pintar, esApp };
})();
