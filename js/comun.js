/* Utilidades compartidas: pestañas, temporizador, aleatoriedad y marcador de sesión. */
(function () {
  "use strict";

  const { t, traducirPagina } = window.QM_IDIOMA;
  traducirPagina();

  const $ = (sel) => document.querySelector(sel);

  function aleatorioEntero(min, max, rnd = Math.random) {
    return min + Math.floor(rnd() * (max - min + 1));
  }

  /** Generador aleatorio con semilla (mulberry32): la misma semilla da siempre la misma tirada. */
  function semilla(texto) {
    let h = 1779033703 ^ texto.length;
    for (let i = 0; i < texto.length; i++) {
      h = Math.imul(h ^ texto.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Elige una clave de un objeto {clave: peso} respetando los pesos. */
  function elegirPonderado(pesos) {
    let total = 0;
    for (const k in pesos) total += pesos[k];
    let r = Math.random() * total;
    for (const k in pesos) {
      r -= pesos[k];
      if (r < 0) return k;
    }
    return Object.keys(pesos)[0];
  }

  function barajar(arr, rnd = Math.random) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /**
   * Temporizador con barra. segundos = 0 significa sin límite.
   * Devuelve { parar() } y llama a alAcabar() cuando llega a cero.
   */
  function temporizador(segundos, barra, numero, alAcabar) {
    barra.classList.remove("urgente");
    if (!segundos) {
      barra.style.transform = "scaleX(1)";
      numero.textContent = t("sinLimite");
      return { parar() {} };
    }
    const fin = performance.now() + segundos * 1000;
    let activo = true;
    function tick(ahora) {
      if (!activo) return;
      const resta = Math.max(0, fin - ahora);
      barra.style.transform = `scaleX(${resta / (segundos * 1000)})`;
      numero.textContent = t("seg", Math.ceil(resta / 1000));
      barra.classList.toggle("urgente", resta < 5000);
      if (resta <= 0) {
        activo = false;
        alAcabar();
        return;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return { parar() { activo = false; } };
  }

  /** Marcador de sesión guardado en localStorage. */
  function marcador(clave, elemento, etiquetaOptimas = "optimas") {
    const k = "qm-marcador-" + clave;
    let datos;
    try { datos = JSON.parse(localStorage.getItem(k)) || null; } catch (e) { datos = null; }
    datos = datos || { jugadas: 0, puntos: 0, maximos: 0 };
    function pintar() {
      elemento.innerHTML =
        `${t("jugadas")}: <b>${datos.jugadas}</b> · ${t("puntos")}: <b>${datos.puntos}</b> · ` +
        `${t(etiquetaOptimas)}: <b>${datos.maximos}</b>`;
    }
    pintar();
    return {
      sumar(puntos, optima) {
        datos.jugadas++;
        datos.puntos += puntos;
        if (optima) datos.maximos++;
        try { localStorage.setItem(k, JSON.stringify(datos)); } catch (e) { /* sin almacenamiento */ }
        pintar();
      },
    };
  }

  // Pestañas
  function irA(vista) {
    document.querySelectorAll(".pestana").forEach((b) => b.classList.toggle("activa", b.dataset.vista === vista));
    document.querySelectorAll(".vista").forEach((v) => v.classList.toggle("activa", v.id === "vista-" + vista));
    document.dispatchEvent(new CustomEvent("qm-vista", { detail: vista }));
  }
  document.querySelectorAll(".pestana").forEach((btn) => {
    btn.addEventListener("click", () => irA(btn.dataset.vista));
  });

  window.QM = { t, idioma: window.QM_IDIOMA, $, irA, semilla, aleatorioEntero, elegirPonderado, barajar, temporizador, marcador };
})();
