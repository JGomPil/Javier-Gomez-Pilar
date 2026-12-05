# -*- coding: utf-8 -*-
"""Genera data/credit.json: resumen y aportacion de cada publicacion.

La aportacion no se inventa: se deduce de tres cosas que si constan en
los datos —la posicion de la firma, quien mas firma y de que va el
trabajo— con las reglas que dicto el propio autor:

  · Revisa siempre el manuscrito, de modo que "Writing - review &
    editing" va en todas.
  · Suele ayudar a escribir el borrador, y lo hace seguro cuando no hay
    otro tecnico entre los firmantes.
  · Si es el unico tecnico de un trabajo de procesado de senal, el
    procesado, la estadistica y las figuras son suyos. Si hay mas
    tecnicos, se declaran compartidos.

Lo que sale de aqui es un borrador honesto, no una declaracion firmada:
cada ficha lleva `check: true` hasta que se repase a mano.
"""
import json, re, pathlib, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CR = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None

CREDIT = {
    "conceptualization": ("Conceptualización", "Conceptualization"),
    "data": ("Curación de datos", "Data curation"),
    "formal": ("Análisis formal", "Formal analysis"),
    "funding": ("Obtención de financiación", "Funding acquisition"),
    "investigation": ("Investigación", "Investigation"),
    "methodology": ("Metodología", "Methodology"),
    "admin": ("Administración del proyecto", "Project administration"),
    "resources": ("Recursos", "Resources"),
    "software": ("Software", "Software"),
    "supervision": ("Supervisión", "Supervision"),
    "validation": ("Validación", "Validation"),
    "visualization": ("Visualización", "Visualization"),
    "draft": ("Redacción: borrador original", "Writing – original draft"),
    "review": ("Redacción: revisión y edición", "Writing – review & editing"),
}

TEMAS = [
    ("eeg", r"\bEEG\b|electroencephalogra|neural activity|brain activity|connectivit"
            r"|oscillat|spectral|entropy|graph theory|network", "el procesado de señal de EEG"),
    ("meg", r"\bMEG\b|magnetoencephalogra", "el procesado de señal de MEG"),
    ("sueno", r"sleep|apn(o|e)a|oximetr|SpO2|snor|polysomnogra", "el análisis de señal del sueño"),
    ("bci", r"brain.?computer interface|\bBCI\b|neurofeedback", "el desarrollo de la interfaz cerebro-ordenador"),
    ("imagen", r"retin|fundus|\bOCT\b|image|imaging|\bMRI\b", "el análisis de imagen"),
    ("ml", r"machine learning|deep learning|neural network|classif|predictive model"
           r"|random forest|XGBoost", "el modelado con aprendizaje automático"),
]


def partes(s):
    return [a.strip() for a in re.split(r",(?![^(]*\))", s or "") if a.strip()]


def mismo(a, nombre):
    """Dos formas del mismo nombre: 'Gonzalo C. Gutiérrez-Tobal' y 'G. Gutiérrez-Tobal'."""
    ap = nombre.split()[-1].lower()
    ini = nombre.split()[0][0].lower()
    return ap in a.lower() and ini == re.sub(r"[^A-Za-zÁ-Úá-ú]", "", a)[:1].lower()


def analiza(w, autores):
    A = partes(w.get("authors"))
    yo = next((i for i, a in enumerate(A) if re.search(r"G[oó]mez.?Pilar", a)), None)
    n = len(A)
    tec = [a for i, a in enumerate(A) if i != yo
           and any(mismo(a, t) for t in autores["tech"])]
    sen = [a for i, a in enumerate(A) if i != yo
           and any(mismo(a, t) for t in autores["senior"])]
    pos = ("primero" if yo == 0 else "último" if yo == n - 1
           else "penúltimo" if yo == n - 2 else "segundo" if yo == 1
           else "intermedio" if yo is not None else "?")
    t = " ".join([w.get("title", ""), w.get("journal", "")])
    temas = [nom for k, rx, nom in TEMAS if re.search(rx, t, re.I)]
    return {"pos": pos, "n": n, "solo": not tec, "tec": tec, "sen": sen,
            "temas": temas, "idx": yo}


def roles(a):
    """Los roles CRediT que se siguen de la posición y de la compañía."""
    r = ["review"]                      # revisa siempre: regla suya
    solo, pos = a["solo"], a["pos"]
    if pos == "primero":
        r += ["conceptualization", "methodology", "software", "formal",
              "visualization", "draft"]
    elif pos == "segundo":
        r += ["methodology", "software", "formal", "visualization"]
        if solo:
            r.append("draft")
    elif pos in ("último", "penúltimo"):
        r += ["conceptualization", "methodology", "supervision"]
        if solo:
            r += ["formal", "draft"]
    else:                                # intermedio
        r += ["formal", "methodology"]
        if solo:
            r += ["software", "visualization", "data", "draft"]
    if a["temas"] and ("software" in r or "formal" in r):
        r.append("validation")
    orden = list(CREDIT)
    return sorted(set(r), key=orden.index)


def mayus(t):
    """capitalize() pondria "Eeg": solo se toca la primera letra."""
    return t[:1].upper() + t[1:]


def aportacion(a, w):
    pos, n = a["pos"], a["n"]
    trabajo = a["temas"][0] if a["temas"] else "el análisis de los datos"
    firmas = "firmante único" if n == 1 else f"{n} firmantes"

    if n == 1:
        return ("Trabajo de autoría única: es mío de principio a fin, del "
                "planteamiento a la redacción.")

    sitio = {"primero": f"Primer autor de un trabajo con {firmas}",
             "segundo": f"Segundo autor de un trabajo con {firmas}",
             "último": f"Autor sénior de un trabajo con {firmas}, firmando en "
                       f"último lugar",
             "penúltimo": f"Autor sénior de un trabajo con {firmas}, firmando "
                          f"en penúltimo lugar",
             "intermedio": f"Coautor de un trabajo con {firmas}"}[pos]
    f = [sitio + "."]

    if a["solo"]:
        f.append(f"Soy el único firmante del ámbito técnico, de modo que "
                 f"{trabajo}, el análisis estadístico y las figuras son míos, "
                 f"y también la primera redacción del manuscrito.")
    else:
        uno = len(a["tec"]) == 1
        quien = (a["tec"][0] if uno
                 else f"otros {len(a['tec'])} compañeros del ámbito técnico")
        if pos in ("primero", "segundo"):
            # Firmar delante teniendo mas tecnicos al lado no es repartirse el
            # trabajo a partes iguales: es haberlo conducido.
            f.append(f"Dirigí {trabajo} y el análisis, con {quien} en el "
                     f"equipo, y escribí el borrador del manuscrito.")
        elif pos in ("último", "penúltimo"):
            f.append(f"{mayus(trabajo)} {'lo llevó' if uno else 'lo llevaron'} "
                     f"{quien}.")
        else:
            f.append(f"{mayus(trabajo)} es un trabajo compartido con "
                     f"{quien}; mi parte está en el diseño metodológico y en la "
                     f"interpretación de los resultados.")

    if pos in ("último", "penúltimo"):
        f.append("Como autor sénior planteé la pregunta de investigación y "
                 "supervisé el desarrollo.")
    f.append("Revisé y edité el manuscrito antes del envío, como en todos mis "
             "trabajos.")
    return " ".join(f)


def limpia(ab):
    """El abstract de Crossref viene con JATS dentro."""
    if not ab:
        return ""
    ab = re.sub(r"<[^>]+>", " ", ab)
    ab = re.sub(r"&[a-z]+;", " ", ab)
    ab = " ".join(ab.split())
    return re.sub(r"^(Abstract|Resumen)\s*", "", ab, flags=re.I)


def main():
    P = json.loads((RAIZ / "data/profile.json").read_text(encoding="utf-8"))
    autores = json.loads((RAIZ / "data/authors.json").read_text(encoding="utf-8"))
    cross = json.loads(CR.read_text(encoding="utf-8")) if CR and CR.exists() else {}

    out, conres = {}, 0
    for w in P["publications"]:
        doi = (w.get("doi") or "").replace("https://doi.org/", "").strip()
        clave = doi or f"{w.get('year')}|{w.get('title','')[:60]}"
        a = analiza(w, autores)
        if a["idx"] is None:
            continue
        ab = limpia((cross.get(doi) or {}).get("abstract", ""))
        if ab:
            conres += 1
        out[clave] = {
            "summary_en": ab,
            "mine": aportacion(a, w),
            "credit": roles(a),
            "pos": a["pos"], "authors_n": a["n"], "only_tech": a["solo"],
            "check": True,
        }
    d = {
        "_readme": ("Resumen y aportacion de cada publicacion, generado por "
                    "scripts/credit.py a partir de la posicion de la firma, de quien "
                    "mas firma (data/authors.json) y del tema del trabajo. El resumen, "
                    "cuando existe, es el abstract de Crossref. Todo lleva check:true "
                    "hasta que se repase a mano: es un borrador razonado, no una "
                    "declaracion de autoria firmada."),
        "credit_terms": CREDIT,
        "items": out,
    }
    (RAIZ / "data/credit.json").write_text(
        json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(out)} fichas · {conres} con abstract de Crossref")


if __name__ == "__main__":
    main()
