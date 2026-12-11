"""Genera los diccionarios de gallego y valenciano (data/gl y data/va) a partir de Hunspell.

Uso:
    python tools/generar_diccionario_gl_va.py gl gl_ES.aff gl_ES.dic gl_50k.txt data/gl
    python tools/generar_diccionario_gl_va.py va ca-valencia.aff ca-valencia.dic ca_50k.txt data/va

Fuentes:
  * Gallego: diccionario gl_ES de LibreOffice (proxecto Hunspell-gl, GPLv3)
      https://raw.githubusercontent.com/LibreOffice/dictionaries/master/gl/gl_ES.aff
      https://raw.githubusercontent.com/LibreOffice/dictionaries/master/gl/gl_ES.dic
  * Valenciano: diccionario ca-valencia de LibreOffice (Softcatalà, GPLv2 / LGPLv2.1)
      https://raw.githubusercontent.com/LibreOffice/dictionaries/master/ca/dictionaries/ca-valencia.aff
      https://raw.githubusercontent.com/LibreOffice/dictionaries/master/ca/dictionaries/ca-valencia.dic
  * Frecuencias: FrequencyWords (CC-BY-SA 4.0), listas gl_50k.txt y ca_50k.txt
      https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/gl/gl_50k.txt
      https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ca/ca_50k.txt

Igual que en castellano:
  * Se generan plurales, femeninos y formas verbales conjugadas (sufijos de flexión).
  * NO se aplican prefijos (en valenciano, además, solo añaden artículos apostrofados: l', d'...).
  * NO se generan pronombres enclíticos (gallego: cantalo, dáme; valenciano: cantar-lo, que
    llevan guion y ya quedan fuera) ni adverbios en -mente.
  * Se descartan nombres propios, siglas y fragmentos de nombres propios.
  * Solo palabras de 4 a 10 letras. Al normalizar se quitan tildes y diéresis y el punto volado
    de la ela geminada (col·legi -> collegi); se conservan la ñ (gallego) y la ç (valenciano).
"""
import re
import sys
import unicodedata

CONFIG = {
    "gl": {
        "propia": "ñ",
        "alfabeto": "a-zñ",
        # Flags de clíticos/artículos pospuestos (98, 100-140) y de raíz que necesita afijo (666).
        "ignorar": lambda f: f == "98" or f == "666" or (f.isdigit() and 100 <= int(f) <= 140),
        "necesita_afijo": "666",
        "solo_compuesto": {"900", "901", "902", "903", "904", "905"},
        "descartar_morf": re.compile(r"po:(nome|antropónimo|topónimo)|is:ngrama"),
        "cabecera": "diccionario gl_ES de LibreOffice (Hunspell-gl), licencia GPLv3",
    },
    "va": {
        "propia": "ç",
        "alfabeto": "a-zç",
        "ignorar": lambda f: False,
        "necesita_afijo": None,
        "solo_compuesto": set(),
        "descartar_morf": None,
        "prohibida": "ZZ",
        "cabecera": "diccionario ca-valencia de LibreOffice (Softcatalà), licencia GPLv2 / LGPLv2.1",
    },
}


def partir_flags(texto, tipo):
    if not texto:
        return []
    if tipo == "num":
        return texto.split(",")
    if tipo == "long":
        return [texto[i:i + 2] for i in range(0, len(texto), 2)]
    return list(texto)


def cargar_sufijos(ruta_aff):
    tipo = "char"
    sfx = {}
    lineas = open(ruta_aff, encoding="utf-8").read().split("\n")
    for linea in lineas:
        p = linea.split()
        if len(p) >= 2 and p[0] == "FLAG":
            tipo = p[1]
    i = 0
    while i < len(lineas):
        p = lineas[i].split()
        if len(p) == 4 and p[0] == "SFX" and p[3].isdigit():
            flag, n = p[1], int(p[3])
            reglas = []
            for linea in lineas[i + 1:i + 1 + n]:
                q = linea.split()
                strip, add, cond = q[2], q[3], q[4] if len(q) > 4 else "."
                cont = ""
                if "/" in add:
                    add, cont = add.split("/", 1)
                strip = "" if strip == "0" else strip
                add = "" if add == "0" else add
                reglas.append((strip, add, partir_flags(cont, tipo), re.compile("(?:" + cond + ")$")))
            sfx[flag] = reglas
            i += n + 1
        else:
            i += 1
    return sfx, tipo


def normalizar(w, propia):
    w = w.lower().replace("·", "").replace(propia, "\0")
    w = "".join(c for c in unicodedata.normalize("NFD", w) if unicodedata.category(c) != "Mn")
    return w.replace("\0", propia)


def expandir(sfx, cfg, palabra, flags, nivel=0):
    if cfg["necesita_afijo"] not in flags:
        yield palabra
    if nivel > 1:
        return
    for f in flags:
        if cfg["ignorar"](f):
            continue
        for strip, add, cont, cond in sfx.get(f, ()):
            if add.endswith("mente"):
                continue
            if cond.search(palabra) and palabra.endswith(strip):
                nueva = palabra[: len(palabra) - len(strip)] + add
                yield from expandir(sfx, cfg, nueva, cont, nivel + 1)


def main(lang, ruta_aff, ruta_dic, ruta_frec, carpeta):
    cfg = CONFIG[lang]
    sfx, tipo = cargar_sufijos(ruta_aff)
    valida = re.compile("[" + cfg["alfabeto"] + "]{4,10}")
    formas = set()
    prohibidas = set()
    for linea in open(ruta_dic, encoding="utf-8").read().split("\n")[1:]:
        linea = linea.strip()
        if not linea:
            continue
        cabeza, _, morf = linea.partition(" ")
        cabeza = cabeza.split("\t")[0]
        if cfg["descartar_morf"] and cfg["descartar_morf"].search(linea):
            continue
        w, _, fl = cabeza.partition("/")
        flags = partir_flags(fl, tipo)
        if not w or not w[0].islower():
            continue
        if cfg["solo_compuesto"] & set(flags):
            continue
        if cfg.get("prohibida") in flags:
            prohibidas.add(w)
            continue
        for x in expandir(sfx, cfg, w, flags):
            if valida.fullmatch(normalizar(x, cfg["propia"])):
                formas.add(x)
    formas -= prohibidas

    norm = lambda x: normalizar(x, cfg["propia"])
    salida = []
    for w in sorted(formas, key=lambda x: (norm(x), x)):
        n = norm(w)
        salida.append(n if n == w else n + "|" + w)
    with open(carpeta + "/palabras.js", "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generado por tools/generar_diccionario_gl_va.py a partir del " + cfg["cabecera"] + ".\n")
        f.write("window.PALABRAS_RAW = `" + "\n".join(salida) + "`;\n")
    print(len(salida), "palabras")

    # Palabras comunes (para los duelos) y frecuencia de letras (para la bolsa de fichas).
    vistas, comunes = set(), []
    letras = {}
    for linea in open(ruta_frec, encoding="utf-8"):
        partes = linea.split()
        if len(partes) < 2:
            continue
        w, veces = partes[0], int(partes[1])
        if w in formas:
            n = norm(w)
            for c in n:
                letras[c] = letras.get(c, 0) + veces
            if n not in vistas and len(comunes) < 20000:
                vistas.add(n)
                comunes.append(n)
    with open(carpeta + "/comunes.js", "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generado por tools/generar_diccionario_gl_va.py. Palabras del diccionario ordenadas por frecuencia de uso\n")
        f.write("// según FrequencyWords (https://github.com/hermitdave/FrequencyWords), CC-BY-SA 4.0.\n")
        f.write("window.COMUNES_RAW = `" + "\n".join(comunes) + "`;\n")
    print(len(comunes), "palabras comunes")
    total = sum(letras.values())
    print("Frecuencia de letras (%):")
    print(", ".join(f"{c}: {100 * v / total:.2f}" for c, v in sorted(letras.items(), key=lambda kv: -kv[1])))


if __name__ == "__main__":
    main(*sys.argv[1:6])
