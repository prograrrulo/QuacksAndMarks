# QuacksAndMarks

Web para entrenar las pruebas del concurso *Cifras y Letras* con las reglas de la versión de RTVE (La 2, desde 2024).
Es una web estática: abre `index.html` en el navegador (también funciona con doble clic) o publícala con GitHub Pages.

## Pruebas disponibles

### La palabra más larga
- Eliges cuántas vocales quieres (3 a 6) y salen 10 letras, una a una y en orden aleatorio.
- Cada letra sale de una bolsa con fichas proporcionales a su frecuencia en castellano (la E y la A son las más comunes; K y W no salen).
- 30 segundos (configurable) para escribir la palabra más larga.
- Valen palabras de 5 letras o más: plurales, femeninos y formas verbales conjugadas. No valen nombres propios.
- 1 punto por letra. Al terminar se muestran las mejores palabras posibles, con enlace al DLE.

### La cifra exacta
- 6 números (de 1 a 10, dos de cada, más 25, 50, 75 y 100) y un objetivo de 101 a 999.
- 40 segundos (configurable). Se opera pulsando número → operación → número; cada resultado pasa a ser una ficha nueva.
- Solo resultados enteros positivos y divisiones exactas.
- Cuenta tu número final o, si no usas todos, el más cercano de las fichas que te queden sin usar (los resultados intermedios ya gastados no cuentan).
- 10 puntos por el exacto; 7 si te quedas a la mínima distancia posible. Al terminar se muestra la solución más corta.
- Atajos de teclado: `+ - * /` (o `x`) para operar, `Retroceso` deshace, `Esc` cancela la selección.

## Estructura

```
index.html            página
css/styles.css        estilos
js/comun.js           pestañas, temporizador, marcador
js/letras.js          prueba de letras (tirada, validación y solucionador)
js/cifras.js          prueba de cifras (calculadora y solucionador exhaustivo)
data/palabras.js      lista de ~340.000 formas de 5 a 10 letras (generada)
tools/generar_diccionario.py   script que genera data/palabras.js
```

## Diccionario

`data/palabras.js` se genera a partir del diccionario Hunspell `es_ES` del proyecto
[RLA-ES](https://github.com/sbosio/rla-es) (el que usa LibreOffice), con licencia GPLv3 / LGPLv3 / MPL 1.1.
Es una aproximación al DLE de la RAE: puede aceptar o rechazar alguna palabra que el programa no.
Las instrucciones para regenerarlo están en la cabecera de `tools/generar_diccionario.py`.

## Próximamente
- Simulación completa del programa (llave, 10 pruebas, duelos, final) con rivales de distintas dificultades.
