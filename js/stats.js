/* Estadísticas del usuario: todas sus jugadas de letras y cifras (libres, reto diario y partidas). */
(function () {
  "use strict";
  const { t, idioma } = window.QM;

  idioma.anadirTextos({
    es: {
      statsTitulo: "Tus estadísticas",
      statsVacio: "Todavía no hay jugadas. Juega unas tiradas de letras o cifras y vuelve aquí.",
      sLetras: "Letras",
      sCifras: "Cifras",
      sPartidas: "Partidas contra amigos",
      sReto: "Reto diario",
      sTiradas: "tiradas",
      sMediaLetras: "letras de media",
      sLaMasLarga: "veces la más larga posible",
      sSinPalabra: "sin palabra válida",
      sExactas: "exactas",
      sMediaDist: "de distancia media",
      sJugadas: "jugadas",
      sGanadas: "ganadas",
      sPerdidas: "perdidas",
      sEmpatadas: "empatadas",
      sDias: "días jugados",
      sMejorDia: "mejor día (puntos)",
      sPorLargo: "Palabras por número de letras",
      sNinguna: "Sin palabra",
      sMejores: "Tus palabras más largas",
      sUltimas: "Últimas partidas",
      sContra: (n) => `contra ${n}`,
      sAbandono: "abandono",
      sTiradasN: (n) => `${n} ${n === 1 ? "tirada" : "tiradas"}`,
    },
    va: {
      statsTitulo: "Les teues estadístiques",
      statsVacio: "Encara no hi ha jugades. Juga unes tirades de lletres o xifres i torna ací.",
      sLetras: "Lletres",
      sCifras: "Xifres",
      sPartidas: "Partides contra amics",
      sReto: "Repte diari",
      sTiradas: "tirades",
      sMediaLetras: "lletres de mitjana",
      sLaMasLarga: "vegades la més llarga possible",
      sSinPalabra: "sense paraula vàlida",
      sExactas: "exactes",
      sMediaDist: "de distància mitjana",
      sJugadas: "jugades",
      sGanadas: "guanyades",
      sPerdidas: "perdudes",
      sEmpatadas: "empatades",
      sDias: "dies jugats",
      sMejorDia: "millor dia (punts)",
      sPorLargo: "Paraules per nombre de lletres",
      sNinguna: "Sense paraula",
      sMejores: "Les teues paraules més llargues",
      sUltimas: "Últimes partides",
      sContra: (n) => `contra ${n}`,
      sAbandono: "abandó",
      sTiradasN: (n) => `${n} ${n === 1 ? "tirada" : "tirades"}`,
    },
    gl: {
      statsTitulo: "As túas estatísticas",
      statsVacio: "Aínda non hai xogadas. Xoga unhas tiradas de letras ou cifras e volve aquí.",
      sLetras: "Letras",
      sCifras: "Cifras",
      sPartidas: "Partidas contra amigos",
      sReto: "Reto diario",
      sTiradas: "tiradas",
      sMediaLetras: "letras de media",
      sLaMasLarga: "veces a máis longa posible",
      sSinPalabra: "sen palabra válida",
      sExactas: "exactas",
      sMediaDist: "de distancia media",
      sJugadas: "xogadas",
      sGanadas: "gañadas",
      sPerdidas: "perdidas",
      sEmpatadas: "empatadas",
      sDias: "días xogados",
      sMejorDia: "mellor día (puntos)",
      sPorLargo: "Palabras por número de letras",
      sNinguna: "Sen palabra",
      sMejores: "As túas palabras máis longas",
      sUltimas: "Últimas partidas",
      sContra: (n) => `contra ${n}`,
      sAbandono: "abandono",
      sTiradasN: (n) => `${n} ${n === 1 ? "tirada" : "tiradas"}`,
    },
  });

  const caja = document.getElementById("stats-contenido");
  const C = () => window.QM.cuenta;
  const esc = (s) => C().esc(s);
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + " %" : "—");
  const num = (n) => (n == null ? "—" : Number(n).toLocaleString(idioma.config.locale));
  const tile = (valor, etiqueta) => `<div class="stat"><b>${valor}</b><span>${etiqueta}</span></div>`;

  document.addEventListener("qm-vista", (e) => { if (e.detail === "stats" && C() && C().dentro) cargar(); });

  async function cargar() {
    caja.innerHTML = `<h2>${t("statsTitulo")}</h2><p class="pista">${t("cargando")}</p>`;
    let s;
    try { s = await C().rpc("qm_stats"); }
    catch (e) { caja.innerHTML = `<h2>${t("statsTitulo")}</h2><p class="reto-error">${esc(C().textoError(e))}</p>`; return; }
    pintar(s);
  }

  /** Barras de una sola serie: cuántas tiradas acabaron con una palabra de cada longitud. */
  function grafico(porLargo) {
    const claves = [0, 5, 6, 7, 8, 9, 10];
    const valores = claves.map((k) => Number(porLargo[k] || 0));
    const max = Math.max(1, ...valores);
    return `<div class="grafico" role="img" aria-label="${esc(t("sPorLargo"))}">` + claves.map((k, i) => {
      const v = valores[i];
      const etiqueta = k === 0 ? t("sNinguna") : String(k);
      return `<div class="barra-col" title="${esc(etiqueta)}: ${esc(t("sTiradasN", v))}">
          <span class="valor">${v || ""}</span>
          <div class="area"><div class="barra${k === 0 ? " ninguna" : ""}" style="height:${(v / max) * 100}%"></div></div>
          <span class="eje">${esc(etiqueta)}</span>
        </div>`;
    }).join("") + `</div>`;
  }

  function pintar(s) {
    const L = s.letras || {}, Ci = s.cifras || {}, P = s.partidas || {}, R = s.reto || {};
    if (!L.jugadas && !Ci.jugadas && !P.jugadas && !R.dias) {
      caja.innerHTML = `<h2>${t("statsTitulo")}</h2><p class="pista">${t("statsVacio")}</p>`;
      return;
    }
    const sinPalabra = Number((L.por_largo || {})[0] || 0);
    caja.innerHTML = `
      <h2>${t("statsTitulo")}</h2>

      <section class="stats-bloque">
        <h3>${t("sLetras")}</h3>
        <div class="stats-fila">
          ${tile(num(L.jugadas), t("sTiradas"))}
          ${tile(L.media != null ? num(L.media) : "—", t("sMediaLetras"))}
          ${tile(pct(L.maximas, L.jugadas), t("sLaMasLarga"))}
          ${tile(pct(sinPalabra, L.jugadas), t("sSinPalabra"))}
        </div>
        ${L.jugadas ? `<h4>${t("sPorLargo")}</h4>${grafico(L.por_largo || {})}` : ""}
        ${s.mejores && s.mejores.length ? `<h4>${t("sMejores")}</h4><ol class="mejores-palabras">${s.mejores.map((m) =>
          `<li><b>${esc(String(m.palabra).toUpperCase())}</b> <small>${m.largo}${m.lang && m.lang !== idioma.lang ? " · " + esc(m.lang) : ""}</small></li>`).join("")}</ol>` : ""}
      </section>

      <section class="stats-bloque">
        <h3>${t("sCifras")}</h3>
        <div class="stats-fila">
          ${tile(num(Ci.jugadas), t("sTiradas"))}
          ${tile(pct(Ci.exactas, Ci.jugadas), t("sExactas"))}
          ${tile(Ci.media_distancia != null ? num(Ci.media_distancia) : "—", t("sMediaDist"))}
        </div>
      </section>

      <section class="stats-bloque">
        <h3>${t("sPartidas")}</h3>
        <div class="stats-fila">
          ${tile(num(P.jugadas), t("sJugadas"))}
          ${tile(num(P.ganadas), t("sGanadas"))}
          ${tile(num(P.perdidas), t("sPerdidas"))}
          ${tile(num(P.empatadas), t("sEmpatadas"))}
        </div>
        ${s.ultimas_partidas && s.ultimas_partidas.length ? `<h4>${t("sUltimas")}</h4><ul class="lista-amigos">${s.ultimas_partidas.map((m) => {
          const res = m.status === "abandoned" ? (m.abandone ? "mal" : "ok") : m.yo > m.rival ? "ok" : m.yo < m.rival ? "mal" : "";
          return `<li><span>${esc(t("sContra", m.rival_nombre))} <small>${new Date(m.cuando).toLocaleDateString(idioma.config.locale)}</small></span>
            <span class="res-${res}"><b>${m.yo} – ${m.rival}</b>${m.status === "abandoned" ? ` <small>(${t("sAbandono")})</small>` : ""}</span></li>`;
        }).join("")}</ul>` : ""}
      </section>

      <section class="stats-bloque">
        <h3>${t("sReto")}</h3>
        <div class="stats-fila">
          ${tile(num(R.dias), t("sDias"))}
          ${tile(num(R.mejor), t("sMejorDia"))}
        </div>
      </section>`;
  }
})();
