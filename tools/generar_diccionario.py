"""Genera data/es/palabras.js a partir del diccionario Hunspell es_ES (proyecto RLA-ES / LibreOffice).

Uso:
    python tools/generar_diccionario.py es_ES.aff es_ES.dic data/es/palabras.js [es_50k.txt data/es/comunes.js]

Opcionalmente, con una lista de frecuencias (FrequencyWords, CC-BY-SA 4.0:
https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/es/es_50k.txt)
genera también data/es/comunes.js: las palabras más usadas que están en el diccionario,
ordenadas de más a menos frecuente. Se usan para los duelos y, más adelante, para los rivales.

Descarga de los ficheros fuente:
    https://raw.githubusercontent.com/LibreOffice/dictionaries/master/es/es_ES.aff
    https://raw.githubusercontent.com/LibreOffice/dictionaries/master/es/es_ES.dic

Qué formas se generan (para parecerse a las reglas de la prueba de letras de RTVE, 2024+):
  * Plurales, femeninos y todas las conjugaciones verbales.
  * Terminaciones reflexivas de verbos pronominales (arrepentirme, arrepintiéndose...).
  * NO se generan derivados "productivos" que no suelen estar en el DLE
    (-ísimo, -mente, -ción, -azo, diminutivos...) ni pronombres de objeto (cantarlo, dámelo).
  * NO se aplican prefijos (anti-, re-, ...).
  * Se descartan nombres propios y siglas (entradas que empiezan por mayúscula).
  * Solo palabras de 4 a 10 letras (sin contar tildes), alfabeto a-z + ñ.

Formato de salida: una línea por palabra, "normalizada" (sin tildes ni diéresis)
y, si la forma escrita es distinta, "normalizada|escrita".
"""
import collections
import re
import sys
import unicodedata

# Flags de sufijo que se conservan (inflexión + reflexivos). El resto son derivativos o clíticos.
KEEP = set("SGREIXD") | set("ñòóôõöøùú")


def cargar_sufijos(ruta_aff):
    sfx = collections.defaultdict(list)
    for line in open(ruta_aff, encoding="utf-8"):
        p = line.split()
        if len(p) >= 5 and p[0] == "SFX":
            flag, strip, add, cond = p[1], p[2], p[3], p[4]
            cont = ""
            if "/" in add:
                add, cont = add.split("/", 1)
            strip = "" if strip == "0" else strip
            add = "" if add == "0" else add
            sfx[flag].append((strip, add, cont, re.compile("(?:" + cond + ")$")))
    return sfx


def expandir(sfx, palabra, flags, nivel=0):
    yield palabra
    if nivel > 1:
        return
    for f in flags:
        if f not in KEEP:
            continue
        for strip, add, cont, cond in sfx.get(f, ()):
            if cond.search(palabra) and palabra.endswith(strip):
                nueva = palabra[: len(palabra) - len(strip)] + add
                yield from expandir(sfx, nueva, list(cont), nivel + 1)


def normalizar(w):
    w = w.replace("ñ", "\0")
    w = "".join(c for c in unicodedata.normalize("NFD", w) if unicodedata.category(c) != "Mn")
    return w.replace("\0", "ñ")


MAX_COMUNES = 20000


def generar_comunes(formas, ruta_frec, salida):
    escritas = set(formas)
    vistas, comunes = set(), []
    for linea in open(ruta_frec, encoding="utf-8"):
        partes = linea.split()
        if not partes:
            continue
        w = partes[0]
        if w in escritas:
            n = normalizar(w)
            if n not in vistas:
                vistas.add(n)
                comunes.append(n)
        if len(comunes) >= MAX_COMUNES:
            break
    with open(salida, "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generado por tools/generar_diccionario.py. Palabras del diccionario ordenadas por frecuencia de uso\n")
        f.write("// según FrequencyWords (https://github.com/hermitdave/FrequencyWords), CC-BY-SA 4.0.\n")
        f.write("window.COMUNES_RAW = `")
        f.write("\n".join(comunes))
        f.write("`;\n")
    print(len(comunes), "palabras comunes")


def main(ruta_aff, ruta_dic, salida, ruta_frec=None, salida_comunes=None):
    sfx = cargar_sufijos(ruta_aff)
    formas = set()
    lineas = open(ruta_dic, encoding="utf-8").read().split("\n")[1:]
    for linea in lineas:
        linea = linea.strip()
        if not linea:
            continue
        w, _, fl = linea.partition("/")
        fl = fl.split()[0] if fl else ""
        if not w or not w[0].islower():
            continue
        for x in expandir(sfx, w, list(fl)):
            if re.fullmatch("[a-zñ]{4,10}", normalizar(x)):
                formas.add(x)

    entradas = sorted(formas, key=lambda x: (normalizar(x), x))
    out = []
    for w in entradas:
        n = normalizar(w)
        out.append(n if n == w else n + "|" + w)

    with open(salida, "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generado por tools/generar_diccionario.py a partir del diccionario es_ES de RLA-ES\n")
        f.write("// (https://github.com/sbosio/rla-es), licencia GPLv3 / LGPLv3 / MPL 1.1.\n")
        f.write("window.PALABRAS_RAW = `")
        f.write("\n".join(out))
        f.write("`;\n")
    print(len(out), "palabras")
    if ruta_frec and salida_comunes:
        generar_comunes(formas, ruta_frec, salida_comunes)


if __name__ == "__main__":
    main(*sys.argv[1:6])
