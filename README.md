# QuacksAndMarks

Web para entrenar las pruebas del concurso *Cifras y Letras* con las reglas de la versión de RTVE (La 2, desde 2024).
Es una web estática: abre `index.html` en el navegador (también funciona con doble clic) o publícala con GitHub Pages.

## Idiomas
La web está en **castellano**, **valenciano** y **gallego**. Se cambia con el selector de arriba a la derecha;
la elección se guarda en el navegador y también se puede enlazar directamente con `?lang=es`, `?lang=va` o `?lang=gl`.
Si no hay nada elegido, se usa el idioma del navegador.

Cada idioma tiene su propio diccionario, su lista de palabras comunes (para los duelos), su bolsa de letras
y su marcador. La prueba de cifras es igual en los tres.

| | Castellano | Valenciano | Gallego |
|---|---|---|---|
| Letras de la bolsa | a–z + ñ (sin K ni W) | a–z + ç (sin K, W ni Z, casi inexistentes) | a–z + ñ (sin J, K, W ni Y) |
| Diccionario | es_ES de RLA-ES (≈ DLE) | ca-valencia de Softcatalà (≈ DNV de l'AVL) | gl_ES de LibreOffice (≈ dicionario da RAG) |
| Enlace de las soluciones | dle.rae.es | avl.gva.es/lexicval | academia.gal |

Variantes de cada vocal en la prueba de letras:

| | Castellano | Valenciano | Gallego |
|---|---|---|---|
| A | á | à | á |
| E | é | è é | é |
| I | í | í ï | í ï |
| O | ó | ò ó | ó |
| U | ú ü | ú ü | ú ü |

Una ficha acentuada gasta la misma letra que la vocal sin acento. En la prueba de letras las tildes cuentan;
el punto volado de la ela geminada no hace falta (*col·legi* se puede escribir `collegi`). En los duelos se
siguen ignorando las tildes. La ñ y la ç son letras propias.

## Pruebas disponibles

### La palabra más larga
- Eliges cuántas vocales quieres (3 a 6) y salen 10 letras, una a una y en orden aleatorio.
- Cada letra sale de una bolsa con fichas proporcionales a su frecuencia en el idioma elegido (la E y la A son las más comunes; en castellano K y W no salen).
- 30 segundos (configurable) para escribir la palabra más larga.
- Valen palabras de 5 letras o más: plurales, femeninos y formas verbales conjugadas. No valen nombres propios.
- **Tildes:** debajo de cada vocal salen sus variantes con tilde o diéresis (en valenciano, abiertas y cerradas).
  La palabra tiene que ir bien acentuada: *cancion* no vale, *canción* sí (0 puntos y se muestra cómo se escribe).
- 1 punto por letra. Al terminar se muestran las mejores palabras posibles, con enlace al DLE.

### La cifra exacta
- 6 números (de 1 a 10, dos de cada, más 25, 50, 75 y 100) y un objetivo de 101 a 999.
- 40 segundos (configurable). Se opera pulsando número → operación → número; cada resultado pasa a ser una ficha nueva.
- Solo resultados enteros positivos y divisiones exactas.
- Cuenta tu número final o, si no usas todos, el más cercano de las fichas que te queden sin usar (los resultados intermedios ya gastados no cuentan).
- 10 puntos por el exacto; 7 si te quedas a la mínima distancia posible. Al terminar se muestra la solución más corta.
- Atajos de teclado: `+ - * /` (o `x`) para operar, `Retroceso` deshace, `Esc` cancela la selección.

### Duelos (generados automáticamente) — ocultos de momento
> Están programados y probados, pero **no se muestran en la web por ahora**.
> Para activarlos, descomenta el botón de la pestaña «Duelos» en `index.html`.

- **Doble palabra**: 10 letras que forman dos palabras usando todas. Con pista de longitudes; se acepta cualquier pareja válida.
- **Cálculo**: cadena de operaciones para resolver de cabeza, paso a paso.
- **Sprint numérico**: llegar a un número exacto con 3-5 números escribiendo la operación, p. ej. `(7 + 3) × 25 − 4`.
- 30 segundos y tres dificultades. Una respuesta mal escrita no cuenta como intento; una respuesta incorrecta, sí.

### Cuenta obligatoria
Para usar la web hay que iniciar sesión (Google o correo y contraseña) y elegir un nombre de usuario.
Todas las tiradas de letras y cifras (libres, del reto diario y de las partidas) se guardan en tu cuenta.

### Estadísticas
Pestaña con tus números: tiradas, media de letras, % de veces que encuentras la palabra más larga posible,
gráfico de palabras por número de letras, tus palabras más largas, % de cifras exactas y distancia media,
partidas ganadas/perdidas/empatadas (y las últimas) y días de reto diario.

### Partida contra un amigo (en directo)
- En la pestaña **Partida** está la lista de amigos (añadir por @usuario, aceptar, quitar) y un botón **Retar**.
- Al aceptar el reto empiezan **10 rondas alternas, como en el programa: letras, cifras, letras…** (5 y 5).
- En las de letras **eligen las vocales por turnos** (empieza quien reta; si no elige en 20 s, salen 4 o 5 al azar).
- Los dos juegan **a la vez la misma tirada** (30 s letras, 40 s cifras) y después se ven las dos respuestas.
- Puntos como en el programa: en letras, la palabra más larga se lleva tantos puntos como letras (si empatan, los
  dos); en cifras, el exacto 10 y, si nadie lo es, el más cercano 7.
- La partida se juega en el idioma de quien reta; quien acepta cambia de idioma automáticamente.
- Si alguien abandona, gana el otro. La invitación caduca a los 3 minutos.

### Reto diario (con cuenta)
- Se entra con Google o con correo y contraseña, y se elige un nombre de usuario.
- Los amigos se añaden por su nombre de usuario; la otra persona acepta la solicitud.
- Cada día (hora de Madrid) todo el mundo juega la **misma tirada** de letras (según el idioma) y la misma de
  cifras, con el tiempo de la tele (30 s y 40 s). Cada prueba se juega **una sola vez**: si se empieza y no se
  termina, cuenta 0.
- Clasificación del día y de la semana (de lunes a domingo) entre tú y tus amigos: letras del idioma elegido + cifras.
  Las palabras y números de los demás se ven cuando ya has jugado esa prueba.
- Los puntos los calcula el navegador; el servidor solo comprueba que estén en el rango posible, que se juegue
  una vez y que se termine en menos de 5 minutos. Es para jugar entre amigos, no a prueba de trampas.

## Supabase (cuentas y reto diario)
Usa el proyecto de Supabase de Patagenda. Las tablas y funciones llevan el prefijo `qm_` y no tocan nada de Patagenda.
La dirección y la clave publicable están al principio de `js/cuenta.js`.

1. **SQL:** pega `supabase/quacksandmarks.sql` en *SQL Editor* y ejecútalo; después haz lo mismo con
   `supabase/quacksandmarks-2-partidas.sql` (historial, estadísticas y partidas). Se pueden repetir sin perder datos.
2. **Direcciones:** en *Authentication → URL Configuration* añade `https://prograrrulo.github.io/QuacksAndMarks/`
   a *Redirect URLs*. Sin esto, los enlaces de los correos y la vuelta de Google no llevan a la web.
3. **Confirmación por correo:** el correo que manda Supabase sin configurar nada solo llega a los miembros del
   proyecto y a pocos correos por hora. Lo más sencillo es desactivar *Authentication → Sign In / Providers →
   Email → Confirm email*: así la cuenta funciona al momento. Para que lleguen los correos de recuperar la
   contraseña a cualquiera hay que configurar un SMTP propio (*Authentication → Emails → SMTP Settings*).
4. **Google:** en [Google Cloud Console](https://console.cloud.google.com/) crea un *ID de cliente de OAuth*
   (tipo *Aplicación web*) con el URI de redirección `https://zhycdwcmvgfgxpyctlxj.supabase.co/auth/v1/callback`,
   y pega el ID y el secreto en *Authentication → Sign In / Providers → Google*. El botón de Google aparece
   solo en la web cuando está activado.

## Estructura

```
index.html            página
css/styles.css        estilos
js/idioma.js          idioma elegido, textos traducidos y carga del diccionario que toca
js/comun.js           pestañas, temporizador, marcador
js/letras.js          prueba de letras (tirada, validación y solucionador)
js/cifras.js          prueba de cifras (calculadora y solucionador exhaustivo)
js/duelos.js          duelos automáticos (doble palabra, cálculo, sprint numérico)
js/cuenta.js          acceso obligatorio, cuenta y reto diario (Supabase)
js/partida.js         amigos y partida en directo contra un amigo
js/stats.js           estadísticas
supabase/quacksandmarks.sql             tablas y funciones de Supabase: cuentas, amigos y reto diario
supabase/quacksandmarks-2-partidas.sql  historial de jugadas, estadísticas y partidas en directo
data/es/palabras.js   castellano: lista de ~343.000 formas de 4 a 10 letras (generada)
data/es/comunes.js    castellano: 20.000 palabras más frecuentes que están en el diccionario (generada)
data/va/…, data/gl/…  lo mismo en valenciano (~440.000 formas) y gallego (~247.000 formas)
tools/generar_diccionario.py        script que genera data/es
tools/generar_diccionario_gl_va.py  script que genera data/va y data/gl
```

## Diccionario

`data/es/palabras.js` se genera a partir del diccionario Hunspell `es_ES` del proyecto
[RLA-ES](https://github.com/sbosio/rla-es) (el que usa LibreOffice), con licencia GPLv3 / LGPLv3 / MPL 1.1.
Es una aproximación al DLE de la RAE: puede aceptar o rechazar alguna palabra que el programa no.
`data/es/comunes.js` ordena las palabras por frecuencia de uso según
[FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC-BY-SA 4.0).
Las instrucciones para regenerarlo están en la cabecera de `tools/generar_diccionario.py`.

El valenciano sale del diccionario `ca-valencia` de [Softcatalà](https://github.com/Softcatala/catalan-dict-tools)
que distribuye LibreOffice (GPLv2 / LGPLv2.1) y el gallego del diccionario `gl_ES` de LibreOffice (GPLv3).
Igual que en castellano, se incluyen plurales, femeninos y conjugaciones, pero no los pronombres pegados al verbo
(*cantalo*, *cantar-lo*) ni los adverbios en *-mente*. Las palabras comunes y la frecuencia de las letras salen de
FrequencyWords (listas `ca` y `gl`). Las instrucciones están en la cabecera de `tools/generar_diccionario_gl_va.py`.

## Próximamente
- Mostrar los duelos y añadir los de definiciones (3 en 1, Doble sentido, 2 para 2).
- Simulación completa del programa (llave, 10 pruebas, duelos, final) con rivales de distintas dificultades.
