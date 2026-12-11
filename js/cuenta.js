/* Cuentas, amigos y reto diario (Supabase).
 * - Entrar con Google o con correo y contraseña.
 * - Cada usuario elige un nombre de usuario; los amigos se añaden por ese nombre.
 * - Reto diario: cada día todo el mundo juega la misma tirada de letras (según el idioma) y la misma
 *   de cifras, una sola vez. Clasificación del día y de la semana entre amigos.
 * La base de datos y sus permisos están en supabase/quacksandmarks.sql.
 */
(function () {
  "use strict";
  const { t, idioma, irA, semilla } = window.QM;

  // Proyecto de Supabase (el mismo que Patagenda). La clave publicable es pública por diseño:
  // la seguridad la ponen las funciones de supabase/quacksandmarks.sql.
  const SUPABASE_URL = "https://zhycdwcmvgfgxpyctlxj.supabase.co";
  const SUPABASE_KEY = "sb_publishable_Zd4Qx42fflvZ2_vF8QcXow_P96r3JcQ";
  const SEGUNDOS = { letras: 30, cifras: 40 }; // tiempos de la tele

  idioma.anadirTextos({
    es: {
      entrarTitulo: "Entra para jugar",
      entrarIntro: "Con tu cuenta se guardan todas tus jugadas para ver tus estadísticas, juegas el reto diario y puedes echar partidas contra tus amigos.",
      err_no_es_amigo: "Solo puedes retar a tus amigos.",
      err_ya_en_partida: "Ya estás en una partida. Termínala o abandónala primero.",
      err_invitacion_caducada: "Esa invitación ya no está disponible.",
      err_partida_no_existe: "Esa partida no existe.",
      retoTitulo: "Reto diario",
      retoIntro: "Cada día, las mismas letras y los mismos números para todo el mundo. Juega una vez y compárate con tus amigos.",
      entrarGoogle: "Entrar con Google",
      oCorreo: "o con tu correo",
      correo: "Correo",
      contrasena: "Contraseña",
      entrar: "Entrar",
      crearCuenta: "Crear cuenta",
      olvide: "He olvidado la contraseña",
      revisaCorreo: "Te hemos enviado un correo. Abre el enlace para confirmar la cuenta y después entra.",
      correoRecuperar: "Te hemos enviado un correo con un enlace para cambiar la contraseña.",
      escribeCorreo: "Escribe tu correo.",
      claveCorta: "La contraseña tiene que tener al menos 6 caracteres.",
      credenciales: "El correo o la contraseña no son correctos.",
      sinConfirmar: "Todavía no has confirmado el correo. Busca el enlace en tu bandeja de entrada.",
      yaExiste: "Ya hay una cuenta con ese correo. Entra o recupera la contraseña.",
      demasiados: "Demasiados intentos seguidos. Espera un poco y vuelve a probar.",
      nuevaClave: "Nueva contraseña",
      repiteClave: "Repite la contraseña",
      guardarClave: "Guardar contraseña",
      clavesDistintas: "Las dos contraseñas no coinciden.",
      claveCambiada: "Contraseña cambiada.",
      eligeUsuario: "Elige tu nombre de usuario",
      eligeUsuarioIntro: "Es el nombre con el que te encuentran tus amigos: de 3 a 20 letras minúsculas, números o _.",
      usuario: "Nombre de usuario",
      nombreVisible: "Nombre que se ve",
      guardar: "Guardar",
      hola: (n) => `Hola, ${n}`,
      salir: "Salir",
      retoDe: (f) => `Reto del ${f}`,
      unaVez: "Solo se juega una vez: el tiempo empieza en cuanto pulsas.",
      jugar: (s) => `Jugar (${s} s)`,
      pts: (n) => `${n} ${n === 1 ? "punto" : "puntos"}`,
      empezadaSinTerminar: "Empezada y sin terminar: 0 puntos",
      sinPalabraReto: "sin palabra",
      llegasteA: (v, o) => `llegaste a ${v} (objetivo ${o})`,
      clasificacion: "Clasificación",
      hoy: "Hoy",
      semana: "Esta semana",
      total: "Total",
      sinJugar: "—",
      soloTu: "Añade amigos para competir con ellos.",
      ocultoHastaJugar: "se ve cuando juegues",
      amigos: "Amigos",
      anadirAmigo: "Añadir",
      usuarioAmigo: "@usuario",
      solicitudesRecibidas: "Te quieren añadir",
      solicitudesEnviadas: "Pendientes de aceptar",
      aceptar: "Aceptar",
      rechazar: "Rechazar",
      cancelar: "Cancelar",
      quitar: "Quitar",
      quitarConfirm: (n) => `¿Quitar a ${n} de tus amigos?`,
      sinAmigos: "Aún no tienes amigos aquí. Pásales tu nombre de usuario:",
      enviada: (u) => `Solicitud enviada a @${u}.`,
      aceptada: (u) => `Ahora @${u} y tú sois amigos.`,
      ya_enviada: (u) => `Ya le habías enviado una solicitud a @${u}.`,
      err_usuario_ocupado: "Ese nombre de usuario ya lo tiene otra persona.",
      err_usuario_invalido: "El nombre de usuario tiene que tener de 3 a 20 letras minúsculas, números o _.",
      err_usuario_no_existe: "No hay nadie con ese nombre de usuario.",
      err_eres_tu: "Ese eres tú.",
      err_generico: "Algo ha fallado. Vuelve a intentarlo.",
      sinConexion: "No se ha podido conectar con el servidor. Revisa la conexión y recarga la página.",
      yaJugado: "Ya habías empezado esta prueba hoy.",
      noGuardado: "No se ha podido guardar el resultado.",
      cargando: "Cargando…",
    },
    va: {
      entrarTitulo: "Entra per a jugar",
      entrarIntro: "Amb el teu compte es guarden totes les teues jugades per a veure les teues estadístiques, jugues el repte diari i pots fer partides contra els teus amics.",
      err_no_es_amigo: "Només pots reptar els teus amics.",
      err_ya_en_partida: "Ja estàs en una partida. Acaba-la o abandona-la primer.",
      err_invitacion_caducada: "Eixa invitació ja no està disponible.",
      err_partida_no_existe: "Eixa partida no existix.",
      retoTitulo: "Repte diari",
      retoIntro: "Cada dia, les mateixes lletres i els mateixos números per a tothom. Juga una vegada i compara't amb els teus amics.",
      entrarGoogle: "Entra amb Google",
      oCorreo: "o amb el teu correu",
      correo: "Correu",
      contrasena: "Contrasenya",
      entrar: "Entra",
      crearCuenta: "Crea un compte",
      olvide: "He oblidat la contrasenya",
      revisaCorreo: "T'hem enviat un correu. Obri l'enllaç per a confirmar el compte i després entra.",
      correoRecuperar: "T'hem enviat un correu amb un enllaç per a canviar la contrasenya.",
      escribeCorreo: "Escriu el teu correu.",
      claveCorta: "La contrasenya ha de tindre almenys 6 caràcters.",
      credenciales: "El correu o la contrasenya no són correctes.",
      sinConfirmar: "Encara no has confirmat el correu. Busca l'enllaç en la safata d'entrada.",
      yaExiste: "Ja hi ha un compte amb eixe correu. Entra o recupera la contrasenya.",
      demasiados: "Massa intents seguits. Espera un poc i torna a provar.",
      nuevaClave: "Contrasenya nova",
      repiteClave: "Repetix la contrasenya",
      guardarClave: "Guarda la contrasenya",
      clavesDistintas: "Les dues contrasenyes no coincidixen.",
      claveCambiada: "Contrasenya canviada.",
      eligeUsuario: "Tria el teu nom d'usuari",
      eligeUsuarioIntro: "És el nom amb què et troben els teus amics: de 3 a 20 lletres minúscules, números o _.",
      usuario: "Nom d'usuari",
      nombreVisible: "Nom que es veu",
      guardar: "Guarda",
      hola: (n) => `Hola, ${n}`,
      salir: "Ix",
      retoDe: (f) => `Repte del ${f}`,
      unaVez: "Només es juga una vegada: el temps comença tan prompte com prems.",
      jugar: (s) => `Juga (${s} s)`,
      pts: (n) => `${n} ${n === 1 ? "punt" : "punts"}`,
      empezadaSinTerminar: "Començada i sense acabar: 0 punts",
      sinPalabraReto: "sense paraula",
      llegasteA: (v, o) => `vas arribar a ${v} (objectiu ${o})`,
      clasificacion: "Classificació",
      hoy: "Hui",
      semana: "Esta setmana",
      total: "Total",
      sinJugar: "—",
      soloTu: "Afig amics per a competir amb ells.",
      ocultoHastaJugar: "es veu quan jugues",
      amigos: "Amics",
      anadirAmigo: "Afig",
      usuarioAmigo: "@usuari",
      solicitudesRecibidas: "Et volen afegir",
      solicitudesEnviadas: "Pendents d'acceptar",
      aceptar: "Accepta",
      rechazar: "Rebutja",
      cancelar: "Cancel·la",
      quitar: "Lleva",
      quitarConfirm: (n) => `Vols llevar ${n} dels teus amics?`,
      sinAmigos: "Encara no tens amics ací. Passa'ls el teu nom d'usuari:",
      enviada: (u) => `Sol·licitud enviada a @${u}.`,
      aceptada: (u) => `Ara @${u} i tu sou amics.`,
      ya_enviada: (u) => `Ja li havies enviat una sol·licitud a @${u}.`,
      err_usuario_ocupado: "Eixe nom d'usuari ja el té una altra persona.",
      err_usuario_invalido: "El nom d'usuari ha de tindre de 3 a 20 lletres minúscules, números o _.",
      err_usuario_no_existe: "No hi ha ningú amb eixe nom d'usuari.",
      err_eres_tu: "Eixe eres tu.",
      err_generico: "Alguna cosa ha fallat. Torna-ho a provar.",
      sinConexion: "No s'ha pogut connectar amb el servidor. Revisa la connexió i recarrega la pàgina.",
      yaJugado: "Ja havies començat esta prova hui.",
      noGuardado: "No s'ha pogut guardar el resultat.",
      cargando: "Carregant…",
    },
    gl: {
      entrarTitulo: "Entra para xogar",
      entrarIntro: "Coa túa conta gárdanse todas as túas xogadas para ver as túas estatísticas, xogas o reto diario e podes botar partidas contra os teus amigos.",
      err_no_es_amigo: "Só podes retar aos teus amigos.",
      err_ya_en_partida: "Xa estás nunha partida. Remátaa ou abandónaa primeiro.",
      err_invitacion_caducada: "Esa invitación xa non está dispoñible.",
      err_partida_no_existe: "Esa partida non existe.",
      retoTitulo: "Reto diario",
      retoIntro: "Cada día, as mesmas letras e os mesmos números para todo o mundo. Xoga unha vez e compárate cos teus amigos.",
      entrarGoogle: "Entrar con Google",
      oCorreo: "ou co teu correo",
      correo: "Correo",
      contrasena: "Contrasinal",
      entrar: "Entrar",
      crearCuenta: "Crear conta",
      olvide: "Esquecín o contrasinal",
      revisaCorreo: "Enviámosche un correo. Abre a ligazón para confirmar a conta e despois entra.",
      correoRecuperar: "Enviámosche un correo cunha ligazón para cambiar o contrasinal.",
      escribeCorreo: "Escribe o teu correo.",
      claveCorta: "O contrasinal ten que ter polo menos 6 caracteres.",
      credenciales: "O correo ou o contrasinal non son correctos.",
      sinConfirmar: "Aínda non confirmaches o correo. Busca a ligazón na caixa de entrada.",
      yaExiste: "Xa hai unha conta con ese correo. Entra ou recupera o contrasinal.",
      demasiados: "Demasiados intentos seguidos. Agarda un pouco e volve probar.",
      nuevaClave: "Novo contrasinal",
      repiteClave: "Repite o contrasinal",
      guardarClave: "Gardar contrasinal",
      clavesDistintas: "Os dous contrasinais non coinciden.",
      claveCambiada: "Contrasinal cambiado.",
      eligeUsuario: "Escolle o teu nome de usuario",
      eligeUsuarioIntro: "É o nome co que te atopan os teus amigos: de 3 a 20 letras minúsculas, números ou _.",
      usuario: "Nome de usuario",
      nombreVisible: "Nome que se ve",
      guardar: "Gardar",
      hola: (n) => `Ola, ${n}`,
      salir: "Saír",
      retoDe: (f) => `Reto do ${f}`,
      unaVez: "Só se xoga unha vez: o tempo empeza en canto premes.",
      jugar: (s) => `Xogar (${s} s)`,
      pts: (n) => `${n} ${n === 1 ? "punto" : "puntos"}`,
      empezadaSinTerminar: "Empezada e sen rematar: 0 puntos",
      sinPalabraReto: "sen palabra",
      llegasteA: (v, o) => `chegaches a ${v} (obxectivo ${o})`,
      clasificacion: "Clasificación",
      hoy: "Hoxe",
      semana: "Esta semana",
      total: "Total",
      sinJugar: "—",
      soloTu: "Engade amigos para competir con eles.",
      ocultoHastaJugar: "vese cando xogues",
      amigos: "Amigos",
      anadirAmigo: "Engadir",
      usuarioAmigo: "@usuario",
      solicitudesRecibidas: "Queren engadirte",
      solicitudesEnviadas: "Pendentes de aceptar",
      aceptar: "Aceptar",
      rechazar: "Rexeitar",
      cancelar: "Cancelar",
      quitar: "Quitar",
      quitarConfirm: (n) => `Quitar a ${n} dos teus amigos?`,
      sinAmigos: "Aínda non tes amigos aquí. Pásalles o teu nome de usuario:",
      enviada: (u) => `Solicitude enviada a @${u}.`,
      aceptada: (u) => `Agora @${u} e ti sodes amigos.`,
      ya_enviada: (u) => `Xa lle enviaras unha solicitude a @${u}.`,
      err_usuario_ocupado: "Ese nome de usuario xa o ten outra persoa.",
      err_usuario_invalido: "O nome de usuario ten que ter de 3 a 20 letras minúsculas, números ou _.",
      err_usuario_no_existe: "Non hai ninguén con ese nome de usuario.",
      err_eres_tu: "Ese es ti.",
      err_generico: "Algo fallou. Volve intentalo.",
      sinConexion: "Non se puido conectar co servidor. Revisa a conexión e recarga a páxina.",
      yaJugado: "Xa empezaras esta proba hoxe.",
      noGuardado: "Non se puido gardar o resultado.",
      cargando: "Cargando…",
    },
  });

  const lang = idioma.lang;
  const JUEGO_LETRAS = "letras-" + lang;
  const acceso = document.getElementById("acceso-contenido");
  const caja = document.getElementById("reto-contenido");
  const cabecera = document.getElementById("usuario-cabecera");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const urlVuelta = () => location.origin + location.pathname;

  let sb = null;
  let sesion = null;
  let estado = null; // respuesta de qm_state(): perfil, amigos, solicitudes y reto de hoy
  let modo = null; // null | "nuevaClave"
  let vistaRanking = "hoy";
  let mensaje = { ok: "", error: "" };
  let googleActivo = null; // se consulta una vez
  let dentro = false; // sesión iniciada y con nombre de usuario

  const avisar = (ok, error = "") => { mensaje = { ok, error }; };
  function textoError(e) {
    const m = String((e && (e.message || e.msg)) || e || "");
    const codigo = (m.match(/(usuario_ocupado|usuario_invalido|usuario_no_existe|eres_tu|no_es_amigo|ya_en_partida|invitacion_caducada|partida_no_existe)/) || [])[1];
    if (codigo) return t("err_" + codigo);
    if (/Invalid login credentials/i.test(m)) return t("credenciales");
    if (/Email not confirmed/i.test(m)) return t("sinConfirmar");
    if (/already registered|already exists/i.test(m)) return t("yaExiste");
    if (/rate limit|too many/i.test(m)) return t("demasiados");
    if (/at least 6|Password should/i.test(m)) return t("claveCorta");
    if (/Failed to fetch|NetworkError/i.test(m)) return t("sinConexion");
    return t("err_generico");
  }
  async function rpc(nombre, args) {
    const { data, error } = await sb.rpc(nombre, args || {});
    if (error) throw error;
    return data;
  }
  const mensajes = () =>
    `<p class="reto-ok" role="status">${esc(mensaje.ok)}</p><p class="reto-error" role="alert">${esc(mensaje.error)}</p>`;
  function pintarEn(destino, html) {
    destino.innerHTML = html;
    mensaje = { ok: "", error: "" };
  }

  // ---------- Puerta de entrada: sin sesión solo se ve la pantalla de acceso ----------
  function bloquear() {
    dentro = false;
    document.body.classList.add("bloqueado");
    cabecera.innerHTML = "";
    irA("acceso");
    document.dispatchEvent(new CustomEvent("qm-cuenta", { detail: null }));
  }
  function desbloquear() {
    const primeraVez = !dentro;
    dentro = true;
    document.body.classList.remove("bloqueado");
    const p = estado.profile;
    cabecera.innerHTML = `<span>@${esc(p.username)}</span><button class="secundario" id="r-salir">${t("salir")}</button>`;
    document.getElementById("r-salir").onclick = () => sb.auth.signOut();
    if (primeraVez) {
      if (document.getElementById("vista-acceso").classList.contains("activa")) irA("letras");
      document.dispatchEvent(new CustomEvent("qm-cuenta", { detail: estado }));
    }
  }

  async function pintarEntrada() {
    bloquear();
    if (googleActivo === null) {
      try {
        const r = await fetch(SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: SUPABASE_KEY } });
        googleActivo = !!(r.ok && (await r.json()).external.google);
      } catch (e) { googleActivo = false; }
    }
    pintarEn(acceso, `
      <h2>${t("entrarTitulo")}</h2>
      <p class="pista">${t("entrarIntro")}</p>
      ${mensajes()}
      <div class="reto-entrada">
        ${googleActivo ? `<button type="button" class="boton-google" id="r-google">${LOGO_GOOGLE}${t("entrarGoogle")}</button>
        <p class="separador"><span>${t("oCorreo")}</span></p>` : ""}
        <form id="r-form" class="reto-form" autocomplete="on">
          <label>${t("correo")}<input id="r-correo" type="email" autocomplete="email" required></label>
          <label>${t("contrasena")}<input id="r-clave" type="password" autocomplete="current-password" minlength="6"></label>
          <div class="fila-botones">
            <button type="submit">${t("entrar")}</button>
            <button type="button" class="secundario" id="r-alta">${t("crearCuenta")}</button>
          </div>
          <button type="button" class="enlace" id="r-olvide">${t("olvide")}</button>
        </form>
      </div>`);
    const correo = () => document.getElementById("r-correo").value.trim();
    const clave = () => document.getElementById("r-clave").value;
    const g = document.getElementById("r-google");
    if (g) g.onclick = async () => {
      const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: urlVuelta() } });
      if (error) { avisar("", textoError(error)); pintarEntrada(); }
    };
    document.getElementById("r-form").onsubmit = async (e) => {
      e.preventDefault();
      if (!correo()) return;
      const { error } = await sb.auth.signInWithPassword({ email: correo(), password: clave() });
      if (error) { avisar("", textoError(error)); pintarEntrada(); }
    };
    document.getElementById("r-alta").onclick = async () => {
      if (!correo()) { avisar("", t("escribeCorreo")); return pintarEntrada(); }
      if (clave().length < 6) { avisar("", t("claveCorta")); return pintarEntrada(); }
      const { data, error } = await sb.auth.signUp({ email: correo(), password: clave(), options: { emailRedirectTo: urlVuelta() } });
      if (error) avisar("", textoError(error));
      else if (data.user && data.user.identities && data.user.identities.length === 0) avisar("", t("yaExiste"));
      else if (!data.session) avisar(t("revisaCorreo"));
      else return; // la cuenta ya está dentro: onAuthStateChange se encarga
      pintarEntrada();
    };
    document.getElementById("r-olvide").onclick = async () => {
      if (!correo()) { avisar("", t("escribeCorreo")); return pintarEntrada(); }
      const { error } = await sb.auth.resetPasswordForEmail(correo(), { redirectTo: urlVuelta() });
      avisar(error ? "" : t("correoRecuperar"), error ? textoError(error) : "");
      pintarEntrada();
    };
  }

  function pintarNuevaClave() {
    bloquear();
    pintarEn(acceso, `
      <h2>${t("nuevaClave")}</h2>
      ${mensajes()}
      <form id="r-nueva" class="reto-form">
        <label>${t("nuevaClave")}<input id="r-c1" type="password" autocomplete="new-password" minlength="6" required></label>
        <label>${t("repiteClave")}<input id="r-c2" type="password" autocomplete="new-password" minlength="6" required></label>
        <div class="fila-botones"><button type="submit">${t("guardarClave")}</button></div>
      </form>`);
    document.getElementById("r-nueva").onsubmit = async (e) => {
      e.preventDefault();
      const c1 = document.getElementById("r-c1").value, c2 = document.getElementById("r-c2").value;
      if (c1.length < 6) { avisar("", t("claveCorta")); return pintarNuevaClave(); }
      if (c1 !== c2) { avisar("", t("clavesDistintas")); return pintarNuevaClave(); }
      const { error } = await sb.auth.updateUser({ password: c1 });
      if (error) { avisar("", textoError(error)); return pintarNuevaClave(); }
      modo = null;
      avisar(t("claveCambiada"));
      cargar();
    };
  }

  function pintarPerfil() {
    bloquear();
    const sugerido = ((sesion.user.email || "").split("@")[0] || "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
    const nombre = (sesion.user.user_metadata && (sesion.user.user_metadata.full_name || sesion.user.user_metadata.name)) || "";
    pintarEn(acceso, `
      <h2>${t("eligeUsuario")}</h2>
      <p class="pista">${t("eligeUsuarioIntro")}</p>
      ${mensajes()}
      <form id="r-perfil" class="reto-form">
        <label>${t("usuario")}<input id="r-usuario" maxlength="20" autocapitalize="off" spellcheck="false" value="${esc(sugerido)}" required></label>
        <label>${t("nombreVisible")}<input id="r-nombre" maxlength="30" value="${esc(nombre)}"></label>
        <div class="fila-botones"><button type="submit">${t("guardar")}</button><button type="button" class="secundario" id="r-salir-perfil">${t("salir")}</button></div>
      </form>`);
    document.getElementById("r-usuario").addEventListener("input", (e) => {
      e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "");
    });
    document.getElementById("r-salir-perfil").onclick = () => sb.auth.signOut();
    document.getElementById("r-perfil").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await rpc("qm_set_profile", { p_username: document.getElementById("r-usuario").value, p_name: document.getElementById("r-nombre").value });
        cargar();
      } catch (err) { avisar("", textoError(err)); pintarPerfil(); }
    };
  }

  // ---------- Reto diario ----------
  function fechaLarga(dia) {
    return new Date(dia + "T12:00:00").toLocaleDateString(idioma.config.locale, { weekday: "long", day: "numeric", month: "long" });
  }
  function lunes(dia) {
    const d = new Date(dia + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  }

  function tarjetaPrueba(juego, titulo) {
    const r = estado.played[juego];
    const clave = juego === "cifras" ? "cifras" : "letras";
    let cuerpo;
    if (r && r.finished) {
      const d = r.detail || {};
      const extra = clave === "letras" ? (d.palabra ? esc(d.palabra.toUpperCase()) : t("sinPalabraReto"))
        : (d.valor != null ? t("llegasteA", d.valor, d.objetivo) : "");
      cuerpo = `<p class="reto-puntos"><b>${t("pts", r.points)}</b></p><p class="pista">${extra}</p>`;
    } else if (r) {
      cuerpo = `<p class="pista">${t("empezadaSinTerminar")}</p>`;
    } else {
      cuerpo = `<button data-jugar="${clave}">${t("jugar", SEGUNDOS[clave])}</button><p class="pista">${t("unaVez")}</p>`;
    }
    return `<div class="reto-prueba"><h3>${titulo}</h3>${cuerpo}</div>`;
  }

  function pintarReto() {
    pintarEn(caja, `
      ${mensajes()}
      <h2>${t("retoDe", fechaLarga(estado.today))}</h2>
      <p class="pista">${t("retoIntro")}</p>
      <div class="reto-pruebas">
        ${tarjetaPrueba(JUEGO_LETRAS, t("pestanaLetras"))}
        ${tarjetaPrueba("cifras", t("pestanaCifras"))}
      </div>
      <div class="reto-bloque">
        <div class="reto-titulo-fila">
          <h3>${t("clasificacion")}</h3>
          <div class="interruptor">
            <button data-rango="hoy" class="${vistaRanking === "hoy" ? "activo" : "secundario"}">${t("hoy")}</button>
            <button data-rango="semana" class="${vistaRanking === "semana" ? "activo" : "secundario"}">${t("semana")}</button>
          </div>
        </div>
        <div id="r-ranking"><p class="pista">${t("cargando")}</p></div>
      </div>`);
    caja.querySelectorAll("[data-jugar]").forEach((b) => (b.onclick = () => jugar(b.dataset.jugar)));
    caja.querySelectorAll("[data-rango]").forEach((b) => (b.onclick = () => { vistaRanking = b.dataset.rango; pintarReto(); }));
    pintarRanking();
  }

  async function pintarRanking() {
    const cont = document.getElementById("r-ranking");
    const desde = vistaRanking === "hoy" ? estado.today : lunes(estado.today);
    let filas;
    try { filas = await rpc("qm_ranking", { p_lang: lang, p_from: desde, p_to: estado.today }); }
    catch (e) { cont.innerHTML = `<p class="reto-error">${esc(textoError(e))}</p>`; return; }
    if (!document.body.contains(cont)) return;
    const yo = estado.profile.id;
    const celda = (r, clave) => {
      if (!r) return `<span class="pista">${t("sinJugar")}</span>`;
      const d = r.detail;
      let extra = "";
      if (r.finished && d) extra = clave === "letras" ? (d.palabra ? esc(d.palabra.toUpperCase()) : "") : (d.valor != null ? String(d.valor) : "");
      else if (r.finished) extra = `<i>${t("ocultoHastaJugar")}</i>`;
      return `<b>${r.finished ? r.points : 0}</b>${extra ? ` <small>${extra}</small>` : ""}`;
    };
    const cab = vistaRanking === "hoy"
      ? `<tr><th></th><th></th><th>${t("pestanaLetras")}</th><th>${t("pestanaCifras")}</th><th>${t("total")}</th></tr>`
      : `<tr><th></th><th></th><th>${t("total")}</th></tr>`;
    const cuerpo = filas.map((f, i) => `<tr class="${f.user_id === yo ? "yo" : ""}"><td>${i + 1}</td>
      <td>${esc(f.name)} <small>@${esc(f.username)}</small></td>
      ${vistaRanking === "hoy" ? `<td>${celda(f.letras, "letras")}</td><td>${celda(f.cifras, "cifras")}</td>` : ""}
      <td><b>${f.points}</b></td></tr>`).join("");
    cont.innerHTML = `<table class="ranking">${cab}${cuerpo}</table>` +
      (filas.length === 1 ? `<p class="pista">${t("soloTu")}</p>` : "");
  }

  async function jugar(clave) {
    const juego = clave === "letras" ? JUEGO_LETRAS : "cifras";
    let nuevo;
    try { nuevo = await rpc("qm_start", { p_game: juego }); } catch (e) { avisar("", textoError(e)); return cargarReto(); }
    if (!nuevo) { avisar("", t("yaJugado")); return cargarReto(); }
    const volver = () => { irA("reto"); };
    const guardar = async (puntos, detalle) => {
      try { await rpc("qm_finish", { p_game: juego, p_points: puntos, p_detail: detalle }); }
      catch (e) { avisar("", t("noGuardado") + " " + textoError(e)); }
    };
    if (clave === "letras") {
      // Misma tirada para todo el mundo ese día y en ese idioma.
      const rnd = semilla(estado.today + "|letras|" + lang);
      const vocales = 4 + Math.floor(rnd() * 2);
      const letras = window.QM.letras.tirada(vocales, rnd);
      irA("letras");
      window.QM.letras.empezar(vocales, {
        letras, segundos: SEGUNDOS.letras, volver,
        alTerminar: (r) => guardar(r.puntos, r.detalle),
      });
    } else {
      const tirada = window.QM.cifras.tirada(semilla(estado.today + "|cifras"));
      irA("cifras");
      window.QM.cifras.empezar({
        tirada, segundos: SEGUNDOS.cifras, volver,
        alTerminar: (r) => guardar(r.puntos, r.detalle),
      });
    }
  }

  async function cargarReto() {
    try { estado = await rpc("qm_state"); } catch (e) { caja.innerHTML = `<p class="reto-error">${esc(textoError(e))}</p>`; return; }
    if (estado.profile) pintarReto();
  }

  // ---------- Carga general ----------
  async function cargar() {
    if (modo === "nuevaClave") return pintarNuevaClave();
    if (!sesion) return pintarEntrada();
    try { estado = await rpc("qm_state"); }
    catch (e) {
      bloquear();
      acceso.innerHTML = `<h2>${t("retoTitulo")}</h2><p class="reto-error">${esc(textoError(e))}</p>`;
      return;
    }
    if (!estado.profile) return pintarPerfil();
    desbloquear();
    if (document.getElementById("vista-reto").classList.contains("activa")) pintarReto();
  }

  // Cada tirada libre de letras o cifras se guarda en el historial (para las estadísticas).
  window.QM.alJugar = ({ juego, puntos, detalle }) => {
    if (!dentro) return;
    rpc("qm_record", { p_game: juego, p_lang: lang, p_points: puntos, p_detail: detalle }).catch(() => {});
  };

  document.addEventListener("qm-vista", (e) => { if (e.detail === "reto" && dentro) cargarReto(); });

  const LOGO_GOOGLE = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6C43.9 38 46.5 31.8 46.5 24.5z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

  function iniciar() {
    if (!window.supabase || !window.supabase.createClient) {
      acceso.innerHTML = `<p class="reto-error">${t("sinConexion")}</p>`;
      return;
    }
    const params = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.slice(1));
    const vieneDeAuth = params.has("code") || hash.has("access_token") || params.has("error_description") || hash.has("error_description");
    const errorUrl = params.get("error_description") || hash.get("error_description");
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce", storageKey: "qm-sesion" },
    });
    if (errorUrl) avisar("", errorUrl);
    let limpiar = vieneDeAuth;
    sb.auth.onAuthStateChange((evento, nueva) => {
      sesion = nueva;
      if (evento === "PASSWORD_RECOVERY") modo = "nuevaClave";
      if (evento === "SIGNED_OUT") { estado = null; modo = null; }
      if (limpiar) {
        // Supabase ya ha leído la dirección: quitamos ?code=… (sin perder ?lang=).
        limpiar = false;
        const url = new URL(location.href);
        ["code", "error", "error_code", "error_description"].forEach((k) => url.searchParams.delete(k));
        history.replaceState(null, "", url.pathname + url.search);
      }
      // Los refrescos de token no cambian nada en pantalla.
      if (evento === "TOKEN_REFRESHED" || (evento === "SIGNED_IN" && dentro)) return;
      setTimeout(cargar, 0); // fuera del callback, como recomienda Supabase
    });
  }

  iniciar();
  window.QM.cuenta = {
    rpc, textoError, esc, cargar,
    get estado() { return estado; },
    get dentro() { return dentro; },
    async recargarEstado() { estado = await rpc("qm_state"); return estado; },
    get cliente() { return sb; },
  };
})();
