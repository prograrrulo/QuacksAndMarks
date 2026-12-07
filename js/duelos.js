/* Duelos automáticos (inspirados en los duelos del formato RTVE 2024+). 30 segundos cada uno.
 *  - Doble palabra: 10 letras que forman dos palabras usando todas las letras.
 *  - Cálculo: cadena de operaciones para resolver de cabeza.
 *  - Sprint numérico: llegar a un número exacto con pocos números, de cabeza, escribiendo la operación.
 */
(function () {
  "use strict";
  const { $, aleatorioEntero, barajar, temporizador, marcador } = window.QM;
  const L = window.QM.letras;
  const C = window.QM.cifras;

  const SIMBOLO = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  const azar = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- Palabras comunes e índice de anagramas ----------
  let comunes = null; // array de normalizadas, de más a menos frecuente
  let indiceAnagramas = null; // Map letrasOrdenadas -> [normalizadas] (palabras de 4 a 6 letras)

  function cargarComunes() {
    if (comunes) return;
    comunes = (window.COMUNES_RAW || "").split("\n").filter((w) => /^[a-zñ]{4,10}$/.test(w));
  }

  const clave = (w) => [...w].sort().join("");

  function cargarIndice() {
    if (indiceAnagramas) return;
    L.cargarDiccionario();
    indiceAnagramas = new Map();
    for (const w of L.diccionario.keys()) {
      if (w.length < 4 || w.length > 6) continue;
      const k = clave(w);
      const lista = indiceAnagramas.get(k);
      if (lista) lista.push(w);
      else indiceAnagramas.set(k, [w]);
    }
  }

  /** Todas las parejas de palabras que usan exactamente las 10 letras. */
  function parejas(letras) {
    cargarIndice();
    const total = Object.create(null);
    for (const l of letras) total[l] = (total[l] || 0) + 1;
    const vistas = new Set();
    const res = [];
    for (const [k, palabras] of indiceAnagramas) {
      if (k.length !== 4 && k.length !== 5) continue; // la otra tendrá 6 o 5
      const resto = Object.assign(Object.create(null), total);
      let cabe = true;
      for (const l of k) {
        if (!resto[l]) { cabe = false; break; }
        resto[l]--;
      }
      if (!cabe) continue;
      let kResto = "";
      for (const l of Object.keys(resto).sort()) kResto += l.repeat(resto[l]);
      const otras = indiceAnagramas.get(kResto);
      if (!otras) continue;
      for (const a of palabras) {
        for (const b of otras) {
          const id = [a, b].sort().join(" ");
          if (!vistas.has(id)) { vistas.add(id); res.push([a, b]); }
        }
      }
    }
    return res;
  }

  function formaEscrita(n) {
    const f = L.diccionario.get(n);
    return f ? f[0] : n;
  }

  // ---------- Duelo: Doble palabra ----------
  const RANGO_COMUNES = { facil: 3000, normal: 8000, dificil: 20000 };

  const doblePalabra = {
    id: "doble",
    nombre: "Doble palabra",
    descripcion: "Con estas 10 letras se pueden formar dos palabras usando todas. Encuéntralas.",
    placeholder: "palabra1 palabra2",
    generar(dif) {
      cargarComunes();
      cargarIndice();
      const pool = comunes.slice(0, RANGO_COMUNES[dif]);
      const porLongitud = { 4: [], 5: [], 6: [] };
      for (const w of pool) if (porLongitud[w.length]) porLongitud[w.length].push(w);
      for (let intento = 0; intento < 500; intento++) {
        const l1 = azar([4, 5, 5, 5, 6]);
        const a = azar(porLongitud[l1]);
        const b = azar(porLongitud[10 - l1]);
        if (!a || !b || a === b) continue;
        const letras = barajar([...a, ...b]);
        return { letras, pista: [a.length, b.length], prevista: [a, b] };
      }
      throw new Error("No se pudo generar el duelo");
    },
    pintar(reto, cont) {
      cont.innerHTML =
        `<div class="fichas">${reto.letras.map((l) =>
          `<div class="ficha${"aeiou".includes(l) ? " vocal" : ""}">${l}</div>`).join("")}</div>` +
        `<p class="pista-duelo">Pista: una palabra de <b>${reto.pista[0]}</b> letras y otra de <b>${reto.pista[1]}</b>.</p>`;
    },
    comprobar(reto, texto) {
      const palabras = texto.split(/[\s,;+]+/).map(L.normalizar).filter(Boolean);
      if (palabras.length !== 2) return { ok: false, mensaje: "Escribe dos palabras separadas por un espacio." };
      const usadas = [...palabras[0], ...palabras[1]].sort().join("");
      if (usadas !== [...reto.letras].sort().join("")) {
        return { ok: false, mensaje: "Las dos palabras tienen que usar exactamente las 10 letras." };
      }
      const malas = palabras.filter((p) => !L.diccionario.has(p));
      if (malas.length) return { ok: false, mensaje: `«${malas.join("», «").toUpperCase()}» no está en el diccionario.` };
      return { ok: true, mensaje: palabras.map(formaEscrita).join(" + ").toUpperCase() };
    },
    solucion(reto) {
      const todas = parejas(reto.letras);
      // Primero las parejas formadas por palabras más comunes.
      cargarComunes();
      const rango = new Map(comunes.map((w, i) => [w, i]));
      const peso = ([a, b]) => Math.max(rango.get(a) ?? 1e6, rango.get(b) ?? 1e6);
      todas.sort((x, y) => peso(x) - peso(y));
      const lista = todas.slice(0, 12).map(([a, b]) =>
        `<li>${[a, b].map((w) => `<a href="https://dle.rae.es/${encodeURIComponent(formaEscrita(w))}" target="_blank" rel="noopener">${formaEscrita(w)}</a>`).join(" + ")}</li>`);
      return `<h3>Soluciones (${todas.length})</h3><ul class="parejas">${lista.join("")}</ul>`;
    },
  };

  // ---------- Duelo: Cálculo ----------
  const CONFIG_CALCULO = {
    facil: { pasos: 4, inicio: [2, 20], suma: [2, 20], mult: [2, 5], maximo: 300 },
    normal: { pasos: 6, inicio: [10, 99], suma: [5, 60], mult: [2, 9], maximo: 1500 },
    dificil: { pasos: 8, inicio: [20, 150], suma: [11, 99], mult: [3, 12], maximo: 5000 },
  };

  const calculo = {
    id: "calculo",
    nombre: "Cálculo",
    descripcion: "Resuelve la cadena de cabeza, paso a paso: cada operación se aplica al resultado anterior.",
    placeholder: "Resultado",
    generar(dif) {
      const cfg = CONFIG_CALCULO[dif];
      let valor = aleatorioEntero(...cfg.inicio);
      const inicio = valor;
      const pasos = [];
      let anterior = null;
      while (pasos.length < cfg.pasos) {
        const op = azar(["+", "+", "-", "-", "*", "/"]);
        if (op === anterior && (op === "*" || op === "/")) continue;
        let n = null;
        if (op === "+") n = aleatorioEntero(...cfg.suma);
        else if (op === "-") {
          if (valor <= 3) continue;
          n = aleatorioEntero(Math.min(cfg.suma[0], valor - 1), Math.min(cfg.suma[1], valor - 1));
        } else if (op === "*") {
          n = aleatorioEntero(...cfg.mult);
          if (valor * n > cfg.maximo) continue;
        } else {
          const divisores = [];
          for (let d = 2; d <= cfg.mult[1]; d++) if (valor % d === 0 && valor / d > 1) divisores.push(d);
          if (!divisores.length) continue;
          n = azar(divisores);
        }
        valor = C.operar(valor, op, n);
        pasos.push({ op, n, r: valor });
        anterior = op;
      }
      return { inicio, pasos, resultado: valor };
    },
    pintar(reto, cont) {
      cont.innerHTML = `<div class="cadena"><span class="eslabon inicio">${reto.inicio}</span>` +
        reto.pasos.map((p) => `<span class="flecha">→</span><span class="eslabon">${SIMBOLO[p.op]} ${p.n}</span>`).join("") +
        `<span class="flecha">→</span><span class="eslabon igual">?</span></div>`;
    },
    comprobar(reto, texto) {
      const n = parseInt(texto.replace(/[^\d-]/g, ""), 10);
      if (Number.isNaN(n)) return { ok: false, mensaje: "Escribe un número." };
      return n === reto.resultado
        ? { ok: true, mensaje: `${n}. ¡Correcto!` }
        : { ok: false, mensaje: `${n} no es correcto.` };
    },
    solucion(reto) {
      let v = reto.inicio;
      const filas = reto.pasos.map((p) => {
        const t = `${v} ${SIMBOLO[p.op]} ${p.n} = ${p.r}`;
        v = p.r;
        return t;
      });
      return `<h3>Resultado: ${reto.resultado}</h3><div class="solucion">${filas.join("<br>")}</div>`;
    },
  };

  // ---------- Duelo: Sprint numérico ----------
  const CONFIG_SPRINT = {
    facil: { numeros: 3, grandes: 0.2, objetivo: [20, 200] },
    normal: { numeros: 4, grandes: 0.35, objetivo: [50, 500] },
    dificil: { numeros: 5, grandes: 0.5, objetivo: [101, 999] },
  };

  /** Evalúa una expresión con + − × ÷ y paréntesis. Devuelve { valor, numeros } o lanza un error. */
  function evaluar(texto) {
    const t = texto.replace(/[x×]/gi, "*").replace(/[÷:]/g, "/").replace(/[−–]/g, "-").replace(/\s+/g, "");
    let i = 0;
    const numeros = [];
    function primario() {
      if (t[i] === "(") {
        i++;
        const v = suma();
        if (t[i] !== ")") throw new Error("Falta cerrar un paréntesis.");
        i++;
        return v;
      }
      const m = /^\d+/.exec(t.slice(i));
      if (!m) throw new Error("La expresión no está bien escrita.");
      i += m[0].length;
      const n = Number(m[0]);
      numeros.push(n);
      return n;
    }
    function producto() {
      let v = primario();
      while (t[i] === "*" || t[i] === "/") {
        const op = t[i++];
        const d = primario();
        if (op === "/" && (d === 0 || v % d !== 0)) throw new Error("Las divisiones tienen que ser exactas.");
        v = op === "*" ? v * d : v / d;
      }
      return v;
    }
    function suma() {
      let v = producto();
      while (t[i] === "+" || t[i] === "-") {
        const op = t[i++];
        const d = producto();
        v = op === "+" ? v + d : v - d;
      }
      return v;
    }
    const valor = suma();
    if (i !== t.length) throw new Error("La expresión no está bien escrita.");
    return { valor, numeros };
  }

  const sprint = {
    id: "sprint",
    nombre: "Sprint numérico",
    descripcion: "Llega al número exacto con estos números (cada uno una vez como mucho). Escribe la operación.",
    placeholder: "Ej.: (7 + 3) × 25 − 4",
    generar(dif) {
      const cfg = CONFIG_SPRINT[dif];
      for (let intento = 0; intento < 1000; intento++) {
        const numeros = [];
        for (let k = 0; k < cfg.numeros; k++) {
          numeros.push(Math.random() < cfg.grandes ? azar([25, 50, 75, 100]) : aleatorioEntero(1, 10));
        }
        // Combina todos los números al azar para fabricar un objetivo con solución exacta.
        let valores = numeros.slice();
        let ok = true;
        while (valores.length > 1 && ok) {
          barajar(valores);
          const a = valores.pop(), b = valores.pop();
          const ops = barajar(["+", "-", "*", "/"]);
          let r = null;
          for (const op of ops) {
            r = C.operar(Math.max(a, b), op, Math.min(a, b));
            if (r !== null && r > 0 && !(op === "*" && Math.min(a, b) === 1)) break;
            r = null;
          }
          if (r === null) ok = false;
          else valores.push(r);
        }
        const objetivo = valores[0];
        if (!ok || objetivo < cfg.objetivo[0] || objetivo > cfg.objetivo[1] || numeros.includes(objetivo)) continue;
        return { numeros: numeros.sort((x, y) => x - y), objetivo };
      }
      throw new Error("No se pudo generar el duelo");
    },
    pintar(reto, cont) {
      cont.innerHTML = `<div class="objetivo">${reto.objetivo}</div>` +
        `<div class="fichas numeros">${reto.numeros.map((n) => `<div class="ficha">${n}</div>`).join("")}</div>`;
    },
    comprobar(reto, texto) {
      let res;
      try { res = evaluar(texto); } catch (e) { return { ok: false, mensaje: e.message }; }
      const disponibles = reto.numeros.slice();
      for (const n of res.numeros) {
        const k = disponibles.indexOf(n);
        if (k < 0) return { ok: false, mensaje: `Has usado ${n}, que no está entre los números (o lo has repetido).` };
        disponibles.splice(k, 1);
      }
      return res.valor === reto.objetivo
        ? { ok: true, mensaje: `${texto.trim()} = ${reto.objetivo}. ¡Exacto!` }
        : { ok: false, mensaje: `${texto.trim()} = ${res.valor}, no ${reto.objetivo}.` };
    },
    solucion(reto) {
      const sol = C.resolver(reto.numeros, reto.objetivo);
      const pasos = sol.pasos.map((p) => `${p.a} ${SIMBOLO[p.op]} ${p.b} = ${p.r}`).join("<br>");
      return `<h3>Una solución (${sol.pasos.length} operaciones)</h3><div class="solucion">${pasos}</div>`;
    },
  };

  const DUELOS = { doble: doblePalabra, calculo, sprint };

  // ---------- Interfaz ----------
  const el = {
    seleccion: $("#duelos-seleccion"),
    juego: $("#duelos-juego"),
    resultado: $("#duelos-resultado"),
    titulo: $("#duelos-titulo"),
    descripcion: $("#duelos-descripcion"),
    enunciado: $("#duelos-enunciado"),
    form: $("#duelos-form"),
    input: $("#duelos-input"),
    enviar: $('#duelos-form button[type="submit"]'),
    aviso: $("#duelos-aviso"),
    tiempo: $("#duelos-tiempo"),
    dificultad: $("#duelos-dificultad"),
    barra: $("#duelos-reloj-barra"),
    num: $("#duelos-reloj-num"),
  };
  const puntuacion = marcador("duelos", $("#duelos-marcador"), "Aciertos");

  let actual = null; // { duelo, reto, inicio }
  let reloj = null;
  let jugando = false;

  function mostrar(panel) {
    for (const p of [el.seleccion, el.juego, el.resultado]) p.classList.toggle("oculto", p !== panel);
  }

  function empezar(id) {
    const duelo = DUELOS[id];
    const reto = duelo.generar(el.dificultad.value);
    actual = { duelo, reto, inicio: performance.now() };
    el.titulo.textContent = duelo.nombre;
    el.descripcion.textContent = duelo.descripcion;
    duelo.pintar(reto, el.enunciado);
    el.input.value = "";
    el.input.placeholder = duelo.placeholder;
    el.input.inputMode = id === "calculo" ? "numeric" : "text";
    el.aviso.textContent = "";
    mostrar(el.juego);
    jugando = true;
    el.input.disabled = false;
    el.enviar.disabled = false;
    el.input.focus();
    reloj && reloj.parar();
    reloj = temporizador(Number(el.tiempo.value), el.barra, el.num, () => terminar(null));
  }

  function intentar(texto) {
    if (!jugando) return;
    const r = actual.duelo.comprobar(actual.reto, texto);
    // Los errores de formato no gastan el intento; una respuesta completa y mala, sí.
    const formatoMalo = !r.ok && /^(Escribe|La expresión|Falta|Las dos palabras)/.test(r.mensaje);
    if (formatoMalo) {
      el.aviso.textContent = r.mensaje;
      return;
    }
    terminar(r);
  }

  function terminar(r) {
    if (!jugando) return;
    jugando = false;
    reloj && reloj.parar();
    el.num.textContent = r ? "Fin" : "¡Tiempo!";
    el.input.disabled = true;
    el.enviar.disabled = true;
    const segundos = ((performance.now() - actual.inicio) / 1000).toFixed(1);
    const ok = !!(r && r.ok);
    puntuacion.sumar(ok ? 10 : 0, ok);
    const titulo = r ? r.mensaje : "¡Tiempo! No has respondido.";
    el.resultado.innerHTML = `
      <div class="res-cabecera">
        <div class="res-nota ${ok ? "ok" : "mal"}"><b>${ok ? "✓" : "✗"}</b><span>${ok ? segundos + " s" : "fallo"}</span></div>
        <div><h2 class="res-titulo ${ok ? "ok" : "mal"}">${titulo}</h2></div>
      </div>
      <div class="mejores">${actual.duelo.solucion(actual.reto)}</div>
      <div class="fila-botones">
        <button data-accion="otro">Otro igual <kbd>Enter</kbd></button>
        <button data-accion="cambiar" class="secundario">Cambiar de duelo</button>
      </div>`;
    el.resultado.classList.remove("oculto");
    const otro = el.resultado.querySelector('[data-accion="otro"]');
    otro.addEventListener("click", () => empezar(actual.duelo.id));
    el.resultado.querySelector('[data-accion="cambiar"]').addEventListener("click", () => mostrar(el.seleccion));
    otro.focus({ preventScroll: true });
  }

  el.seleccion.querySelectorAll("[data-duelo]").forEach((b) =>
    b.addEventListener("click", () => empezar(b.dataset.duelo)));
  el.form.addEventListener("submit", (e) => {
    e.preventDefault();
    intentar(el.input.value);
  });

  window.QM.duelos = { DUELOS, parejas, evaluar, empezar, intentar, cargarComunes, cargarIndice };
})();
