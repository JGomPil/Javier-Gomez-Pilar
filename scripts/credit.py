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
    # Si quien firma en primer lugar es tecnico, el trabajo de procesado
    # lo conduce esa persona: lo suyo es colaborar, no dirigir. Si el
    # primero es clinico, el procesado lo lleva quien sabe hacerlo.
    primero_tec = bool(A) and yo != 0 and any(mismo(A[0], t) for t in autores["tech"])
    return {"pos": pos, "n": n, "solo": not tec, "tec": tec, "sen": sen,
            "temas": temas, "idx": yo, "primero_tec": primero_tec}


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


# Cada rol CRediT, dicho en primera persona. La aportacion se redacta a
# partir de esta tabla y de la lista de roles, no por separado: asi el
# texto y las etiquetas no pueden contradecirse, que era lo que pasaba
# cuando se escribian a mano cada uno por su lado.
ACCION = {
    "conceptualization": ("planteé la pregunta de investigación",
                          "framed the research question"),
    "data": ("preparé y depuré los registros",
             "prepared and curated the recordings"),
    "formal": ("hice el análisis y la estadística",
               "ran the analysis and the statistics"),
    "investigation": ("participé en la obtención de los datos",
                      "took part in acquiring the data"),
    "methodology": ("diseñé la metodología", "designed the methodology"),
    "software": ("programé el procesado", "wrote the processing code"),
    "supervision": ("supervisé el desarrollo del trabajo",
                    "supervised the work"),
    "validation": ("validé los resultados", "validated the results"),
    "visualization": ("preparé las figuras", "prepared the figures"),
    "draft": ("escribí el borrador del manuscrito",
              "wrote the first draft of the manuscript"),
    "review": ("revisé y edité el texto antes del envío",
               "reviewed and edited the text before submission"),
}

SITIO = {
    "primero": ("Primer autor", "First author"),
    "segundo": ("Segundo autor", "Second author"),
    "último": ("Autor sénior", "Senior author"),
    "penúltimo": ("Autor sénior", "Senior author"),
    "intermedio": ("Coautor", "Co-author"),
}

TEMA_EN = {
    "el procesado de señal de EEG": "the EEG signal processing",
    "el procesado de señal de MEG": "the MEG signal processing",
    "el análisis de señal del sueño": "the sleep signal analysis",
    "el desarrollo de la interfaz cerebro-ordenador":
        "the brain-computer interface development",
    "el análisis de imagen": "the image analysis",
    "el modelado con aprendizaje automático": "the machine-learning modelling",
    "el análisis de los datos": "the data analysis",
}


def lista(xs, i):
    """a, b y c. Con punto y coma si algun elemento ya lleva una "y"
    dentro, porque "validé los resultados y revisé y edité el texto" se
    lee dos veces antes de entenderse."""
    if len(xs) == 1:
        return xs[0]
    sep = " y " if i == 0 else " and "
    if any((" y " if i == 0 else " and ") in x for x in xs):
        return "; ".join(xs)
    return ", ".join(xs[:-1]) + sep + xs[-1]


# En la frase, los roles se cuentan en el orden en que se trabaja, no en
# el alfabetico que usa CRediT: primero se piensa, luego se programa, al
# final se escribe.
ORDEN_RELATO = ["conceptualization", "methodology", "data", "software",
                "formal", "validation", "visualization", "investigation",
                "supervision", "draft", "review"]


def aportacion(a, roles, i, declarada=False):
    """i = 0 castellano, 1 ingles. Se redacta desde `roles`, uno a uno."""
    n = a["n"]
    tema = a["temas"][0] if a["temas"] else "el análisis de los datos"
    if n == 1:
        return ("Trabajo de autoría única: es mío de principio a fin, del "
                "planteamiento a la redacción." if i == 0 else
                "Single-authored work: mine from start to finish, from the "
                "initial idea to the write-up.")

    # "Autor senior" dice que uno dirigio el trabajo. Si la declaracion
    # publicada solo le atribuye revisar el texto, firmar detras no lo
    # convierte en el senior: era el penultimo de cuatro y reviso.
    pos = a["pos"]
    if declarada and pos in ("último", "penúltimo") and not (
            {"supervision", "conceptualization"} & set(roles)):
        pos = "intermedio"

    lugar = ""
    if pos in ("último", "penúltimo"):
        lugar = ((", firmando en último lugar" if pos == "último"
                  else ", firmando en penúltimo lugar") if i == 0
                 else (", signing last" if pos == "último"
                       else ", signing second to last"))
    f = [(f"{SITIO[pos][i]} de un trabajo con {n} firmantes{lugar}." if i == 0
          else f"{SITIO[pos][i]} of a paper with {n} authors{lugar}.")]

    if declarada:
        f.append("La declaración de autoría publicada en el propio artículo "
                 "dice esto." if i == 0 else
                 "This is what the paper's own author-contribution statement "
                 "says.")
    elif a["solo"]:
        f.append("Soy el único firmante del ámbito técnico." if i == 0
                 else "I am the only author from the technical side.")
    else:
        uno = len(a["tec"]) == 1
        quien = (a["tec"][0] if uno else
                 (f"otros {len(a['tec'])} compañeros del ámbito técnico" if i == 0
                  else f"{len(a['tec'])} other colleagues on the technical side"))
        t = tema if i == 0 else TEMA_EN.get(tema, "the analysis")
        # Dirigir o colaborar no es cuestion de donde se firma, sino de si
        # quien firma delante sabe hacer el trabajo tecnico. Con un clinico
        # como primer autor, el procesado lo conduce el ingeniero aunque
        # firme detras; con otro ingeniero delante, se colabora.
        if a["pos"] == "primero" or (a["pos"] == "segundo"
                                     and not a.get("primero_tec")):
            f.append((f"Dirigí {t}, con {quien} en el equipo." if i == 0
                      else f"I led {t}, with {quien} on the team."))
        elif a["pos"] in ("último", "penúltimo"):
            f.append((f"{mayus(t)} {'lo llevó' if uno else 'lo llevaron'} "
                      f"{quien}." if i == 0
                      else f"{mayus(t)} was carried out by {quien}."))
        else:
            f.append((f"Colaboré en {t}, junto a {quien}." if i == 0
                      else f"I contributed to {t}, together with {quien}."))

    # Y aqui la unica frase que importa: exactamente los roles declarados.
    rs = sorted([r for r in roles if r in ACCION],
                key=lambda r: ORDEN_RELATO.index(r))
    acciones = [ACCION[r][i] for r in rs]
    if acciones:
        f.append((f"En concreto: {lista(acciones, i)}."  if i == 0
                  else f"Specifically: {lista(acciones, i)}."))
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
    dec = json.loads((RAIZ / "data/credit_declared.json").read_text(encoding="utf-8"))
    dec = dec.get("items", {})
    # Resumenes escritos a mano. Ganan al abstract de la revista, que esta
    # redactado para convencer a un revisor y no para leerse en una ficha.
    rp = RAIZ / "data/resumenes.json"
    mios = json.loads(rp.read_text(encoding="utf-8")).get("items", {}) if rp.exists() else {}

    out, conres = {}, 0
    for w in P["publications"]:
        doi = (w.get("doi") or "").replace("https://doi.org/", "").strip()
        clave = doi or f"{w.get('year')}|{w.get('title','')[:60]}"
        a = analiza(w, autores)
        if a["idx"] is None:
            continue
        D = dec.get(doi)
        # El resumen escrito a mano gana al abstract: solo se escribe
        # cuando no hay abstract, o cuando el que hay no sirve.
        abstract = limpia((cross.get(doi) or {}).get("abstract", ""))
        # summary = lo que se enseña en castellano; summary_en, en ingles.
        # Si hay resumen escrito a mano se usa ese, y si no el abstract,
        # que esta en el idioma del articulo y vale para los dos.
        M = mios.get(doi) or {}
        res = M.get("es") or (D or {}).get("summary") or abstract
        res_en = M.get("en") or (D or {}).get("summary_en") or abstract
        if res:
            conres += 1
        # Si el articulo declara quien hizo que, esa declaracion manda:
        # deducirlo de la posicion de la firma cuando el propio paper lo
        # dice por escrito es contradecir una fuente publicada.
        r = (D.get("credit") or roles(a)) if D else roles(a)
        out[clave] = {
            "summary": res,
            "summary_en": res_en,
            "summary_own": bool(M.get("es") or (D or {}).get("summary")),
            "mine": aportacion(a, r, 0, bool(D)),
            "mine_en": aportacion(a, r, 1, bool(D)),
            "credit": r,
            "pos": a["pos"], "authors_n": a["n"], "only_tech": a["solo"],
            "source": "declarada" if D else "deducida",
            "quote": (D or {}).get("quote", ""),
            "check": not D,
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
