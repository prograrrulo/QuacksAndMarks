/* Prueba de cifras: "La cifra exacta" (formato RTVE 2024+).
 * - Seis números sacados de 1-10 (dos de cada) y 25, 50, 75, 100.
 * - Objetivo de tres cifras (101-999). 40 segundos.
 * - Suma, resta, multiplicación y división exacta. Cada número se usa como mucho una vez;
 *   no hace falta usarlos todos. Solo resultados enteros positivos.
 * - Puntuación: 10 puntos si se consigue exacto; 7 al más cercano.
 */
(function () {
  "use strict";
  const { t, $, aleatorioEntero, barajar, temporizador, marcador } = window.QM;

  const BOLSA = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 25, 50, 75, 100];
  const SIMBOLO = { "+": "+", "-": "−", "*": "×", "/": "÷" };

  function tirada(rnd = Math.random) {
    const numeros = barajar(BOLSA.slice(), rnd).slice(0, 6);
    return { numeros, objetivo: aleatorioEntero(101, 999, rnd) };
  }

  function operar(a, op, b) {
    switch (op) {
      case "+": return a + b;
      case "-": return a - b > 0 ? a - b : null;
      case "*": return a * b;
      case "/": return b !== 0 && a % b === 0 ? a / b : null;
    }
    return null;
  }

  // ---------- Solucionador ----------
  /**
   * Búsqueda exhaustiva. Devuelve { valor, diferencia, pasos } con la solución exacta
   * (o la más cercana) que usa menos operaciones. Cada paso es { a, op, b, r }.
   */
  function resolver(numeros, objetivo) {
    let mejor = { diferencia: Infinity, valor: null, pasos: [] };
    const visitados = new Set();

    function registrar(valores, pasos) {
      for (const v of valores) {
        const d = Math.abs(v - objetivo);
        if (d < mejor.diferencia || (d === mejor.diferencia && pasos.length < mejor.pasos.length)) {
          mejor = { diferencia: d, valor: v, pasos: pasos.slice() };
        }
      }
    }

    function buscar(valores, pasos) {
      const clave = valores.slice().sort((x, y) => x - y).join(",");
      if (visitados.has(clave)) return;
      visitados.add(clave);
      registrar(valores, pasos);
      if (mejor.diferencia === 0 && pasos.length + 1 >= mejor.pasos.length) return;
      const n = valores.length;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const x = valores[i], y = valores[j];
          const a = Math.max(x, y), b = Math.min(x, y);
          const resto = [];
          for (let k = 0; k < n; k++) if (k !== i && k !== j) resto.push(valores[k]);
          const candidatos = [["+", a + b]];
          if (a !== b && a - b !== b) candidatos.push(["-", a - b]);
          if (b !== 1) {
            candidatos.push(["*", a * b]);
            if (a % b === 0 && a / b !== b) candidatos.push(["/", a / b]);
          }
          for (const [op, r] of candidatos) {
            pasos.push({ a, op, b, r });
            resto.push(r);
            buscar(resto, pasos);
            resto.pop();
            pasos.pop();
          }
        }
      }
    }

    buscar(numeros.slice(), []);
    mejor.pasos = limpiarPasos(mejor.pasos, mejor.valor, numeros);
    return mejor;
  }

  /** Quita los pasos que no contribuyen al valor final. */
  function limpiarPasos(pasos, valor, numeros) {
    if (numeros.includes(valor) && pasos.every((p) => p.r !== valor)) return [];
    const necesarios = [valor];
    const conservar = [];
    for (let i = pasos.length - 1; i >= 0; i--) {
      const p = pasos[i];
      const idx = necesarios.indexOf(p.r);
      if (idx >= 0) {
        necesarios.splice(idx, 1);
        necesarios.push(p.a, p.b);
        conservar.unshift(p);
      }
    }
    return conservar;
  }

  function textoPaso(p) {
    return `${p.a} ${SIMBOLO[p.op]} ${p.b} = ${p.r}`;
  }

  // ---------- Interfaz ----------
  const el = {
    inicio: $("#cifras-inicio"),
    juego: $("#cifras-juego"),
    resultado: $("#cifras-resultado"),
    empezar: $("#cifras-empezar"),
    objetivo: $("#cifras-objetivo"),
    fichas: $("#cifras-fichas"),
    operadores: document.querySelectorAll("#vista-cifras .operadores button"),
    linea: $("#cifras-linea"),
    actual: $("#cifras-actual"),
    pasos: $("#cifras-pasos"),
    deshacer: $("#cifras-deshacer"),
    reiniciar: $("#cifras-reiniciar"),
    terminarBtn: $("#cifras-terminar"),
    aviso: $("#cifras-aviso"),
    tiempo: $("#cifras-tiempo"),
    barra: $("#cifras-reloj-barra"),
    num: $("#cifras-reloj-num"),
  };
  const puntuacion = marcador("cifras", $("#cifras-marcador"));

  let estado = null; // { numeros, objetivo, fichas: [{id, valor, usada, resultado}], pasos: [], selA, op }
  let reloj = null;
  let jugando = false;

  function mostrar(panel) {
    for (const p of [el.inicio, el.juego, el.resultado]) p.classList.toggle("oculto", p !== panel);
  }

  function reiniciarCalculadora() {
    estado.fichas = estado.numeros.map((v, i) => ({ id: i, valor: v, usada: false, resultado: false }));
    estado.pasos = [];
    estado.selA = null;
    estado.op = null;
    el.aviso.textContent = "";
    pintar();
  }

  function pintar(animar) {
    el.fichas.innerHTML = "";
    estado.fichas.forEach((f, i) => {
      if (f.usada) return;
      const d = document.createElement("div");
      d.className = "ficha" + (f.resultado ? " resultado" : "") + (estado.selA === f.id ? " seleccionada" : "") +
        (animar ? " aparece" : "");
      if (animar) d.style.animationDelay = i * 90 + "ms";
      d.textContent = f.valor;
      d.addEventListener("click", () => pulsarFicha(f.id));
      el.fichas.appendChild(d);
    });
    el.operadores.forEach((b) => b.classList.toggle("seleccionada", b.dataset.op === estado.op));
    const a = estado.selA !== null ? estado.fichas[estado.selA].valor : "";
    el.linea.textContent = a === "" ? t("eligeNumero") : `${a} ${estado.op ? SIMBOLO[estado.op] : ""} …`;
    el.pasos.innerHTML = estado.pasos.map((p) => `<li>${textoPaso(p)}</li>`).join("");
    el.deshacer.disabled = estado.pasos.length === 0;
    const v = valorJugador();
    const d = Math.abs(v - estado.objetivo);
    el.actual.innerHTML = `${t("ahoraCuenta")} <b>${v}</b> <span class="${d === 0 ? "exacto" : ""}">` +
      `${d === 0 ? t("exactoMin") : t("aDistancia", d)}</span>`;
  }

  function pulsarFicha(id) {
    if (!jugando) return;
    el.aviso.textContent = "";
    if (estado.selA === null || estado.op === null) {
      estado.selA = estado.selA === id ? null : id;
      pintar();
      return;
    }
    if (id === estado.selA) return;
    const fa = estado.fichas[estado.selA], fb = estado.fichas[id];
    const r = operar(fa.valor, estado.op, fb.valor);
    if (r === null) {
      el.aviso.textContent = estado.op === "/" ? t("divisionExacta") : t("resultadoPositivo");
      return;
    }
    fa.usada = fb.usada = true;
    const nueva = { id: estado.fichas.length, valor: r, usada: false, resultado: true };
    estado.fichas.push(nueva);
    estado.pasos.push({ a: fa.valor, op: estado.op, b: fb.valor, r, ids: [fa.id, fb.id, nueva.id] });
    estado.selA = null;
    estado.op = null;
    pintar();
    if (r === estado.objetivo) terminar(false);
  }

  function elegirOperador(op) {
    if (!jugando) return;
    if (estado.selA === null) {
      el.aviso.textContent = t("primeroNumero");
      return;
    }
    estado.op = estado.op === op ? null : op;
    pintar();
  }

  function deshacer() {
    if (!jugando || !estado.pasos.length) return;
    const p = estado.pasos.pop();
    const [ia, ib, ir] = p.ids;
    estado.fichas[ia].usada = false;
    estado.fichas[ib].usada = false;
    estado.fichas.splice(ir, 1);
    estado.selA = null;
    estado.op = null;
    el.aviso.textContent = "";
    pintar();
  }

  let reto = null; // en el reto diario: { tirada, segundos, alTerminar(resultado), volver() }

  /** Empieza una tirada. Con opciones.tirada se juega esa tirada fija (reto diario). */
  function empezar(opciones = null) {
    reto = opciones && opciones.tirada ? opciones : null;
    estado = reto ? { numeros: reto.tirada.numeros.slice(), objetivo: reto.tirada.objetivo } : tirada();
    mostrar(el.juego);
    el.objetivo.textContent = estado.objetivo;
    reiniciarCalculadora();
    pintar(true);
    jugando = true;
    el.terminarBtn.disabled = false;
    reloj = temporizador(reto ? reto.segundos : Number(el.tiempo.value), el.barra, el.num, () => terminar(true));
  }

  /**
   * Valor del jugador: solo cuentan las fichas que siguen en el tablero (sin usar).
   * Si las ha usado todas queda una sola ficha: el resultado final. Si no, la más cercana.
   * Los resultados intermedios que ya se han gastado en otra operación no cuentan.
   */
  function valorJugador() {
    let mejor = null;
    for (const f of estado.fichas) {
      if (f.usada) continue;
      if (mejor === null || Math.abs(f.valor - estado.objetivo) < Math.abs(mejor - estado.objetivo)) mejor = f.valor;
    }
    return mejor;
  }

  function terminar(porTiempo) {
    if (!jugando) return;
    jugando = false;
    reloj && reloj.parar();
    el.num.textContent = porTiempo ? t("tiempoAgotado") : t("fin");
    el.terminarBtn.disabled = true;

    const sol = resolver(estado.numeros, estado.objetivo);
    const tuyo = valorJugador();
    const tuDif = Math.abs(tuyo - estado.objetivo);

    let puntos = 0, titulo, clase = "mal";
    if (tuDif === 0) {
      puntos = 10; clase = "ok";
      titulo = t("exacto", estado.objetivo);
    } else if (tuDif === sol.diferencia) {
      puntos = 7; clase = "ok";
      titulo = t("loMasCerca", tuyo, tuDif);
    } else {
      titulo = (porTiempo ? t("tiempoAgotado") + " " : "") + t("teHasQuedado", tuyo, tuDif);
    }
    puntuacion.sumar(puntos, tuDif === sol.diferencia);

    const tusPasos = estado.pasos.length
      ? `<h3>${t("tusOperaciones")}</h3><div class="solucion">${estado.pasos.map(textoPaso).join("<br>")}</div>` : "";
    const cabeceraSol = sol.diferencia === 0
      ? t("solucionExacta", sol.pasos.length)
      : t("noExacto", sol.valor, sol.diferencia);
    const pasosSol = sol.pasos.length ? sol.pasos.map(textoPaso).join("<br>") : t("yaEstaba", sol.valor);

    el.resultado.innerHTML = `
      <div class="res-cabecera">
        <div class="res-nota ${clase}"><b>${puntos}</b><span>${t("puntosMin")}</span></div>
        <div>
          <h2 class="res-titulo ${clase}">${titulo}</h2>
          <p class="res-puntos">${t("objetivo")} <b>${estado.objetivo}</b></p>
        </div>
      </div>
      <div class="columnas">
        <div class="mejores">${tusPasos || `<h3>${t("tusOperaciones")}</h3><p>${t("ningunaOperacion")}</p>`}</div>
        <div class="mejores">
          <h3>${cabeceraSol}</h3>
          <div class="solucion">${pasosSol}</div>
        </div>
      </div>
      <div class="fila-botones"><button data-accion="otra">${reto ? (reto.textoVolver || t("volverReto")) : t("otraTirada")} <kbd>Enter</kbd></button></div>`;
    el.resultado.classList.remove("oculto");
    const otra = el.resultado.querySelector('[data-accion="otra"]');
    // Datos de la jugada para el historial (estadísticas).
    const detalle = { valor: tuyo, objetivo: estado.objetivo, distancia: tuDif };
    if (reto) {
      const r = reto;
      reto = null;
      r.alTerminar({ puntos, detalle });
      otra.addEventListener("click", () => { mostrar(el.inicio); r.volver(); });
    } else {
      if (window.QM.alJugar) window.QM.alJugar({ juego: "cifras", puntos, detalle });
      otra.addEventListener("click", () => empezar());
    }
    otra.focus({ preventScroll: true });
  }

  // Eventos
  el.empezar.addEventListener("click", () => empezar());
  el.operadores.forEach((b) => b.addEventListener("click", () => elegirOperador(b.dataset.op)));
  el.deshacer.addEventListener("click", deshacer);
  el.reiniciar.addEventListener("click", () => jugando && reiniciarCalculadora());
  el.terminarBtn.addEventListener("click", () => terminar(false));
  document.addEventListener("keydown", (e) => {
    if (!$("#vista-cifras").classList.contains("activa")) return;
    if (!jugando) {
      if (e.key === "Enter" && !el.inicio.classList.contains("oculto")) { e.preventDefault(); empezar(); }
      return;
    }
    const mapa = { "+": "+", "-": "-", "*": "*", x: "*", "/": "/" };
    if (mapa[e.key]) { e.preventDefault(); elegirOperador(mapa[e.key]); }
    else if (e.key === "Backspace") { e.preventDefault(); deshacer(); }
    else if (e.key === "Escape") { estado.selA = null; estado.op = null; pintar(); }
  });

  window.QM.cifras = { tirada, resolver, operar, empezar };
})();
