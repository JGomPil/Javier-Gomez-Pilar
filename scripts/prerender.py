#!/usr/bin/env python3
"""Escribe en index.html lo esencial de la web, para quien no ejecuta JS.

   python3 scripts/prerender.py

La pagina se pinta desde data/*.json con JavaScript. Google ejecuta
el JS, pero otros buscadores, los lectores de enlaces y los resumenes
de IA leen solo el HTML que llega, y ahi no habia mas que la cabecera.
Este script mete en el HTML, en espanol, lo que mas pesa:

- las líneas de investigación, con el mismo marcado que pinta site.js,
  asi que al cargar el JS las reemplaza sin que se note el cambio;
- un <noscript> con las cuatro cifras de la portada y los artículos de
  primer decil;
- un <noscript> con los proyectos;
- los textos de la interfaz (data-i18n, data-i18n-aria y data-i18n-ph)
  copiados de content.json -> ui.es, para que el HTML no se quede con
  textos viejos ni con claves como "g.tab.output" en las pestañas.

Las cifras no se escriben en sus <dd> de la portada, aunque seria lo
natural: initCounters() las hace subir desde cero al verlas, y con un
valor ya puesto se veria "68", luego 0 y luego otra vez hasta 68.

Cada bloque va entre marcadores <!-- prerender:x --> y
<!-- /prerender:x -->. Fuera de ellos no toca nada, y si falta un
marcador se niega a escribir. Es idempotente: con los mismos datos
deja el fichero igual, que es lo que permite al cron de los lunes
saber si hay algo que publicar.

Nunca escribe el correo: no esta en el HTML a proposito (ver README).
"""
import html
import json
import pathlib
import re
import sys
from urllib.parse import quote

RAIZ = pathlib.Path(__file__).resolve().parent.parent
INDEX = RAIZ / "index.html"
CONTENT = RAIZ / "data/content.json"
PROFILE = RAIZ / "data/profile.json"


def esc(x) -> str:
    return html.escape(str(x if x is not None else ""), quote=True)


def num_es(n: int) -> str:
    """Como Intl.NumberFormat("es-ES"): punto de millares, pero solo a
    partir de cinco cifras (2037, 12.345). Asi no cambia el numero
    cuando el JS lo reescribe."""
    s = str(int(n))
    if len(s) < 5:
        return s
    return f"{int(n):,}".replace(",", ".")


def lineas(content: dict) -> str:
    out = []
    for i, line in enumerate(content["lines"], start=1):
        L = line["es"]
        senales = "".join(f"<li>{esc(s)}</li>" for s in line["signals"])
        out.append(
            "\n        <article class=\"line\">\n"
            f"          <span class=\"line-n\"><svg class=\"icon line-icon\" aria-hidden=\"true\" focusable=\"false\"><use href=\"#i-line-{i}\"></use></svg><b>{i:02d}</b></span>\n"
            f"          <h3>{esc(L['title'])}</h3>\n"
            f"          <p>{esc(L['text'])}</p>\n"
            f"          <ul class=\"signals\">{senales}</ul>\n"
            "        </article>"
        )
    return "".join(out)


# Lo que encodeURI() deja sin escapar, ademas de letras y cifras.
ENCODE_URI = ";,/?:@&=+$!*'()#"


def primer_decil(content: dict, profile: dict) -> str:
    pubs = [p for p in profile["publications"]
            if p.get("kind") == "journal" and p.get("top_decile")]
    pubs.sort(key=lambda p: (p.get("year") or 0, p.get("month") or 0),
              reverse=True)
    items = []
    for p in pubs:
        # Igual que doiLimpio() en site.js: el GIB da unos DOI con
        # https://doi.org/ delante y otros sin el.
        doi = re.sub(r"^https?://(dx\.)?doi\.org/", "", p.get("doi") or "",
                     flags=re.I)
        enlace = f"https://doi.org/{quote(doi, safe=ENCODE_URI)}" if doi \
            else (p.get("url") or "")
        titulo = esc(p["title"])
        if enlace:
            titulo = f"<a href=\"{esc(enlace)}\">{titulo}</a>"
        items.append(
            f"<li>{titulo}. <i>{esc(p.get('journal'))}</i>, {esc(p.get('year'))}.</li>"
        )
    c = cifras(content, profile)
    resumen = (f"{c['jcr']} artículos en revistas JCR, {c['q1']} de ellos en "
               "el primer cuartil")
    if "citations" in c and "h" in c:
        resumen += (f"; {c['citations']} citas e índice h {c['h']} "
                    "en Web of Science")
    return (
        f"\n          <p>{esc(resumen)}.</p>"
        f"\n          <h3>Artículos en revistas del primer decil ({len(pubs)})</h3>"
        "\n          <ol>\n            "
        + "\n            ".join(items)
        + "\n          </ol>\n        "
    )


# Las mismas etiquetas que pone site.js en la lista de proyectos.
ROL = {"ip": "Investigador principal", "co-ip": "co-IP · coordinador"}


def proyectos(content: dict) -> str:
    ps = sorted(content["projects"], key=lambda p: (str(p["from"]), str(p["to"])),
                reverse=True)
    items = []
    for p in ps:
        nombre = esc(p["es"]["title"])
        sigla = p.get("acronym")
        if sigla and not p["es"]["title"].upper().startswith(sigla.upper()):
            nombre = f"{esc(sigla)}: {nombre}"
        partes = [esc(p.get("funder")), f"{esc(p['from'])}–{esc(p['to'])}"]
        if p.get("role") in ROL:
            partes.append(ROL[p["role"]])
        elif p.get("role") == "director":
            partes.append(content["ui"]["es"]["proj.director"])
        linea = f"{nombre} · {' · '.join(x for x in partes if x)}"
        # El resumen tambien sin JavaScript: es la unica version de la
        # pagina que lee un buscador y quien la abre con el script
        # bloqueado, y es justo lo que se busca de un proyecto.
        if p["es"].get("summary"):
            linea += f" — {esc(p['es']['summary'])}"
        items.append(f"<li>{linea}</li>")
    return (
        f"\n          <h3>Proyectos de investigación ({len(ps)})</h3>"
        "\n          <ul>\n            "
        + "\n            ".join(items)
        + "\n          </ul>\n        "
    )


def texto_cv(content: dict, profile: dict, clave: str, clase: str) -> str:
    """El resumen libre y los indicadores, con sus cifras puestas.

    Son dos textos largos y es lo primero que se lee de la pagina: sin
    esto, quien llegue sin JavaScript —o un robot de indexacion— se
    encuentra dos pestañas vacias. Los marcadores entre llaves se
    resuelven igual que en site.js; si alguno no se conoce, se deja tal
    cual, que se vea.
    """
    parrafos = (content.get(clave) or {}).get("es") or []
    if not parrafos:
        return ""
    datos = marcadores(content, profile)
    salida = []
    for p in parrafos:
        texto = re.sub(r"\{(\w+)\}",
                       lambda mt: datos.get(mt.group(1), mt.group(0)), p)
        salida.append(f'<p class="{clase}">{esc(texto)}</p>')
    return "\n        " + "\n        ".join(salida) + "\n        "


def marcadores(content: dict, profile: dict) -> dict:
    """Los mismos nombres que cifrasTexto() en site.js."""
    m = profile["metrics"]
    oa = m.get("openalex") or {}
    wos = m.get("wos") or content.get("wos") or {}
    rev = m.get("reviews") or {}
    q = m.get("quartiles") or {}
    kind = m.get("by_kind") or {}
    jcr = m.get("jcr_articles") or 0
    pct = lambda x: str(round(x / jcr * 100)) if jcr else "0"   # noqa: E731
    con_oa = [p for p in profile["publications"] if p.get("oa") is not None]
    proy = content.get("projects") or []
    ambito = lambda e: sum(1 for x in proy if x.get("scope") == e)  # noqa: E731
    a_mano = (content.get("contracts") or {}).get("items") or []
    meses = ("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
             "agosto", "septiembre", "octubre", "noviembre", "diciembre")
    fecha = "—"
    if wos.get("as_of"):
        a, me, d = wos["as_of"].split("-")
        fecha = f"{int(d)} de {meses[int(me) - 1]} de {a}"
    return {
        "jcr": num_es(jcr),
        "q1": num_es(q.get("Q1", 0)), "q1pct": pct(q.get("Q1", 0)),
        "d1": num_es(q.get("D1", 0)), "d1pct": pct(q.get("D1", 0)),
        "libros": num_es(kind.get("book", 0)),
        "congint": num_es(kind.get("conf_int", 0)),
        "congnac": num_es(kind.get("conf_nat", 0) + kind.get("conf_teach", 0)),
        "congresos": num_es(kind.get("conf_int", 0) + kind.get("conf_nat", 0)
                            + kind.get("conf_teach", 0)),
        "woscitas": num_es(wos.get("citations", 0)),
        "wosh": num_es(wos.get("h_index", 0)),
        "wosfecha": fecha,
        "oacitas": num_es(oa.get("citations", 0)),
        "oah": num_es(oa.get("h_index", 0)),
        "oai10": num_es(oa.get("i10_index", 0)),
        "oapct": (str(round(sum(1 for p in con_oa if p.get("oa"))
                            / len(con_oa) * 100)) if con_oa else "0"),
        "paises": num_es(len(profile.get("countries") or [])),
        "coautores": num_es((profile.get("collaboration") or {})
                            .get("total_coauthors", 0)),
        "tesis": num_es(len(content.get("theses") or [])),
        "tfg": num_es(len(content.get("tfgs") or [])),
        "proyectos": num_es(len(proy)),
        "europeos": num_es(ambito("europeo")),
        "nacionales": num_es(ambito("nacional")),
        "autonomicos": num_es(ambito("autonomico")),
        "sexenios": num_es((content.get("sexenios") or {}).get("count", 0)),
        "sexeniospan": ((content.get("sexenios") or {}).get("span", "")
                        .replace(" · ", " y ")),
        "revisiones": num_es(rev.get("count", 0)),
        "revistas": num_es(rev.get("journals", 0)),
        "revdesde": str(rev.get("from", "")),
        "revhasta": str(rev.get("to", "")),
        "premios": num_es(len(profile.get("awards") or [])
                          + len(content.get("awards_extra") or [])),
        "software": num_es(len(content.get("ip") or [])),
        "patentes": num_es(len(content.get("patents") or [])),
        # A mano mas los que solo estan en el Portal, sin repetir.
        "contratos": num_es(len(a_mano) + sum(
            1 for x in (profile.get("contracts") or [])
            if x.get("portal_id") not in {y.get("portal_id") for y in a_mano})),
    }


def cifras(content: dict, profile: dict) -> dict:
    m = profile["metrics"]
    wos = m.get("wos") or content.get("wos") or {}
    out = {
        "jcr": num_es(m["jcr_articles"]),
        "q1": num_es(m["quartiles"].get("Q1", 0)),
    }
    if wos.get("citations") is not None:
        out["citations"] = num_es(wos["citations"])
    if wos.get("h_index") is not None:
        out["h"] = num_es(wos["h_index"])
    return out


def textos_ui(texto: str, ui: dict) -> str:
    """Pone en el HTML los mismos textos que pone applyLang() en site.js.
    Solo toca elementos sin hijos: applyLang() usa textContent, asi que
    todos los data-i18n son texto plano."""
    def cuerpo(mt):
        clave = mt.group(3)
        if clave not in ui or "<" in mt.group(5):
            return mt.group(0)
        return (mt.group(1) + mt.group(4) + ">"
                + html.escape(ui[clave], quote=False) + "</" + mt.group(2) + ">")
    texto = re.sub(
        r'(<([a-z0-9]+)\b[^>]*?\bdata-i18n="([^"]+)")([^>]*)>([^<]*)</\2>',
        cuerpo, texto)

    def atributo(nombre_data, atributo_html):
        def cambia(mt):
            etiqueta, clave = mt.group(0), mt.group(1)
            if clave not in ui:
                return etiqueta
            valor = html.escape(ui[clave], quote=True)
            if re.search(rf'\b{atributo_html}="[^"]*"', etiqueta):
                return re.sub(rf'\b{atributo_html}="[^"]*"',
                              f'{atributo_html}="{valor}"', etiqueta)
            return etiqueta[:-1] + f' {atributo_html}="{valor}">'
        return lambda t: re.sub(
            rf'<[a-z0-9]+\b[^>]*\b{nombre_data}="([^"]+)"[^>]*>', cambia, t)

    texto = atributo("data-i18n-aria", "aria-label")(texto)
    texto = atributo("data-i18n-ph", "placeholder")(texto)
    return texto


def sustituye(texto: str, nombre: str, nuevo: str) -> str:
    patron = re.compile(
        rf"(<!-- prerender:{nombre} -->)(.*?)(<!-- /prerender:{nombre} -->)", re.S)
    if len(patron.findall(texto)) != 1:
        sys.exit(f"prerender: falta el marcador '{nombre}' en index.html "
                 "(o esta repetido). No se escribe nada.")
    return patron.sub(lambda mt: mt.group(1) + nuevo + mt.group(3), texto)


def main() -> int:
    content = json.loads(CONTENT.read_text(encoding="utf-8"))
    profile = json.loads(PROFILE.read_text(encoding="utf-8"))
    antes = INDEX.read_text(encoding="utf-8")

    texto = sustituye(antes, "summary",
                      texto_cv(content, profile, "cv_summary", "sum-p"))
    texto = sustituye(texto, "indicators",
                      texto_cv(content, profile, "cv_indicators", "ind-p"))
    texto = sustituye(texto, "lines", lineas(content))
    texto = sustituye(texto, "d1", primer_decil(content, profile))
    texto = sustituye(texto, "projects", proyectos(content))
    texto = textos_ui(texto, content["ui"]["es"])

    if texto == antes:
        print("prerender: index.html ya estaba al dia.")
        return 0
    INDEX.write_text(texto, encoding="utf-8")
    print("prerender: index.html actualizado.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
