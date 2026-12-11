/* Prueba de letras: "La palabra más larga" (formato RTVE 2024+).
 * - Tirada de 10 letras; el concursante solo elige cuántas vocales (3 a 6).
 * - 30 segundos. Palabras de 5 letras o más que estén en el diccionario.
 * - Valen plurales, femeninos y formas verbales conjugadas. No valen nombres propios.
 * - Puntuación: 1 punto por letra.
 */
(function () {
  "use strict";
  const { t, idioma, $, barajar, temporizador, marcador } = window.QM;

  const NUM_LETRAS = 10;
  // Frecuencia de cada letra (%) en el idioma elegido (ver js/idioma.js).
  const FRECUENCIA = idioma.config.frecuencia;
  const PROPIA = idioma.config.letraPropia; // ñ o ç: no se le quita la tilde/cedilla al normalizar
  const VOCALES = { a: 1, e: 1, i: 1, o: 1, u: 1 };
  // Fichas por bolsa: con 400 fichas cada letra aparece en proporción a su frecuencia
  // (las letras casi inexistentes, como K y W, quedan con 0 fichas).
  const FICHAS_POR_BOLSA = 400;

  function crearBolsa(esVocal) {
    const letras = Object.keys(FRECUENCIA).filter((l) => (l in VOCALES) === esVocal);
    const total = letras.reduce((s, l) => s + FRECUENCIA[l], 0);
    const bolsa = [];
    for (const l of letras) {
      const n = Math.round((FRECUENCIA[l] / total) * FICHAS_POR_BOLSA);
      for (let i = 0; i < n; i++) bolsa.push(l);
    }
    return bolsa;
  }

  // ---------- Diccionario ----------
  let diccionario = null; // Map normalizada -> [formas escritas]
  let listaPalabras = null; // array de normalizadas

  function cargarDiccionario() {
    if (diccionario || !window.PALABRAS_RAW) return; // aún no ha llegado el fichero del diccionario
    diccionario = new Map();
    listaPalabras = [];
    const lineas = window.PALABRAS_RAW.split("\n");
    for (const linea of lineas) {
      if (!linea) continue;
      const barra = linea.indexOf("|");
      const norm = barra < 0 ? linea : linea.slice(0, barra);
      const escrita = barra < 0 ? linea : linea.slice(barra + 1);
      const previa = diccionario.get(norm);
      if (previa) previa.push(escrita);
      else { diccionario.set(norm, [escrita]); listaPalabras.push(norm); }
    }
  }

  function normalizar(texto) {
    return texto
      .toLowerCase()
      .split(PROPIA).join("\u0000")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\u0000/g, PROPIA)
      .replace(new RegExp("[^a-z" + PROPIA + "]", "g"), "");
  }

  function contar(letras) {
    const c = Object.create(null);
    for (const l of letras) c[l] = (c[l] || 0) + 1;
    return c;
  }

  function cabe(palabra, cuenta) {
    const usadas = Object.create(null);
    for (const l of palabra) {
      usadas[l] = (usadas[l] || 0) + 1;
      if (!cuenta[l] || usadas[l] > cuenta[l]) return false;
    }
    return true;
  }

  /** Todas las palabras del diccionario que se pueden formar, de mayor a menor longitud. */
  function soluciones(letras) {
    cargarDiccionario();
    const cuenta = contar(letras);
    const res = [];
    for (const p of listaPalabras) {
      if (p.length >= 5 && p.length <= letras.length && cabe(p, cuenta)) res.push(p);
    }
    res.sort((a, b) => b.length - a.length || a.localeCompare(b, idioma.config.locale));
    return res;
  }

  // ---------- Tirada ----------
  /**
   * Tirada de 10 letras con numVocales vocales. Primero se decide al azar en qué posiciones
   * van las vocales; después cada posición saca una ficha (sin reemplazo) de su bolsa.
   */
  function tirada(numVocales) {
    const bolsaV = crearBolsa(true), bolsaC = crearBolsa(false);
    const tipos = barajar(Array.from({ length: NUM_LETRAS }, (_, i) => i < numVocales));
    return tipos.map((esVocal) => {
      const bolsa = esVocal ? bolsaV : bolsaC;
      return bolsa.splice(Math.floor(Math.random() * bolsa.length), 1)[0];
    });
  }

  // ---------- Interfaz ----------
  const el = {
    eleccion: $("#letras-eleccion"),
    juego: $("#letras-juego"),
    resultado: $("#letras-resultado"),
    fichas: $("#letras-fichas"),
    form: $("#letras-form"),
    input: $("#letras-input"),
    borrar: $("#letras-borrar"),
    enviar: $('#letras-form button[type="submit"]'),
    contador: $("#letras-contador"),
    aviso: $("#letras-aviso"),
    tiempo: $("#letras-tiempo"),
    barra: $("#letras-reloj-barra"),
    num: $("#letras-reloj-num"),
  };
  // Cada idioma tiene su marcador (el castellano conserva la clave de siempre).
  const puntuacion = marcador(idioma.lang === "es" ? "letras" : "letras-" + idioma.lang, $("#letras-marcador"));

  let letrasActuales = [];
  let reloj = null;
  let jugando = false;

  function mostrar(panel) {
    for (const p of [el.eleccion, el.juego, el.resultado]) p.classList.toggle("oculto", p !== panel);
  }

  const RETARDO_FICHA = 180; // ms entre letra y letra al destaparlas

  function pintarFichas() {
    el.fichas.innerHTML = "";
    letrasActuales.forEach((l, i) => {
      const f = document.createElement("div");
      f.className = "ficha aparece" + (l in VOCALES ? " vocal" : "");
      f.style.animationDelay = i * RETARDO_FICHA + "ms";
      f.textContent = l;
      f.dataset.indice = i;
      f.addEventListener("click", () => {
        if (!jugando || f.classList.contains("usada")) return;
        el.input.value += l;
        actualizarUsadas();
        el.input.focus();
      });
      el.fichas.appendChild(f);
    });
  }

  /** Marca como usadas las fichas que corresponden a lo escrito. Devuelve false si falta alguna letra. */
  function actualizarUsadas() {
    const escrito = normalizar(el.input.value);
    const fichas = [...el.fichas.children];
    fichas.forEach((f) => f.classList.remove("usada"));
    let completo = true;
    for (const l of escrito) {
      const f = fichas.find((x) => !x.classList.contains("usada") && x.textContent === l);
      if (f) f.classList.add("usada");
      else completo = false;
    }
    el.aviso.textContent = completo ? "" : t("letrasQueNoTienes");
    el.contador.textContent = escrito.length;
    el.contador.classList.toggle("valida", escrito.length >= 5 && completo);
    return completo;
  }

  let arranque = null;

  function empezar(numVocales) {
    cargarDiccionario();
    clearTimeout(arranque);
    reloj && reloj.parar();
    letrasActuales = tirada(numVocales);
    el.input.value = "";
    el.aviso.textContent = "";
    el.contador.textContent = "0";
    el.contador.classList.remove("valida");
    mostrar(el.juego);
    pintarFichas();
    el.input.disabled = true;
    el.enviar.disabled = true;
    el.barra.style.transform = "scaleX(1)";
    el.barra.classList.remove("urgente");
    el.num.textContent = t("sacandoLetras");
    // El reloj arranca cuando están todas las letras destapadas.
    arranque = setTimeout(() => {
      jugando = true;
      el.input.disabled = false;
      el.enviar.disabled = false;
      el.input.focus();
      reloj = temporizador(Number(el.tiempo.value), el.barra, el.num, () => terminar(true));
    }, (NUM_LETRAS - 1) * RETARDO_FICHA + 350);
  }

  function terminar(porTiempo) {
    if (!jugando) return;
    jugando = false;
    reloj && reloj.parar();
    el.num.textContent = porTiempo ? t("tiempoAgotado") : t("fin");
    el.input.disabled = true;
    el.enviar.disabled = true;

    const escrito = normalizar(el.input.value);
    const todas = soluciones(letrasActuales);
    const maximo = todas.length ? todas[0].length : 0;

    let titulo, clase = "mal", puntos = 0;
    if (!escrito) {
      titulo = porTiempo ? t("sinPalabraTiempo") : t("sinPalabra");
    } else if (!cabe(escrito, contar(letrasActuales))) {
      titulo = t("noSeForma", escrito.toUpperCase());
    } else if (escrito.length < 5) {
      titulo = t("menosDe5", escrito.toUpperCase());
    } else if (!diccionario.has(escrito)) {
      titulo = t("noEnDiccionario", escrito.toUpperCase());
    } else {
      puntos = escrito.length;
      clase = "ok";
      const forma = diccionario.get(escrito).join(" / ").toUpperCase();
      titulo = puntos === maximo ? t("laMasLarga", forma) : t("valida", forma);
    }
    puntuacion.sumar(puntos, puntos > 0 && puntos === maximo);

    // Mejores palabras agrupadas por longitud (las tres longitudes más altas).
    const grupos = new Map();
    for (const p of todas) {
      if (!grupos.has(p.length)) {
        if (grupos.size === 3) break;
        grupos.set(p.length, []);
      }
      grupos.get(p.length).push(p);
    }
    let htmlGrupos = "";
    for (const [lon, lista] of grupos) {
      const mostrarLista = lista.slice(0, 30);
      const resto = lista.length - mostrarLista.length;
      htmlGrupos += `<h3>${t("nLetras", lon, lista.length)}</h3><ul>` +
        mostrarLista.map((p) => {
          const forma = diccionario.get(p)[0];
          return `<li><a href="${idioma.config.diccionario(forma)}" target="_blank" rel="noopener"` +
            `${p === escrito ? ' class="tuya"' : ""}>${forma}</a></li>`;
        }).join("") +
        (resto > 0 ? `<li><span class="mas">${t("yMas", resto)}</span></li>` : "") + "</ul>";
    }
    if (!htmlGrupos) htmlGrupos = `<p>${t("ningunaPalabra")}</p>`;

    el.resultado.innerHTML = `
      <div class="res-cabecera">
        <div class="res-nota ${clase}"><b>${puntos}</b><span>${t("puntosMin")}</span></div>
        <div>
          <h2 class="res-titulo ${clase}">${titulo}</h2>
          <p class="res-puntos">${t("maximoPosible")} <b>${maximo}</b></p>
        </div>
      </div>
      <div class="mejores">${htmlGrupos}</div>
      <div class="fila-botones">
        <button data-accion="otra">${t("otraTirada")} <kbd>Enter</kbd></button>
      </div>`;
    el.resultado.classList.remove("oculto");
    const otra = el.resultado.querySelector('[data-accion="otra"]');
    otra.addEventListener("click", () => mostrar(el.eleccion));
    otra.focus({ preventScroll: true });
  }

  // Eventos
  el.eleccion.querySelectorAll("[data-vocales]").forEach((b) =>
    b.addEventListener("click", () => {
      const v = b.dataset.vocales === "azar" ? 3 + Math.floor(Math.random() * 4) : Number(b.dataset.vocales);
      empezar(v);
    }));
  el.input.addEventListener("input", actualizarUsadas);
  el.borrar.addEventListener("click", () => {
    el.input.value = el.input.value.slice(0, -1);
    actualizarUsadas();
    el.input.focus();
  });
  el.form.addEventListener("submit", (e) => {
    e.preventDefault();
    terminar(false);
  });
  document.addEventListener("keydown", (e) => {
    if (!$("#vista-letras").classList.contains("activa")) return;
    if (!el.eleccion.classList.contains("oculto") && /^[3-6]$/.test(e.key)) {
      e.preventDefault();
      empezar(Number(e.key));
    }
  });

  // Carga el diccionario en segundo plano para que la primera tirada sea instantánea.
  setTimeout(cargarDiccionario, 50);

  window.QM.letras = { tirada, soluciones, normalizar, cargarDiccionario, empezar, terminar,
    get diccionario() { return diccionario; } };
})();
