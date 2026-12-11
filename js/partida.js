/* Partida en directo contra un amigo, como en el programa:
 * 10 rondas alternas (letras, cifras, letras…), 5 de cada. En las de letras elige las vocales
 * un jugador, por turnos. Los dos juegan a la vez la misma tirada.
 * Puntos: en letras, la palabra más larga se lleva tantos puntos como letras (si empatan, los dos);
 * en cifras, el exacto 10 y, si nadie lo es, el más cercano 7.
 * El servidor (supabase/quacksandmarks-2-partidas.sql) lleva el estado, los plazos y los puntos;
 * aquí se consulta cada segundo.
 * También vive aquí la lista de amigos (añadir, aceptar, quitar y retar).
 */
(function () {
  "use strict";
  const { t, idioma, irA, semilla } = window.QM;

  idioma.anadirTextos({
    es: {
      partidaTitulo: "Partida contra un amigo",
      partidaIntro: "10 rondas, como en el programa: 5 de letras y 5 de cifras, alternas. En las de letras elegís las vocales por turnos y jugáis los dos a la vez la misma tirada.",
      retar: "Retar",
      teReta: (n) => `${n} te reta a una partida`,
      enIdioma: (l) => `en ${l}`,
      verInvitacion: "Ver",
      esperandoAcepte: (n) => `Esperando a que ${n} acepte…`,
      invitacionCaduca: "La invitación caduca en 3 minutos.",
      ronda: (r) => `Ronda ${r} de 10`,
      teTocaElegir: "Te toca elegir: ¿cuántas vocales?",
      estaEligiendo: (n) => `${n} está eligiendo las vocales…`,
      siNoEliges: "Si no eliges a tiempo, salen 4 o 5 al azar.",
      jugandoRonda: "Estás jugando esta ronda.",
      irATirada: "Ir a la tirada",
      respuestaEnviada: (n) => `Respuesta enviada. Esperando a ${n}…`,
      seTePaso: "Se te ha pasado el tiempo de esta ronda.",
      siguiente: "Siguiente ronda",
      verFinal: "Ver el resultado",
      esperandoA: (n) => `Esperando a ${n}…`,
      sinRespuesta: "sin respuesta",
      noVale: "no vale",
      letrasN: (n) => `${n} letras`,
      aDistanciaDe: (v, d) => (d === 0 ? `${v}, exacto` : `${v}, a ${d}`),
      mejorPosible: "Lo mejor posible:",
      abandonar: "Abandonar",
      abandonarConfirm: "¿Abandonar la partida? La gana tu rival.",
      hasGanado: "¡Has ganado!",
      hasPerdido: "Has perdido",
      empate: "¡Empate!",
      rivalAbandono: (n) => `${n} ha abandonado: ganas tú.`,
      tuAbandonaste: "Has abandonado la partida.",
      partidaCancelada: "La partida se ha cancelado.",
      volverAmigos: "Volver",
      volverPartida: "Volver a la partida",
      otroIdioma: (l) => `Esta partida es ${l}. Cambia el idioma para jugarla.`,
      cambiarIdioma: "Cambiar idioma",
      tu: "Tú",
      puntosCorto: "pts",
      rondaCorta: "Ronda",
    },
    va: {
      partidaTitulo: "Partida contra un amic",
      partidaIntro: "10 rondes, com en el programa: 5 de lletres i 5 de xifres, alternes. En les de lletres trieu les vocals per torns i jugueu tots dos alhora la mateixa tirada.",
      retar: "Repta",
      teReta: (n) => `${n} et repta a una partida`,
      enIdioma: (l) => `en ${l}`,
      verInvitacion: "Mira",
      esperandoAcepte: (n) => `Esperant que ${n} accepte…`,
      invitacionCaduca: "La invitació caduca en 3 minuts.",
      ronda: (r) => `Ronda ${r} de 10`,
      teTocaElegir: "Et toca triar: quantes vocals?",
      estaEligiendo: (n) => `${n} està triant les vocals…`,
      siNoEliges: "Si no tries a temps, n'ixen 4 o 5 a l'atzar.",
      jugandoRonda: "Estàs jugant esta ronda.",
      irATirada: "Ves a la tirada",
      respuestaEnviada: (n) => `Resposta enviada. Esperant ${n}…`,
      seTePaso: "Se t'ha passat el temps d'esta ronda.",
      siguiente: "Ronda següent",
      verFinal: "Mira el resultat",
      esperandoA: (n) => `Esperant ${n}…`,
      sinRespuesta: "sense resposta",
      noVale: "no val",
      letrasN: (n) => `${n} lletres`,
      aDistanciaDe: (v, d) => (d === 0 ? `${v}, exacte` : `${v}, a ${d}`),
      mejorPosible: "El millor possible:",
      abandonar: "Abandona",
      abandonarConfirm: "Vols abandonar la partida? La guanya el teu rival.",
      hasGanado: "Has guanyat!",
      hasPerdido: "Has perdut",
      empate: "Empat!",
      rivalAbandono: (n) => `${n} ha abandonat: guanyes tu.`,
      tuAbandonaste: "Has abandonat la partida.",
      partidaCancelada: "La partida s'ha cancel·lat.",
      volverAmigos: "Torna",
      volverPartida: "Torna a la partida",
      otroIdioma: (l) => `Esta partida és ${l}. Canvia l'idioma per a jugar-la.`,
      cambiarIdioma: "Canvia l'idioma",
      tu: "Tu",
      puntosCorto: "pts",
      rondaCorta: "Ronda",
    },
    gl: {
      partidaTitulo: "Partida contra un amigo",
      partidaIntro: "10 roldas, como no programa: 5 de letras e 5 de cifras, alternas. Nas de letras escolledes as vogais por quendas e xogades os dous á vez a mesma tirada.",
      retar: "Retar",
      teReta: (n) => `${n} rétate a unha partida`,
      enIdioma: (l) => `en ${l}`,
      verInvitacion: "Ver",
      esperandoAcepte: (n) => `Agardando a que ${n} acepte…`,
      invitacionCaduca: "A invitación caduca en 3 minutos.",
      ronda: (r) => `Rolda ${r} de 10`,
      teTocaElegir: "Tócache escoller: cantas vogais?",
      estaEligiendo: (n) => `${n} está escollendo as vogais…`,
      siNoEliges: "Se non escolles a tempo, saen 4 ou 5 ao chou.",
      jugandoRonda: "Estás xogando esta rolda.",
      irATirada: "Ir á tirada",
      respuestaEnviada: (n) => `Resposta enviada. Agardando a ${n}…`,
      seTePaso: "Pasóuseche o tempo desta rolda.",
      siguiente: "Seguinte rolda",
      verFinal: "Ver o resultado",
      esperandoA: (n) => `Agardando a ${n}…`,
      sinRespuesta: "sen resposta",
      noVale: "non vale",
      letrasN: (n) => `${n} letras`,
      aDistanciaDe: (v, d) => (d === 0 ? `${v}, exacto` : `${v}, a ${d}`),
      mejorPosible: "O mellor posible:",
      abandonar: "Abandonar",
      abandonarConfirm: "Abandonar a partida? Gáñaa o teu rival.",
      hasGanado: "Gañaches!",
      hasPerdido: "Perdiches",
      empate: "Empate!",
      rivalAbandono: (n) => `${n} abandonou: gañas ti.`,
      tuAbandonaste: "Abandonaches a partida.",
      partidaCancelada: "A partida cancelouse.",
      volverAmigos: "Volver",
      volverPartida: "Volver á partida",
      otroIdioma: (l) => `Esta partida é ${l}. Cambia o idioma para xogala.`,
      cambiarIdioma: "Cambiar idioma",
      tu: "Ti",
      puntosCorto: "ptos",
      rondaCorta: "Rolda",
    },
  });

  const NOMBRE_IDIOMA = { es: "Castellano", va: "Valencià", gl: "Galego" };
  const caja = document.getElementById("partida-contenido");
  const banner = document.createElement("div");
  banner.className = "aviso-partida oculto";
  document.querySelector(".cabecera").after(banner);

  const C = () => window.QM.cuenta;
  const esc = (s) => C().esc(s);
  let dentro = false;
  let vistaActual = "acceso";
  let lobby = null;
  let partidaId = null; // partida que se está mostrando (en curso o recién terminada)
  let p = null; // último estado de qm_match_poll
  let desfase = 0; // reloj del servidor - reloj local (ms)
  let rondaLocal = -1; // ronda que ya se ha empezado a jugar en este navegador
  let claveRender = "";
  let mensaje = { ok: "", error: "" };
  const mejores = {}; // "partida|ronda" -> html de la mejor solución
  let tLobby = null, tPartida = null;

  const ahora = () => Date.now() + desfase;
  const segundosHasta = (iso) => Math.max(0, Math.ceil((Date.parse(iso) - ahora()) / 1000));
  const avisar = (ok, error = "") => { mensaje = { ok, error }; claveRender = ""; };
  const mensajes = () => {
    const h = `<p class="reto-ok" role="status">${esc(mensaje.ok)}</p><p class="reto-error" role="alert">${esc(mensaje.error)}</p>`;
    mensaje = { ok: "", error: "" };
    return h;
  };
  const rpc = (n, a) => C().rpc(n, a);
  const errorTexto = (e) => C().textoError(e);

  // ---------- Bucle ----------
  document.addEventListener("qm-cuenta", (e) => {
    dentro = !!e.detail;
    clearInterval(tLobby); clearInterval(tPartida);
    if (!dentro) { lobby = null; partidaId = null; p = null; banner.classList.add("oculto"); return; }
    consultarLobby();
    tLobby = setInterval(consultarLobby, 4000);
  });
  document.addEventListener("qm-vista", (e) => {
    vistaActual = e.detail;
    if (vistaActual === "partida") {
      banner.classList.add("oculto");
      claveRender = "";
      if (dentro) C().recargarEstado().then(pintar).catch(pintar);
    } else pintarBanner();
  });

  async function consultarLobby() {
    if (!dentro) return;
    try { lobby = await rpc("qm_lobby"); } catch (e) { return; }
    if (lobby.active && !partidaId) {
      abrirPartida(lobby.active);
      if (vistaActual !== "letras" && vistaActual !== "cifras") irA("partida");
    }
    pintarBanner();
    if (vistaActual === "partida" && !partidaId) pintar();
  }

  function abrirPartida(id) {
    partidaId = id;
    p = null;
    rondaLocal = -1;
    claveRender = "";
    clearInterval(tPartida);
    consultarPartida();
    tPartida = setInterval(consultarPartida, 1000);
  }

  async function consultarPartida() {
    if (!partidaId) return;
    let nuevo;
    try { nuevo = await rpc("qm_match_poll", { p_match: partidaId }); } catch (e) { return; }
    p = nuevo;
    desfase = Date.parse(p.now) - Date.now();
    if (p.status !== "playing" && p.status !== "invited") clearInterval(tPartida);
    if (p.status === "playing" && p.phase === "play" && p.lang === idioma.lang) empezarRondaSiToca();
    // Al resolverse la ronda (o al empezar otra en la que hay que elegir), se vuelve sola a la partida.
    if ((vistaActual === "letras" || vistaActual === "cifras") && (p.phase !== "play" || p.status !== "playing")) irA("partida");
    if (vistaActual === "partida") pintar();
  }

  function pintarBanner() {
    const inv = lobby && lobby.incoming && lobby.incoming[0];
    if (!dentro || !inv || vistaActual === "partida") { banner.classList.add("oculto"); return; }
    banner.innerHTML = `<span>🦆 ${esc(t("teReta", inv.from.name))}</span><button id="banner-ver">${t("verInvitacion")}</button>`;
    banner.classList.remove("oculto");
    banner.querySelector("#banner-ver").onclick = () => irA("partida");
  }

  // ---------- Tiradas (iguales para los dos: salen de la semilla del servidor) ----------
  const rnd = (q) => semilla(`duelo|${q.id}|${q.round}|${q.seed}`);
  const tiradaLetras = (q) => window.QM.letras.tirada(q.vowels, rnd(q));
  const tiradaCifras = (q) => window.QM.cifras.tirada(rnd(q));
  const esLetras = (ronda) => ronda % 2 === 0;
  const respuesta = (q, ronda, user) => q.answers.find((a) => a.round === ronda && a.user_id === user);
  const yo = (q) => (q.me === 1 ? q.player1 : q.player2);
  const rival = (q) => (q.me === 1 ? q.player2 : q.player1);

  function empezarRondaSiToca() {
    const mia = respuesta(p, p.round, yo(p).id);
    if ((mia && mia.answered) || rondaLocal === p.round) return;
    const restante = (Date.parse(p.deadline) - ahora()) / 1000;
    if (restante < 5) return;
    rondaLocal = p.round;
    const q = p;
    const opciones = {
      textoVolver: t("volverPartida"),
      volver: () => irA("partida"),
    };
    if (esLetras(q.round)) {
      irA("letras");
      window.QM.letras.empezar(q.vowels, Object.assign(opciones, {
        letras: tiradaLetras(q),
        segundos: Math.max(3, Math.floor(restante - 2.3)), // descontando lo que tardan en destaparse las fichas
        alTerminar: (r) => enviar(q.round, r.detalle.largo, r.detalle),
      }));
    } else {
      irA("cifras");
      window.QM.cifras.empezar(Object.assign(opciones, {
        tirada: tiradaCifras(q),
        segundos: Math.max(3, Math.floor(restante)),
        alTerminar: (r) => enviar(q.round, r.detalle.distancia, r.detalle),
      }));
    }
  }

  async function enviar(ronda, valor, detalle) {
    try { await rpc("qm_match_submit", { p_match: partidaId, p_round: ronda, p_value: valor, p_detail: detalle }); }
    catch (e) { avisar("", errorTexto(e)); }
    consultarPartida();
  }

  function mejorDeLaRonda(q, ronda) {
    const k = q.id + "|" + ronda;
    if (mejores[k] !== undefined) return mejores[k];
    let html = "";
    try {
      if (esLetras(ronda)) {
        const L = window.QM.letras;
        const sol = L.soluciones(tiradaLetras(q));
        if (sol.length) {
          const forma = L.diccionario.get(sol[0])[0];
          html = `<a href="${idioma.config.diccionario(forma)}" target="_blank" rel="noopener">${esc(forma.toUpperCase())}</a> (${t("letrasN", sol[0].length)})`;
        }
      } else {
        const tir = tiradaCifras(q);
        const s = window.QM.cifras.resolver(tir.numeros, tir.objetivo);
        const SIM = { "+": "+", "-": "−", "*": "×", "/": "÷" };
        html = `${tir.objetivo}: ` + (s.pasos.length ? s.pasos.map((x) => `${x.a} ${SIM[x.op]} ${x.b} = ${x.r}`).join(" · ") : String(s.valor));
      }
    } catch (e) { html = ""; }
    mejores[k] = html;
    return html;
  }

  // ---------- Pintar ----------
  function pintar() {
    if (!dentro || vistaActual !== "partida") return;
    if (partidaId && p) return pintarPartida();
    pintarLobby();
  }

  function pintarLobby() {
    const est = C().estado;
    if (!est || !est.profile) return;
    const clave = "lobby|" + JSON.stringify([lobby, est.friends, est.incoming, est.outgoing]);
    if (clave === claveRender && !mensaje.ok && !mensaje.error) return;
    if (document.activeElement && document.activeElement.id === "p-amigo-usuario") return; // no borrar lo que se escribe
    claveRender = clave;
    const fila = (a, botones) =>
      `<li><span>${esc(a.name)} <small>@${esc(a.username)}</small></span><span class="acciones-amigo">${botones}</span></li>`;
    const invRecibidas = (lobby && lobby.incoming) || [];
    const invEnviada = lobby && lobby.outgoing;
    caja.innerHTML = `
      <h2>${t("partidaTitulo")}</h2>
      <p class="pista">${t("partidaIntro")}</p>
      ${mensajes()}
      ${invRecibidas.map((i) => `<div class="invitacion"><span>🦆 <b>${esc(t("teReta", i.from.name))}</b> <small>${esc(t("enIdioma", NOMBRE_IDIOMA[i.lang]))}</small></span>
        <span class="acciones-amigo"><button data-acepta-partida="${i.id}" data-lang="${i.lang}">${t("aceptar")}</button>
        <button class="secundario" data-rechaza-partida="${i.id}">${t("rechazar")}</button></span></div>`).join("")}
      ${invEnviada ? `<div class="invitacion"><span>${esc(t("esperandoAcepte", invEnviada.to.name))} <small>${t("invitacionCaduca")}</small></span>
        <span class="acciones-amigo"><button class="secundario" data-cancela-partida="${invEnviada.id}">${t("cancelar")}</button></span></div>` : ""}

      <div class="reto-bloque">
        <h3>${t("amigos")}</h3>
        <form id="p-amigo" class="entrada" autocomplete="off">
          <div class="caja-input"><input id="p-amigo-usuario" placeholder="${t("usuarioAmigo")}" autocapitalize="off" spellcheck="false"></div>
          <button type="submit">${t("anadirAmigo")}</button>
        </form>
        ${est.incoming.length ? `<h4>${t("solicitudesRecibidas")}</h4><ul class="lista-amigos">${est.incoming.map((a) => fila(a,
          `<button data-aceptar="${a.id}">${t("aceptar")}</button><button class="secundario" data-rechazar="${a.id}">${t("rechazar")}</button>`)).join("")}</ul>` : ""}
        ${est.friends.length ? `<ul class="lista-amigos">${est.friends.map((a) => fila(a,
          `<button data-retar="${a.id}" ${invEnviada ? "disabled" : ""}>${t("retar")}</button><button class="secundario" data-quitar="${a.id}" data-nombre="${esc(a.name)}">${t("quitar")}</button>`)).join("")}</ul>`
          : `<p class="pista">${t("sinAmigos")} <b>@${esc(est.profile.username)}</b></p>`}
        ${est.outgoing.length ? `<h4>${t("solicitudesEnviadas")}</h4><ul class="lista-amigos">${est.outgoing.map((a) => fila(a,
          `<button class="secundario" data-cancelar="${a.id}">${t("cancelar")}</button>`)).join("")}</ul>` : ""}
      </div>`;

    const accion = (sel, fn) => caja.querySelectorAll(sel).forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try { await fn(b); } catch (e) { avisar("", errorTexto(e)); }
      try { await C().recargarEstado(); } catch (e) { /* sin conexión */ }
      claveRender = "";
      await consultarLobby();
      pintar();
    }));
    accion("[data-aceptar]", (b) => rpc("qm_respond", { p_from: b.dataset.aceptar, p_accept: true }));
    accion("[data-rechazar]", (b) => rpc("qm_respond", { p_from: b.dataset.rechazar, p_accept: false }));
    accion("[data-cancelar]", (b) => rpc("qm_remove_friend", { p_other: b.dataset.cancelar }));
    accion("[data-retar]", (b) => rpc("qm_match_invite", { p_friend: b.dataset.retar, p_lang: idioma.lang }));
    accion("[data-rechaza-partida]", (b) => rpc("qm_match_respond", { p_match: b.dataset.rechazaPartida, p_accept: false }));
    accion("[data-cancela-partida]", (b) => rpc("qm_match_cancel", { p_match: b.dataset.cancelaPartida }));
    accion("[data-acepta-partida]", async (b) => {
      await rpc("qm_match_respond", { p_match: b.dataset.aceptaPartida, p_accept: true });
      if (b.dataset.lang !== idioma.lang) cambiarIdioma(b.dataset.lang);
    });
    caja.querySelectorAll("[data-quitar]").forEach((b) => (b.onclick = async () => {
      if (!confirm(t("quitarConfirm", b.dataset.nombre))) return;
      try { await rpc("qm_remove_friend", { p_other: b.dataset.quitar }); } catch (e) { avisar("", errorTexto(e)); }
      try { await C().recargarEstado(); } catch (e) { /* sin conexión */ }
      claveRender = "";
      pintar();
    }));
    document.getElementById("p-amigo").onsubmit = async (e) => {
      e.preventDefault();
      const input = document.getElementById("p-amigo-usuario");
      const u = input.value.trim().replace(/^@/, "").toLowerCase();
      if (!u) return;
      input.blur();
      try { avisar(t(await rpc("qm_send_request", { p_username: u }), u)); } catch (err) { avisar("", errorTexto(err)); }
      try { await C().recargarEstado(); } catch (e2) { /* sin conexión */ }
      pintar();
    };
  }

  function cambiarIdioma(l) {
    try { localStorage.setItem("qm-idioma", l); } catch (e) { /* sin almacenamiento */ }
    const url = new URL(location.href);
    url.searchParams.set("lang", l);
    location.href = url.toString();
  }

  function textoRespuesta(a, ronda) {
    if (!a || !a.answered) return `<span class="pista">${t("sinRespuesta")}</span>`;
    const d = a.detail || {};
    if (esLetras(ronda)) {
      if (!d.palabra) return `<span class="pista">${t("sinRespuesta")}</span>`;
      return `<b>${esc(d.palabra.toUpperCase())}</b> <small>${a.value > 0 ? t("letrasN", a.value) : t("noVale")}</small>`;
    }
    return `<b>${esc(t("aDistanciaDe", d.valor, a.value))}</b>`;
  }

  function pintarPartida() {
    const q = p;
    const nYo = yo(q), nRival = rival(q);
    const misPuntos = q.me === 1 ? q.score1 : q.score2, susPuntos = q.me === 1 ? q.score2 : q.score1;
    const terminada = q.status !== "playing";
    const cuenta = q.deadline && !terminada ? segundosHasta(q.deadline) : null;

    // Si solo cambia la cuenta atrás, no se repinta todo.
    const clave = [q.status, q.round, q.phase, q.ready, q.score1, q.score2, q.answers.map((a) => a.round + ":" + a.answered).join(","), rondaLocal, vistaActual].join("|");
    if (clave === claveRender && !mensaje.ok && !mensaje.error) {
      const c = document.getElementById("p-cuenta");
      if (c) c.textContent = cuenta != null ? t("seg", cuenta) : "";
      return;
    }
    claveRender = clave;

    const marcador = `
      <div class="marcador-partida">
        <div class="jugador yo"><span>${esc(nYo.name)} <small>(${t("tu")})</small></span><b>${misPuntos}</b></div>
        <div class="centro">${terminada ? "" : `<span>${t("ronda", q.round + 1)}</span><small>${esLetras(q.round) ? t("pestanaLetras") : t("pestanaCifras")}</small><b id="p-cuenta">${cuenta != null ? t("seg", cuenta) : ""}</b>`}</div>
        <div class="jugador"><span>${esc(nRival.name)}</span><b>${susPuntos}</b></div>
      </div>`;

    let cuerpo = "";
    if (q.lang !== idioma.lang && !terminada) {
      cuerpo = `<p>${t("otroIdioma", NOMBRE_IDIOMA[q.lang])}</p><button id="p-idioma">${t("cambiarIdioma")}</button>`;
    } else if (terminada) {
      let titulo;
      if (q.status === "abandoned") titulo = q.abandoned_by === nYo.id ? t("tuAbandonaste") : t("rivalAbandono", nRival.name);
      else if (q.status === "cancelled") titulo = t("partidaCancelada");
      else titulo = misPuntos > susPuntos ? t("hasGanado") : misPuntos < susPuntos ? t("hasPerdido") : t("empate");
      const filas = [];
      for (let r = 0; r < 10; r++) {
        const a = respuesta(q, r, nYo.id), b = respuesta(q, r, nRival.id);
        if (!a && !b) continue;
        filas.push(`<tr><td>${r + 1}</td><td>${esLetras(r) ? "🔤" : "🔢"}</td><td>${textoRespuesta(a, r)}</td><td><b>${a ? a.points : 0}</b></td>
          <td>${textoRespuesta(b, r)}</td><td><b>${b ? b.points : 0}</b></td></tr>`);
      }
      cuerpo = `<h2 class="res-titulo ${misPuntos >= susPuntos && q.abandoned_by !== nYo.id ? "ok" : "mal"}">${esc(titulo)}</h2>
        ${filas.length ? `<table class="ranking resumen"><tr><th>${t("rondaCorta")}</th><th></th><th>${esc(nYo.name)}</th><th>${t("puntosCorto")}</th><th>${esc(nRival.name)}</th><th>${t("puntosCorto")}</th></tr>${filas.join("")}</table>` : ""}
        <div class="fila-botones"><button id="p-volver">${t("volverAmigos")}</button></div>`;
    } else if (q.phase === "choose") {
      if (q.chooser === nYo.id) {
        cuerpo = `<p class="pregunta">${t("teTocaElegir")}</p>
          <div class="botones-vocales">${[3, 4, 5, 6].map((n) => `<button data-vocales="${n}"><b>${n}</b><small>${t("vocales")}</small></button>`).join("")}</div>
          <p class="pista centrada">${t("siNoEliges")}</p>`;
      } else {
        cuerpo = `<p class="pregunta">${esc(t("estaEligiendo", nRival.name))}</p>`;
      }
    } else if (q.phase === "play") {
      const mia = respuesta(q, q.round, nYo.id);
      if (mia && mia.answered) cuerpo = `<p class="pregunta">${esc(t("respuestaEnviada", nRival.name))}</p>`;
      else if (rondaLocal === q.round) cuerpo = `<p class="pregunta">${t("jugandoRonda")}</p><div class="fila-botones"><button id="p-ir">${t("irATirada")}</button></div>`;
      else cuerpo = `<p class="pregunta">${t("seTePaso")}</p>`;
    } else if (q.phase === "reveal") {
      const a = respuesta(q, q.round, nYo.id), b = respuesta(q, q.round, nRival.id);
      const mejor = mejorDeLaRonda(q, q.round);
      cuerpo = `<div class="revelar">
          <div class="${a && a.points ? "gana" : ""}"><small>${esc(nYo.name)}</small><div>${textoRespuesta(a, q.round)}</div><b>+${a ? a.points : 0}</b></div>
          <div class="${b && b.points ? "gana" : ""}"><small>${esc(nRival.name)}</small><div>${textoRespuesta(b, q.round)}</div><b>+${b ? b.points : 0}</b></div>
        </div>
        ${mejor ? `<p class="pista centrada">${t("mejorPosible")} ${mejor}</p>` : ""}
        <div class="fila-botones">${q.ready ? `<span class="pista">${esc(t("esperandoA", nRival.name))}</span>`
          : `<button id="p-listo">${q.round >= 9 ? t("verFinal") : t("siguiente")}</button>`}</div>`;
    }

    caja.innerHTML = `${mensajes()}${marcador}<div class="partida-cuerpo">${cuerpo}</div>
      ${terminada ? "" : `<div class="partida-pie"><button class="secundario" id="p-abandonar">${t("abandonar")}</button></div>`}`;

    caja.querySelectorAll("[data-vocales]").forEach((b) => (b.onclick = async () => {
      caja.querySelectorAll("[data-vocales]").forEach((x) => (x.disabled = true));
      try { await rpc("qm_match_choose", { p_match: partidaId, p_vowels: Number(b.dataset.vocales) }); } catch (e) { avisar("", errorTexto(e)); }
      consultarPartida();
    }));
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on("p-ir", () => irA(esLetras(q.round) ? "letras" : "cifras"));
    on("p-idioma", () => cambiarIdioma(q.lang));
    on("p-listo", async () => { try { await rpc("qm_match_ready", { p_match: partidaId }); } catch (e) { /* reintenta solo */ } consultarPartida(); });
    on("p-abandonar", async () => {
      if (!confirm(t("abandonarConfirm"))) return;
      try { await rpc("qm_match_cancel", { p_match: partidaId }); } catch (e) { avisar("", errorTexto(e)); }
      consultarPartida();
    });
    on("p-volver", () => { partidaId = null; p = null; claveRender = ""; consultarLobby(); pintar(); });
  }

  window.QM.partida = { get estado() { return p; }, abrirPartida };
})();
