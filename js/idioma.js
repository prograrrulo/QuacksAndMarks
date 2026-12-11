/* Idioma de la web: castellano, valenciano o gallego.
 * Es el primer script del final de <body>: decide el idioma y escribe las etiquetas <script>
 * del diccionario que toca (cada diccionario pesa varios MB y solo se descarga el elegido).
 * Prioridad: ?lang= en la URL > última elección guardada > idioma del navegador > castellano.
 */
(function () {
  "use strict";

  const IDIOMAS = {
    es: {
      nombre: "Castellano",
      locale: "es",
      // Frecuencia de cada letra en textos en castellano (%). K y W quedan sin fichas.
      frecuencia: {
        a: 12.53, e: 13.68, i: 6.25, o: 8.68, u: 3.93,
        s: 7.98, r: 6.87, n: 6.71, d: 5.86, l: 4.97, c: 4.68, t: 4.63, m: 3.15, p: 2.51, b: 1.42,
        g: 1.01, v: 0.90, y: 0.90, q: 0.88, h: 0.70, f: 0.69, z: 0.52, j: 0.44, "ñ": 0.31, x: 0.22,
        k: 0.02, w: 0.01,
      },
      letraPropia: "ñ", // letra que no se confunde con otra al quitar tildes
      // Variantes con tilde o diéresis que salen debajo de cada vocal en la prueba de letras.
      acentos: { a: "á", e: "é", i: "í", o: "ó", u: "úü" },
      diccionario: (w) => "https://dle.rae.es/" + encodeURIComponent(w),
    },
    va: {
      nombre: "Valencià",
      locale: "ca",
      // Frecuencia en palabras de 4 a 10 letras de subtítulos (FrequencyWords). K y W quedan sin fichas.
      frecuencia: {
        a: 13.90, e: 11.67, i: 7.23, o: 6.25, u: 3.76,
        s: 8.58, r: 8.55, t: 7.59, n: 5.89, l: 4.33, c: 3.70, m: 3.44, p: 3.21, d: 2.51, v: 2.13,
        g: 1.96, b: 1.28, q: 0.95, f: 0.95, x: 0.88, h: 0.52, y: 0.28, j: 0.27, "ç": 0.12, z: 0.04,
        k: 0.01,
      },
      letraPropia: "ç",
      acentos: { a: "à", e: "èé", i: "íï", o: "òó", u: "úü" }, // obertes i tancades
      diccionario: (w) => "https://www.avl.gva.es/lexicval/?paraula=" + encodeURIComponent(w),
    },
    gl: {
      nombre: "Galego",
      locale: "gl",
      // Frecuencia en palabras de 4 a 10 letras de subtítulos (FrequencyWords). Sen J, K, W nin Y.
      frecuencia: {
        a: 13.99, e: 11.15, i: 6.51, o: 10.88, u: 3.51,
        s: 7.91, r: 7.69, n: 5.65, t: 5.30, d: 4.28, c: 4.22, m: 3.71, p: 3.15, l: 3.13, b: 1.51,
        g: 1.35, v: 1.34, f: 1.08, h: 0.96, x: 0.92, q: 0.72, "ñ": 0.63, z: 0.41,
      },
      letraPropia: "ñ",
      acentos: { a: "á", e: "é", i: "íï", o: "ó", u: "úü" },
      diccionario: (w) => "https://academia.gal/dicionario/-/termo/busca/" + encodeURIComponent(w),
    },
  };

  // ---------- Textos ----------
  const TEXTOS = {
    es: {
      titulo: "QuacksAndMarks · Entrena Cifras y Letras",
      sub: "Entrena las pruebas de cifras y letras (reglas RTVE 2024)",
      idioma: "Idioma",
      pestanaLetras: "La palabra más larga",
      pestanaCifras: "La cifra exacta",
      pestanaDuelos: "Duelos",
      pestanaReto: "Reto diario",
      pestanaPartida: "Partida",
      pestanaStats: "Estadísticas",
      volverReto: "Volver al reto",
      tiempo: "Tiempo",
      sinLimite: "Sin límite",
      preguntaVocales: "¿Cuántas vocales quieres en la tirada de 10 letras?",
      vocales: "vocales",
      alAzar: "al azar",
      atajoVocales: "Atajo: pulsa <kbd>3</kbd>–<kbd>6</kbd> en el teclado.",
      escribePalabra: "Escribe tu palabra…",
      pistaTildes: "Debajo de cada vocal tienes sus tildes: las palabras tienen que ir bien acentuadas.",
      tildes: (p, f) => `«${p}» no está bien escrita: se escribe ${f}.`,
      borrarLetra: "Borrar la última letra",
      darPalabra: "Dar palabra",
      cifrasIntro: "Seis números y un objetivo de tres cifras. Suma, resta, multiplica y divide para llegar lo más cerca posible.",
      nuevaTirada: "Nueva tirada",
      cifrasPista: "Cuenta tu número final o, si no usas todos, el más cercano de los que te queden sin usar.<br>" +
        "Atajos: <kbd>+</kbd> <kbd>-</kbd> <kbd>*</kbd> <kbd>/</kbd> operar · <kbd>Retroceso</kbd> deshacer · " +
        "<kbd>Esc</kbd> cancelar · <kbd>Enter</kbd> nueva tirada",
      deshacer: "Deshacer",
      reiniciar: "Reiniciar",
      terminar: "Terminar",
      dificultad: "Dificultad",
      facil: "Fácil",
      normal: "Normal",
      dificil: "Difícil",
      eligeDuelo: "Elige un duelo",
      descDoble: "10 letras, dos palabras que las usan todas.",
      descCalculo: "Una cadena de operaciones para resolver de cabeza.",
      descSprint: "Llega al número exacto con pocos números, sin calculadora.",
      proximamenteDuelos: "Próximamente: duelos con definiciones (3 en 1, Doble sentido, 2 para 2).",
      responder: "Responder",
      pie: 'Proyecto de práctica sin relación con RTVE. Diccionario: es_ES de ' +
        '<a href="https://github.com/sbosio/rla-es" target="_blank" rel="noopener">RLA-ES</a> ' +
        "(aproximación al DLE: puede aceptar o rechazar alguna palabra que el programa no).",

      // comun.js
      jugadas: "Jugadas",
      puntos: "Puntos",
      optimas: "Óptimas",
      aciertos: "Aciertos",
      seg: (n) => n + " s",

      // letras.js
      letrasQueNoTienes: "Estás usando letras que no tienes (o repitiendo alguna).",
      sacandoLetras: "Sacando letras…",
      tiempoAgotado: "¡Tiempo!",
      fin: "Fin",
      sinPalabraTiempo: "¡Tiempo! No has dado ninguna palabra.",
      sinPalabra: "No has dado ninguna palabra.",
      noSeForma: (p) => `«${p}» no se puede formar con estas letras.`,
      menosDe5: (p) => `«${p}» tiene menos de 5 letras.`,
      noEnDiccionario: (p) => `«${p}» no está en el diccionario.`,
      laMasLarga: (p) => `¡${p}! Es la palabra más larga posible.`,
      valida: (p) => `${p}: válida.`,
      nLetras: (n, total) => `${n} letras (${total})`,
      yMas: (n) => `y ${n} más…`,
      ningunaPalabra: "No hay ninguna palabra de 5 o más letras con esta tirada.",
      puntosMin: "puntos",
      maximoPosible: "Máximo posible con estas letras:",
      otraTirada: "Otra tirada",

      // cifras.js
      eligeNumero: "Elige un número",
      ahoraCuenta: "Ahora cuenta:",
      exactoMin: "¡exacto!",
      aDistancia: (d) => "a " + d,
      divisionExacta: "La división tiene que ser exacta.",
      resultadoPositivo: "El resultado tiene que ser un número positivo.",
      primeroNumero: "Primero elige un número.",
      exacto: (n) => "¡Exacto! " + n,
      loMasCerca: (n, d) => `${n}: a ${d}. ¡Es lo más cerca que se puede llegar!`,
      teHasQuedado: (n, d) => `Te has quedado en ${n}, a ${d} del objetivo.`,
      tusOperaciones: "Tus operaciones",
      ningunaOperacion: "No has hecho ninguna operación.",
      solucionExacta: (n) => `Solución exacta (${n} operaciones)`,
      noExacto: (v, d) => `No se puede llegar exacto. Lo más cerca: ${v} (a ${d})`,
      yaEstaba: (v) => `${v} (ya estaba entre los números)`,
      objetivo: "Objetivo:",

      // duelos.js
      doble: "Doble palabra",
      dobleDesc: "Con estas 10 letras se pueden formar dos palabras usando todas. Encuéntralas.",
      doblePlaceholder: "palabra1 palabra2",
      pistaDoble: (a, b) => `Pista: una palabra de <b>${a}</b> letras y otra de <b>${b}</b>.`,
      dosPalabras: "Escribe dos palabras separadas por un espacio.",
      todasLasLetras: "Las dos palabras tienen que usar exactamente las 10 letras.",
      noEstanEnDiccionario: (lista) => `«${lista}» no está en el diccionario.`,
      soluciones: (n) => `Soluciones (${n})`,
      calculo: "Cálculo",
      calculoDesc: "Resuelve la cadena de cabeza, paso a paso: cada operación se aplica al resultado anterior.",
      resultadoPlaceholder: "Resultado",
      escribeNumero: "Escribe un número.",
      correcto: (n) => `${n}. ¡Correcto!`,
      incorrecto: (n) => `${n} no es correcto.`,
      resultado: (n) => `Resultado: ${n}`,
      sprint: "Sprint numérico",
      sprintDesc: "Llega al número exacto con estos números (cada uno una vez como mucho). Escribe la operación.",
      sprintPlaceholder: "Ej.: (7 + 3) × 25 − 4",
      faltaParentesis: "Falta cerrar un paréntesis.",
      malEscrita: "La expresión no está bien escrita.",
      divisionesExactas: "Las divisiones tienen que ser exactas.",
      numeroNoDisponible: (n) => `Has usado ${n}, que no está entre los números (o lo has repetido).`,
      exactoSprint: (t, n) => `${t} = ${n}. ¡Exacto!`,
      noEs: (t, v, n) => `${t} = ${v}, no ${n}.`,
      unaSolucion: (n) => `Una solución (${n} operaciones)`,
      noRespondido: "¡Tiempo! No has respondido.",
      fallo: "fallo",
      otroIgual: "Otro igual",
      cambiarDuelo: "Cambiar de duelo",
      noSePudoGenerar: "No se pudo generar el duelo",
    },

    va: {
      titulo: "QuacksAndMarks · Entrena Xifres i Lletres",
      sub: "Entrena les proves de xifres i lletres (regles RTVE 2024)",
      idioma: "Idioma",
      pestanaLetras: "La paraula més llarga",
      pestanaCifras: "La xifra exacta",
      pestanaDuelos: "Duels",
      pestanaReto: "Repte diari",
      pestanaPartida: "Partida",
      pestanaStats: "Estadístiques",
      volverReto: "Torna al repte",
      tiempo: "Temps",
      sinLimite: "Sense límit",
      preguntaVocales: "Quantes vocals vols en la tirada de 10 lletres?",
      vocales: "vocals",
      alAzar: "a l'atzar",
      atajoVocales: "Drecera: prem <kbd>3</kbd>–<kbd>6</kbd> en el teclat.",
      escribePalabra: "Escriu la teua paraula…",
      pistaTildes: "Davall de cada vocal tens els seus accents (oberts i tancats): les paraules han d'anar ben accentuades.",
      tildes: (p, f) => `«${p}» no està ben escrita: s'escriu ${f}.`,
      borrarLetra: "Esborra l'última lletra",
      darPalabra: "Dona la paraula",
      cifrasIntro: "Sis números i un objectiu de tres xifres. Suma, resta, multiplica i dividix per a arribar tan a prop com siga possible.",
      nuevaTirada: "Nova tirada",
      cifrasPista: "Compta el teu número final o, si no els uses tots, el més pròxim dels que et queden sense usar.<br>" +
        "Dreceres: <kbd>+</kbd> <kbd>-</kbd> <kbd>*</kbd> <kbd>/</kbd> operar · <kbd>Retrocés</kbd> desfer · " +
        "<kbd>Esc</kbd> cancel·lar · <kbd>Enter</kbd> nova tirada",
      deshacer: "Desfés",
      reiniciar: "Reinicia",
      terminar: "Acaba",
      dificultad: "Dificultat",
      facil: "Fàcil",
      normal: "Normal",
      dificil: "Difícil",
      eligeDuelo: "Tria un duel",
      descDoble: "10 lletres, dues paraules que les usen totes.",
      descCalculo: "Una cadena d'operacions per a resoldre de cap.",
      descSprint: "Arriba al número exacte amb pocs números, sense calculadora.",
      proximamenteDuelos: "Pròximament: duels amb definicions (3 en 1, Doble sentit, 2 per a 2).",
      responder: "Respon",
      pie: "Projecte de pràctica sense relació amb RTVE. Diccionari: ca-valencia de " +
        '<a href="https://github.com/LibreOffice/dictionaries/tree/master/ca" target="_blank" rel="noopener">Softcatalà</a> ' +
        "(aproximació al DNV de l'AVL: pot acceptar o rebutjar alguna paraula que el programa no).",

      jugadas: "Partides",
      puntos: "Punts",
      optimas: "Òptimes",
      aciertos: "Encerts",
      seg: (n) => n + " s",

      letrasQueNoTienes: "Estàs usant lletres que no tens (o en repetixes alguna).",
      sacandoLetras: "Traient lletres…",
      tiempoAgotado: "Temps!",
      fin: "Fi",
      sinPalabraTiempo: "Temps! No has donat cap paraula.",
      sinPalabra: "No has donat cap paraula.",
      noSeForma: (p) => `«${p}» no es pot formar amb estes lletres.`,
      menosDe5: (p) => `«${p}» té menys de 5 lletres.`,
      noEnDiccionario: (p) => `«${p}» no està en el diccionari.`,
      laMasLarga: (p) => `${p}! És la paraula més llarga possible.`,
      valida: (p) => `${p}: vàlida.`,
      nLetras: (n, total) => `${n} lletres (${total})`,
      yMas: (n) => `i ${n} més…`,
      ningunaPalabra: "No hi ha cap paraula de 5 lletres o més amb esta tirada.",
      puntosMin: "punts",
      maximoPosible: "Màxim possible amb estes lletres:",
      otraTirada: "Una altra tirada",

      eligeNumero: "Tria un número",
      ahoraCuenta: "Ara compta:",
      exactoMin: "exacte!",
      aDistancia: (d) => "a " + d,
      divisionExacta: "La divisió ha de ser exacta.",
      resultadoPositivo: "El resultat ha de ser un número positiu.",
      primeroNumero: "Primer tria un número.",
      exacto: (n) => "Exacte! " + n,
      loMasCerca: (n, d) => `${n}: a ${d}. És el més a prop que es pot arribar!`,
      teHasQuedado: (n, d) => `T'has quedat en ${n}, a ${d} de l'objectiu.`,
      tusOperaciones: "Les teues operacions",
      ningunaOperacion: "No has fet cap operació.",
      solucionExacta: (n) => `Solució exacta (${n} operacions)`,
      noExacto: (v, d) => `No es pot arribar exacte. El més a prop: ${v} (a ${d})`,
      yaEstaba: (v) => `${v} (ja estava entre els números)`,
      objetivo: "Objectiu:",

      doble: "Doble paraula",
      dobleDesc: "Amb estes 10 lletres es poden formar dues paraules usant-les totes. Troba-les.",
      doblePlaceholder: "paraula1 paraula2",
      pistaDoble: (a, b) => `Pista: una paraula de <b>${a}</b> lletres i una altra de <b>${b}</b>.`,
      dosPalabras: "Escriu dues paraules separades per un espai.",
      todasLasLetras: "Les dues paraules han d'usar exactament les 10 lletres.",
      noEstanEnDiccionario: (lista) => `«${lista}» no està en el diccionari.`,
      soluciones: (n) => `Solucions (${n})`,
      calculo: "Càlcul",
      calculoDesc: "Resol la cadena de cap, pas a pas: cada operació s'aplica al resultat anterior.",
      resultadoPlaceholder: "Resultat",
      escribeNumero: "Escriu un número.",
      correcto: (n) => `${n}. Correcte!`,
      incorrecto: (n) => `${n} no és correcte.`,
      resultado: (n) => `Resultat: ${n}`,
      sprint: "Esprint numèric",
      sprintDesc: "Arriba al número exacte amb estos números (cada un una vegada com a màxim). Escriu l'operació.",
      sprintPlaceholder: "Ex.: (7 + 3) × 25 − 4",
      faltaParentesis: "Falta tancar un parèntesi.",
      malEscrita: "L'expressió no està ben escrita.",
      divisionesExactas: "Les divisions han de ser exactes.",
      numeroNoDisponible: (n) => `Has usat ${n}, que no està entre els números (o l'has repetit).`,
      exactoSprint: (t, n) => `${t} = ${n}. Exacte!`,
      noEs: (t, v, n) => `${t} = ${v}, no ${n}.`,
      unaSolucion: (n) => `Una solució (${n} operacions)`,
      noRespondido: "Temps! No has respost.",
      fallo: "error",
      otroIgual: "Un altre igual",
      cambiarDuelo: "Canvia de duel",
      noSePudoGenerar: "No s'ha pogut generar el duel",
    },

    gl: {
      titulo: "QuacksAndMarks · Adestra Cifras e Letras",
      sub: "Adestra as probas de cifras e letras (regras RTVE 2024)",
      idioma: "Idioma",
      pestanaLetras: "A palabra máis longa",
      pestanaCifras: "A cifra exacta",
      pestanaDuelos: "Duelos",
      pestanaReto: "Reto diario",
      pestanaPartida: "Partida",
      pestanaStats: "Estatísticas",
      volverReto: "Volver ao reto",
      tiempo: "Tempo",
      sinLimite: "Sen límite",
      preguntaVocales: "Cantas vogais queres na tirada de 10 letras?",
      vocales: "vogais",
      alAzar: "ao chou",
      atajoVocales: "Atallo: preme <kbd>3</kbd>–<kbd>6</kbd> no teclado.",
      escribePalabra: "Escribe a túa palabra…",
      pistaTildes: "Debaixo de cada vogal tes os seus acentos: as palabras teñen que ir ben acentuadas.",
      tildes: (p, f) => `«${p}» non está ben escrita: escríbese ${f}.`,
      borrarLetra: "Borrar a última letra",
      darPalabra: "Dar palabra",
      cifrasIntro: "Seis números e un obxectivo de tres cifras. Suma, resta, multiplica e divide para chegar o máis preto posible.",
      nuevaTirada: "Nova tirada",
      cifrasPista: "Conta o teu número final ou, se non os usas todos, o máis próximo dos que che queden sen usar.<br>" +
        "Atallos: <kbd>+</kbd> <kbd>-</kbd> <kbd>*</kbd> <kbd>/</kbd> operar · <kbd>Retroceso</kbd> desfacer · " +
        "<kbd>Esc</kbd> cancelar · <kbd>Enter</kbd> nova tirada",
      deshacer: "Desfacer",
      reiniciar: "Reiniciar",
      terminar: "Rematar",
      dificultad: "Dificultade",
      facil: "Fácil",
      normal: "Normal",
      dificil: "Difícil",
      eligeDuelo: "Escolle un duelo",
      descDoble: "10 letras, dúas palabras que as usan todas.",
      descCalculo: "Unha cadea de operacións para resolver de cabeza.",
      descSprint: "Chega ao número exacto con poucos números, sen calculadora.",
      proximamenteDuelos: "Proximamente: duelos con definicións (3 en 1, Dobre sentido, 2 para 2).",
      responder: "Responder",
      pie: "Proxecto de práctica sen relación con RTVE. Dicionario: gl_ES de " +
        '<a href="https://github.com/LibreOffice/dictionaries/tree/master/gl" target="_blank" rel="noopener">Hunspell-gl</a> ' +
        "(aproximación ao dicionario da RAG: pode aceptar ou rexeitar algunha palabra que o programa non).",

      jugadas: "Partidas",
      puntos: "Puntos",
      optimas: "Óptimas",
      aciertos: "Acertos",
      seg: (n) => n + " s",

      letrasQueNoTienes: "Estás usando letras que non tes (ou repetindo algunha).",
      sacandoLetras: "Sacando letras…",
      tiempoAgotado: "Tempo!",
      fin: "Fin",
      sinPalabraTiempo: "Tempo! Non deches ningunha palabra.",
      sinPalabra: "Non deches ningunha palabra.",
      noSeForma: (p) => `«${p}» non se pode formar con estas letras.`,
      menosDe5: (p) => `«${p}» ten menos de 5 letras.`,
      noEnDiccionario: (p) => `«${p}» non está no dicionario.`,
      laMasLarga: (p) => `${p}! É a palabra máis longa posible.`,
      valida: (p) => `${p}: válida.`,
      nLetras: (n, total) => `${n} letras (${total})`,
      yMas: (n) => `e ${n} máis…`,
      ningunaPalabra: "Non hai ningunha palabra de 5 letras ou máis con esta tirada.",
      puntosMin: "puntos",
      maximoPosible: "Máximo posible con estas letras:",
      otraTirada: "Outra tirada",

      eligeNumero: "Escolle un número",
      ahoraCuenta: "Agora conta:",
      exactoMin: "exacto!",
      aDistancia: (d) => "a " + d,
      divisionExacta: "A división ten que ser exacta.",
      resultadoPositivo: "O resultado ten que ser un número positivo.",
      primeroNumero: "Primeiro escolle un número.",
      exacto: (n) => "Exacto! " + n,
      loMasCerca: (n, d) => `${n}: a ${d}. É o máis preto que se pode chegar!`,
      teHasQuedado: (n, d) => `Quedaches en ${n}, a ${d} do obxectivo.`,
      tusOperaciones: "As túas operacións",
      ningunaOperacion: "Non fixeches ningunha operación.",
      solucionExacta: (n) => `Solución exacta (${n} operacións)`,
      noExacto: (v, d) => `Non se pode chegar exacto. O máis preto: ${v} (a ${d})`,
      yaEstaba: (v) => `${v} (xa estaba entre os números)`,
      objetivo: "Obxectivo:",

      doble: "Dobre palabra",
      dobleDesc: "Con estas 10 letras pódense formar dúas palabras usándoas todas. Atópaas.",
      doblePlaceholder: "palabra1 palabra2",
      pistaDoble: (a, b) => `Pista: unha palabra de <b>${a}</b> letras e outra de <b>${b}</b>.`,
      dosPalabras: "Escribe dúas palabras separadas por un espazo.",
      todasLasLetras: "As dúas palabras teñen que usar exactamente as 10 letras.",
      noEstanEnDiccionario: (lista) => `«${lista}» non está no dicionario.`,
      soluciones: (n) => `Solucións (${n})`,
      calculo: "Cálculo",
      calculoDesc: "Resolve a cadea de cabeza, paso a paso: cada operación aplícase ao resultado anterior.",
      resultadoPlaceholder: "Resultado",
      escribeNumero: "Escribe un número.",
      correcto: (n) => `${n}. Correcto!`,
      incorrecto: (n) => `${n} non é correcto.`,
      resultado: (n) => `Resultado: ${n}`,
      sprint: "Sprint numérico",
      sprintDesc: "Chega ao número exacto con estes números (cada un unha vez como moito). Escribe a operación.",
      sprintPlaceholder: "Ex.: (7 + 3) × 25 − 4",
      faltaParentesis: "Falta pechar un paréntese.",
      malEscrita: "A expresión non está ben escrita.",
      divisionesExactas: "As divisións teñen que ser exactas.",
      numeroNoDisponible: (n) => `Usaches ${n}, que non está entre os números (ou repetíchelo).`,
      exactoSprint: (t, n) => `${t} = ${n}. Exacto!`,
      noEs: (t, v, n) => `${t} = ${v}, non ${n}.`,
      unaSolucion: (n) => `Unha solución (${n} operacións)`,
      noRespondido: "Tempo! Non respondiches.",
      fallo: "fallo",
      otroIgual: "Outro igual",
      cambiarDuelo: "Cambiar de duelo",
      noSePudoGenerar: "Non se puido xerar o duelo",
    },
  };

  // ---------- Elección del idioma ----------
  function detectar() {
    const deUrl = new URLSearchParams(location.search).get("lang");
    if (deUrl && IDIOMAS[deUrl]) return deUrl;
    let guardado = null;
    try { guardado = localStorage.getItem("qm-idioma"); } catch (e) { /* sin almacenamiento */ }
    if (guardado && IDIOMAS[guardado]) return guardado;
    const nav = (navigator.language || "").toLowerCase();
    if (nav.startsWith("gl")) return "gl";
    if (nav.startsWith("ca") || nav.startsWith("va")) return "va";
    return "es";
  }

  const lang = detectar();
  try { localStorage.setItem("qm-idioma", lang); } catch (e) { /* sin almacenamiento */ }
  document.documentElement.lang = lang === "va" ? "ca-ES-valencia" : lang;

  const textos = TEXTOS[lang];
  function t(clave, ...args) {
    const v = textos[clave] ?? TEXTOS.es[clave] ?? clave;
    return typeof v === "function" ? v(...args) : v;
  }

  /** Traduce los elementos con data-i18n (texto), data-i18n-html, data-i18n-placeholder y data-i18n-title. */
  function traducirPagina() {
    document.title = t("titulo");
    document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((e) => { e.placeholder = t(e.dataset.i18nPlaceholder); });
    document.querySelectorAll("[data-i18n-title]").forEach((e) => { e.title = t(e.dataset.i18nTitle); });

    const selector = document.getElementById("idioma");
    if (selector) {
      selector.innerHTML = Object.entries(IDIOMAS)
        .map(([k, v]) => `<option value="${k}"${k === lang ? " selected" : ""}>${v.nombre}</option>`).join("");
      selector.addEventListener("change", () => {
        try { localStorage.setItem("qm-idioma", selector.value); } catch (e) { /* sin almacenamiento */ }
        const url = new URL(location.href);
        url.searchParams.set("lang", selector.value);
        location.href = url.toString();
      });
    }
  }

  /** Añade textos de otro módulo: { es: {...}, va: {...}, gl: {...} }. */
  function anadirTextos(nuevos) {
    for (const l in nuevos) Object.assign(TEXTOS[l], nuevos[l]);
  }

  window.QM_IDIOMA = { lang, config: IDIOMAS[lang], t, traducirPagina, anadirTextos };

  // Diccionario del idioma elegido (se carga de forma síncrona, como antes).
  document.write(`<script src="data/${lang}/palabras.js"><\/script>`);
  document.write(`<script src="data/${lang}/comunes.js"><\/script>`);
})();
