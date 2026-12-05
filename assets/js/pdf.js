/* ─────────────────────────────────────────────────────────────
   Javier Gómez Pilar — el CV en PDF

   El botón no imprime la página: genera un PDF de verdad y lo
   descarga. El documento se compone aquí, con pdfmake, a partir de
   los mismos datos que la web (content.json y profile.json) y en el
   idioma que esté activo.

   Se hace en el navegador y no en un servidor porque no hay servidor:
   esto es GitHub Pages. pdfmake pesa dos megas, así que se carga la
   primera vez que se pulsa el botón y no antes.

   El documento es un currículum, no un folleto: cabecera con retrato
   y cifras, secciones en cajas, numeración ascendente y enlaces vivos
   en los identificadores, los DOI y las fichas de los proyectos.

   Lo que no entra: el correo electrónico, que no está en ninguna
   parte del sitio, y las calificaciones de los trabajos dirigidos,
   que son rendimiento académico de terceros.
   ───────────────────────────────────────────────────────────── */

(() => {
  "use strict";

  const VERSION = "0.2.12";
  const BASE = `https://cdnjs.cloudflare.com/ajax/libs/pdfmake/${VERSION}`;

  const URL_SITIO = "jgompil.github.io";
  const RUTA_FOTO = "assets/img/javier.webp";
  const RUTA_ATENEA = "assets/img/logos/atenea.png";

  /* El nombre entero en negrita, no solo el apellido: en una lista de
     doce coautores lo que se busca es "Javier Gomez-Pilar". Admite el
     acento y la inicial porque las fuentes no se ponen de acuerdo. */
  const YO = /((?:Javier\s+|J\.\s*)?G[oó]mez[-\s]?Pilar(?:,\s*(?:Javier|J\.))?)/i;

  /* A4 son 595,28 pt de ancho; con 52 de margen a cada lado quedan
     491 para el contenido. Hace falta el número para las reglas, que
     en pdfmake son líneas de un canvas. */
  const ANCHO = 491;

  const TINTA = "#16222e";
  const SUAVE = "#41566b";
  const APAGADO = "#73869b";
  const FILETE = "#ccd5dc";
  const BLANCO = "#ffffff";

  const AZUL = "#184a9e";
  const AZUL_CLARO = "#4e79c4";
  const AZUL_BG = "#e9eff8";
  const NARANJA = "#a3521a";
  const NARANJA_CLARO = "#c87533";
  const NARANJA_BG = "#f8ede2";
  const GRIS_BG = "#f2f5f7";

  const ORDEN_TIPOS = ["journal", "book", "conf_int", "conf_nat",
                       "conf_teach", "journal_other"];

  const PERFILES = [
    ["ORCID", "0000-0001-7882-7890", "https://orcid.org/0000-0001-7882-7890"],
    ["Scopus", "55977922600",
     "https://www.scopus.com/authid/detail.url?authorId=55977922600"],
    ["Web of Science", "B-9123-2018",
     "https://www.webofscience.com/wos/author/record/B-9123-2018"],
    ["Google Scholar", "",
     "https://scholar.google.es/citations?user=m8XACpMAAAAJ"],
    ["Portal de la Ciencia UVa", "",
     "https://portaldelaciencia.uva.es/investigadores/180080/detalle"],
    ["CVN-FECYT", "", "https://cvn.fecyt.es/0000-0001-7882-7890"],
  ];

  // [ancla, clave del título]. El índice de la cabecera y las propias
  // secciones salen de aquí, así que no pueden descuadrarse.
  const SECCIONES = [
    ["sec-inv", "research.h"],
    ["sec-pub", "pub.h"],
    ["sec-pro", "proj.h"],
    ["sec-doc", "teach.h"],
    ["sec-rec", "rec.h"],
    ["sec-con", "contact.h"],
  ];

  let ctx = null;
  let imagenes = { retrato: "", atenea: "" };

  const t = (clave) => ctx?.content?.ui?.[ctx.lang]?.[clave] ?? clave;
  const loc = () => (ctx.lang === "es" ? "es-ES" : "en-GB");
  const nf = () => new Intl.NumberFormat(loc());
  const euros = () => new Intl.NumberFormat(loc(), {
    style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const dos = (n) => String(n).padStart(2, "0");

  const fechaLarga = (iso) => {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(loc(),
      { day: "numeric", month: "long", year: "numeric" });
  };

  /* ── el retrato ──────────────────────────────────────────── */

  /* La foto se recorta en redondo sobre un lienzo, con el mismo
     encuadre que en la web, y se le dibuja el aro de dos colores que
     allí gira. pdfmake solo admite imágenes como data URI, y de paso
     el recorte evita tener que guardar una segunda copia del retrato
     en el repositorio. */
  let retrato;

  function foto() {
    if (retrato !== undefined) return Promise.resolve(retrato);
    return new Promise((ok) => {
      const img = new Image();
      img.onload = () => {
        try {
          const S = 520, r = S / 2 - 16, c = S / 2;
          const lienzo = document.createElement("canvas");
          lienzo.width = lienzo.height = S;
          const g = lienzo.getContext("2d");

          g.save();
          g.beginPath();
          g.arc(c, c, r, 0, Math.PI * 2);
          g.clip();
          g.fillStyle = AZUL_BG;
          g.fill();
          // Como en la web: 103 % de ancho, apoyada abajo y corrida un
          // 4 % para que la cara quede en el eje del círculo.
          const w = (2 * r) * 1.03;
          const h = w * (img.height / img.width);
          g.drawImage(img, c - w * 0.46, c + r - h, w, h);
          g.restore();

          // El aro: un circulo fino entero que cierra el recorte, y
          // encima un arco calido, que es el guino a la web.
          g.lineWidth = 3;
          g.strokeStyle = "#c3d2ea";
          g.beginPath();
          g.arc(c, c, r + 5, 0, Math.PI * 2);
          g.stroke();
          g.lineWidth = 8;
          g.lineCap = "round";
          g.strokeStyle = AZUL;
          g.beginPath();
          g.arc(c, c, r + 5, Math.PI * 0.72, Math.PI * 1.46);
          g.stroke();
          g.strokeStyle = NARANJA_CLARO;
          g.beginPath();
          g.arc(c, c, r + 5, Math.PI * 1.54, Math.PI * 1.94);
          g.stroke();

          retrato = lienzo.toDataURL("image/png");
        } catch (e) {
          // Un lienzo contaminado (file://) no se puede exportar. El
          // documento se hace igual, sin foto.
          retrato = "";
        }
        ok(retrato);
      };
      img.onerror = () => { retrato = ""; ok(retrato); };
      img.src = RUTA_FOTO;
    });
  }

  /* El logo de ATENEA es una silueta con transparencia. Se tiñe del
     color que haga falta pintando encima con "source-in", que solo
     pinta donde ya habia algo. */
  const tenidos = new Map();

  function silueta(ruta, tinta) {
    const clave = ruta + tinta;
    if (tenidos.has(clave)) return Promise.resolve(tenidos.get(clave));
    return new Promise((ok) => {
      const img = new Image();
      img.onload = () => {
        let url = "";
        try {
          const lienzo = document.createElement("canvas");
          lienzo.width = img.width;
          lienzo.height = img.height;
          const g = lienzo.getContext("2d");
          g.drawImage(img, 0, 0);
          g.globalCompositeOperation = "source-in";
          g.fillStyle = tinta;
          g.fillRect(0, 0, lienzo.width, lienzo.height);
          url = lienzo.toDataURL("image/png");
        } catch (e) {
          url = "";
        }
        tenidos.set(clave, url);
        ok(url);
      };
      img.onerror = () => { tenidos.set(clave, ""); ok(""); };
      img.src = ruta;
    });
  }

  /* ── piezas de maquetación ───────────────────────────────── */

  const regla = (color, grosor, arriba, abajo) => ({
    canvas: [{ type: "line", x1: 0, y1: 0, x2: ANCHO, y2: 0,
               lineWidth: grosor, lineColor: color }],
    margin: [0, arriba, 0, abajo],
  });

  /* Una caja con una banda de color a la izquierda. La banda es una
     celda de tres puntos con fondo, y no una línea dibujada: una
     línea mide lo que se le diga y las fichas no miden todas igual,
     mientras que la celda crece con la fila. */
  function caja(dentro, { banda = AZUL_CLARO, fondo = GRIS_BG,
                          abajo = 9 } = {}) {
    return {
      unbreakable: true,
      margin: [0, 0, 0, abajo],
      table: {
        widths: [3, "*"],
        body: [[{ text: "", fillColor: banda },
                { stack: dentro, fillColor: fondo }]],
      },
      layout: {
        defaultBorder: false,
        paddingLeft: (i) => (i === 0 ? 0 : 11),
        paddingRight: (i) => (i === 0 ? 0 : 11),
        paddingTop: (i) => (i === 0 ? 0 : 9),
        paddingBottom: (i) => (i === 0 ? 0 : 9),
      },
    };
  }

  /* Cabecera de sección: el número en un cuadro lleno de color y el
     título sobre un fondo claro, con la cuenta a la derecha. */
  function cabecera(n, ancla, titulo, extra) {
    // Cada seccion grande abre pagina, menos la primera, que va
    // detras de la portada. Asi el dosier se hojea por secciones y
    // ninguna empieza a tres lineas del pie.
    const abre = n > 1 && modo !== "cv";
    return {
      unbreakable: true,
      headlineLevel: 1,
      ...(abre ? { pageBreak: "before" } : {}),
      margin: [0, abre ? 0 : 18, 0, 11],
      // Sin cuenta a la derecha la tabla lleva dos columnas y no
      // tres: una tercera celda vacia deja una muesca blanca en el
      // extremo de la barra.
      table: {
        widths: extra ? [24, "*", "auto"] : [24, "*"],
        body: [[
          { text: dos(n), fillColor: AZUL, color: BLANCO, bold: true,
            fontSize: 9.5, alignment: "center" },
          { text: titulo.toUpperCase(), id: ancla, fillColor: AZUL_BG,
            color: AZUL, bold: true, fontSize: 10.5, characterSpacing: 1.3 },
          ...(extra
            ? [{ text: extra, fillColor: AZUL_BG, color: SUAVE,
                 fontSize: 8.6, alignment: "right" }]
            : []),
        ]],
      },
      layout: {
        defaultBorder: false,
        paddingLeft: (i) => (i === 0 ? 0 : 10),
        paddingRight: (i, nodo) =>
          (i === nodo.table.widths.length - 1 ? 10 : 0),
        paddingTop: () => 5.5,
        paddingBottom: () => 5.5,
      },
    };
  }

  /* Subtítulo dentro de una sección: una barra fina de color. */
  function barra(texto, cuenta, { color = NARANJA, fondo = NARANJA_BG } = {}) {
    return {
      unbreakable: true,
      margin: modo === "cv" ? [0, 9, 0, 5] : [0, 11, 0, 7],
      table: {
        widths: ["*", "auto"],
        body: [[
          { text: texto.toUpperCase(), fillColor: fondo, color,
            bold: true, fontSize: 8.4, characterSpacing: 1 },
          { text: cuenta != null ? String(cuenta) : "", fillColor: fondo,
            color: APAGADO, fontSize: 8, alignment: "right" },
        ]],
      },
      layout: {
        defaultBorder: false,
        paddingLeft: (i) => (i === 0 ? 9 : 0),
        paddingRight: (i) => (i === 1 ? 9 : 0),
        paddingTop: () => 4,
        paddingBottom: () => 4,
      },
    };
  }

  const enlace = (texto, url, tam) => ({
    text: texto, link: url, color: AZUL_CLARO, fontSize: tam || 8,
    decoration: "underline", decorationColor: "#c3d2ea",
  });

  /* Las mismas direcciones que arma la web: la guia docente de cada
     asignatura, sus simuladores y el texto completo del TFG o el TFM
     en UVaDOC. El CV se imprime, pero el que lo recibe por correo
     pincha. */
  function urlGuia(c) {
    const cfg = ctx.content.teaching_guides;
    if (!c.guia || !cfg || !cfg.patron) return "";
    return cfg.patron.replace("{curso}", cfg.curso)
      .replace("{plan}", c.guia.plan).replace("{codigo}", c.guia.codigo);
  }
  function urlSimu(c) {
    const cfg = ctx.content.simulab;
    if (!c.simulab || !cfg || !cfg.patron) return "";
    return cfg.patron.replace("{sitio}", c.simulab);
  }
  function urlUvadoc(x) {
    const cfg = ctx.content.tfg_repo;
    if (!x.uvadoc || !cfg || !cfg.patron) return "";
    return /^https?:/.test(x.uvadoc)
      ? x.uvadoc : cfg.patron.replace("{id}", x.uvadoc);
  }

  /* El nombre propio en negrita dentro de la lista de autores.
     pdfmake no entiende HTML, así que la línea se parte en trozos con
     estilo propio: split() con un grupo de captura deja las
     coincidencias en las posiciones impares. */
  function autores(lista) {
    return String(lista).split(YO).map((trozo, i) => (
      i % 2
        ? { text: trozo, bold: true, color: TINTA }
        : { text: trozo, color: SUAVE }
    ));
  }

  /* Los textos de ATENEA llevan <b> escrito a mano en content.json.
     Es el único sitio con marcado, y aquí se convierte en trozos. */
  function conNegritas(html) {
    const salida = [];
    const re = /<b>(.*?)<\/b>/gi;
    let ultimo = 0, m;
    while ((m = re.exec(html)) !== null) {
      if (m.index > ultimo) salida.push({ text: html.slice(ultimo, m.index) });
      salida.push({ text: m[1], bold: true });
      ultimo = m.index + m[0].length;
    }
    if (ultimo < html.length) salida.push({ text: html.slice(ultimo) });
    return salida.map((x) => ({ ...x, text: x.text.replace(/<[^>]+>/g, "") }));
  }

  /* Las etiquetas de cada línea solo se traducen donde cambian:
     EEG es EEG en los dos idiomas, "Teoría de grafos" no. */
  const senales = (linea) =>
    (ctx.lang === "en" && linea.signals_en) || linea.signals;

  const doiLimpio = (doi) =>
    String(doi || "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");

  /* ── cabecera del currículum ─────────────────────────────── */

  const correoDe = () => (ctx.content.contact_card || {}).email || "";

  function identidad(img, rotulo) {
    const datos = [
      { text: (rotulo || t("pdf.kicker")).toUpperCase(), style: "kicker" },
      { text: "Javier Gómez Pilar", style: "nombre" },
      { text: t("hero.pos"), style: "cargo" },
      { text: [t("contact.dept"), t("contact.school"),
               `${t("hero.group")} · CIBER-BBN`].join("\n"),
        style: "afiliacion" },
      { text: t("hero.eyebrow").toUpperCase(), style: "eyebrow" },
    ];

    const identificadores = [];
    PERFILES.forEach(([n, id, url], i) => {
      if (i) identificadores.push({ text: "   ·   ", color: FILETE });
      // Espacio duro: "Google Scholar" partido entre dos lineas
      // parece otra cosa.
      identificadores.push(
        enlace((n + (id ? ` ${id}` : "")).replace(/ /g, "\u00a0"), url, 7.8));
    });
    // El curriculum no tiene seccion de contacto, asi que el correo
    // va aqui; en el dosier esta en su ficha y repetirlo sobraba.
    if (modo === "cv" && correoDe()) {
      datos.push({ text: [enlace(correoDe(), `mailto:${correoDe()}`, 9)],
                   margin: [0, 7, 0, 0] });
    }
    datos.push({ text: identificadores, margin: [0, 9, 0, 0],
                 lineHeight: 1.5 });

    return img
      ? { columns: [{ image: img, width: 96 },
                    { width: "*", stack: datos }],
          columnGap: 20 }
      : { stack: datos };
  }

  /* Las cuatro cifras, cada una en su caja. Entre caja y caja va una
     columna vacía: dos fondos pegados se leen como uno solo. */
  function cifras() {
    const m = ctx.profile.metrics;
    const wos = m.wos || ctx.content.wos || {};
    const fmt = nf();
    const datos = [
      [fmt.format(m.jcr_articles), t("m.jcr"), AZUL, AZUL_BG],
      [fmt.format(m.quartiles.Q1 ?? 0), t("m.q1"), AZUL, AZUL_BG],
      [wos.citations != null ? fmt.format(wos.citations) : "—", t("m.cit"),
       NARANJA, NARANJA_BG],
      [wos.h_index != null ? fmt.format(wos.h_index) : "—", t("m.h"),
       NARANJA, NARANJA_BG],
    ];

    const celdas = [];
    const anchos = [];
    datos.forEach(([valor, etiqueta, tinta, fondo], i) => {
      if (i) { celdas.push({ text: "" }); anchos.push(7); }
      anchos.push("*");
      celdas.push({
        fillColor: fondo,
        stack: [
          { text: valor, fontSize: 19, bold: true, color: tinta },
          { text: etiqueta.toUpperCase(), style: "cifraPie" },
        ],
      });
    });

    return {
      margin: [0, 15, 0, 0],
      table: { widths: anchos, body: [celdas] },
      layout: {
        defaultBorder: false,
        paddingLeft: (i) => (i % 2 ? 0 : 10),
        paddingRight: (i) => (i % 2 ? 0 : 10),
        paddingTop: (i) => (i % 2 ? 0 : 8),
        paddingBottom: (i) => (i % 2 ? 0 : 8),
      },
    };
  }

  function indice() {
    const trozos = [];
    SECCIONES.forEach(([ancla, clave], i) => {
      if (i) trozos.push({ text: "     ", color: BLANCO });
      trozos.push({ text: dos(i + 1) + " ", color: AZUL, bold: true });
      trozos.push({ text: t(clave), linkToDestination: ancla, color: SUAVE });
    });
    return { text: trozos, fontSize: 8.2, margin: [0, 13, 0, 0] };
  }

  /* ── 01 investigación ────────────────────────────────────── */

  /* Las mismas cifras que rellenan el resumen en la web. Se calculan
     aqui tambien porque el PDF se compone sin pasar por la pagina. */
  function cifrasTexto() {
    const p = ctx.profile;
    const c = ctx.content;
    const m = p.metrics || {};
    const oa = m.openalex || {};
    const wos = m.wos || c.wos || {};
    const rev = m.reviews || {};
    const q = m.quartiles || {};
    const kind = m.by_kind || {};
    const jcr = m.jcr_articles || 0;
    const pct = (x) => (jcr ? String(Math.round((x / jcr) * 100)) : "0");
    const conOa = p.publications.filter((x) => x.oa !== undefined);
    const proy = c.projects || [];
    const ambito = (e) => proy.filter((x) => x.scope === e).length;
    const n = (v) => nf().format(v);
    return {
      jcr: n(jcr), q1: n(q.Q1 || 0), q1pct: pct(q.Q1 || 0),
      d1: n(q.D1 || 0), d1pct: pct(q.D1 || 0),
      libros: n(kind.book || 0), congint: n(kind.conf_int || 0),
      congnac: n((kind.conf_nat || 0) + (kind.conf_teach || 0)),
      congresos: n((kind.conf_int || 0) + (kind.conf_nat || 0)
                   + (kind.conf_teach || 0)),
      woscitas: n(wos.citations || 0), wosh: n(wos.h_index || 0),
      wosfecha: wos.as_of ? fechaLarga(wos.as_of) : "—",
      oacitas: n(oa.citations || 0), oah: n(oa.h_index || 0),
      oai10: n(oa.i10_index || 0),
      oapct: conOa.length
        ? String(Math.round((conOa.filter((x) => x.oa).length
            / conOa.length) * 100))
        : "0",
      paises: n((p.countries || []).length),
      coautores: n((p.collaboration || {}).total_coauthors || 0),
      tesis: n((c.theses || []).length), tfg: n((c.tfgs || []).length),
      proyectos: n(proy.length), europeos: n(ambito("europeo")),
      nacionales: n(ambito("nacional")),
      autonomicos: n(ambito("autonomico")),
      sexenios: n((c.sexenios || {}).count || 0),
      sexeniospan: ((c.sexenios || {}).span || "").replace(/\s*·\s*/, " y "),
      revisiones: n(rev.count || 0), revistas: n(rev.journals || 0),
      revdesde: String(rev.from || ""), revhasta: String(rev.to || ""),
      premios: n((p.awards || []).length + (c.awards_extra || []).length),
      software: n((c.ip || []).length), patentes: n((c.patents || []).length),
      contratos: n(contratos().length),
    };
  }

  const conCifras = (texto, cifras) => String(texto)
    .replace(/\{(\w+)\}/g, (todo, clave) => (clave in cifras
      ? cifras[clave] : todo));

  /* El resumen libre y los indicadores: los dos apartados con los que
     abre un CV de acreditacion, y con los que abre el dosier. */
  function resumenLibre() {
    const parrafos = (ctx.content.cv_summary || {})[ctx.lang];
    if (!parrafos || !parrafos.length) return [];
    const cifras = cifrasTexto();
    return [
      barra(t("sum.h"), null, { color: AZUL, fondo: AZUL_BG }),
      ...parrafos.map((x) => ({ text: conCifras(x, cifras), style: "cuerpo",
                                margin: [0, 0, 0, 6] })),
    ];
  }

  function indicadores() {
    const parrafos = (ctx.content.cv_indicators || {})[ctx.lang];
    if (!parrafos || !parrafos.length) return [];
    const cifras = cifrasTexto();
    return [
      barra(t("ind.h"), null),
      ...parrafos.map((x, i) => ({
        unbreakable: true,
        margin: [0, 0, 0, 5],
        columns: [
          { text: dos(i + 1), width: 22, color: NARANJA_CLARO, bold: true,
            fontSize: 8.4 },
          { text: conCifras(x, cifras), style: "cuerpo" },
        ],
      })),
    ];
  }

  function investigacion() {
    const bloques = [cabecera(1, "sec-inv", t("research.h2"), null)];
    bloques.push({ text: t("research.lede"), style: "lede" });
    // Mismo orden que la pagina: primero las lineas, que es lo que
    // dice de que va esto, y detras el resumen y los indicadores.
    bloques.push(barra(t("research.h"), (ctx.content.lines || []).length));

    ctx.content.lines.forEach((linea, i) => {
      const L = linea[ctx.lang];
      bloques.push(caja([
        { columns: [
            { text: dos(i + 1), width: 22, color: NARANJA_CLARO, bold: true,
              fontSize: 9 },
            { text: L.title, style: "lineaH" },
          ] },
        { text: L.text, style: "cuerpo", margin: [22, 5, 0, 5] },
        { text: senales(linea).join("   ·   ").toUpperCase(),
          style: "senales", margin: [22, 0, 0, 0] },
      ], { banda: i % 2 ? NARANJA_CLARO : AZUL_CLARO }));
    });
    bloques.push(...resumenLibre());
    bloques.push(...indicadores());

    return bloques;
  }

  /* ── 02 publicaciones ────────────────────────────────────── */

  function tablaCifras(titulo, pares, tinta) {
    return {
      width: "*",
      stack: [
        { text: titulo.toUpperCase(), style: "tablaH" },
        { table: {
            widths: ["*", "auto"],
            body: pares.map(([k, v]) => [
              { text: k, style: "cuerpo", color: SUAVE },
              { text: v, fontSize: 9.6, bold: true, color: tinta,
                alignment: "right" },
            ]),
          },
          layout: {
            hLineWidth: (i) => (i === 0 ? 0 : 0.5),
            vLineWidth: () => 0,
            hLineColor: () => FILETE,
            paddingLeft: () => 0, paddingRight: () => 0,
            paddingTop: () => 3.5, paddingBottom: () => 3.5,
          } },
      ],
    };
  }

  /* "IPs: A, B y C", igual que en la web. */
  function ips(x) {
    const n = x.ips || [];
    if (!n.length) return "";
    const lista = n.length === 1 ? n[0]
      : `${n.slice(0, -1).join(", ")} ${t("conj.y")} ${n[n.length - 1]}`;
    return `${t("pid.ips")}: ${lista}`;
  }

  /* Una referencia, numerada. La usan el dosier y el curriculum
     abreviado, que no pueden citar lo mismo de dos maneras. */
  function referencia(p, i) {
    const doi = doiLimpio(p.doi);
    const donde = [
      p.journal || "",
      p.volume ? `vol. ${p.volume}` : "",
      p.pages ? `pp. ${p.pages}` : "",
    ].filter(Boolean).join(", ");

    const texto = [
      ...autores(p.authors),
      { text: ` (${p.year}). `, color: SUAVE },
      { text: p.title, bold: true, color: TINTA },
    ];
    if (donde) texto.push({ text: `. ${donde}`, color: SUAVE, italics: true });
    if (doi) {
      texto.push({ text: ". ", color: SUAVE });
      texto.push(enlace(`doi.org/${doi}`, `https://doi.org/${doi}`, 7.4));
    } else if (p.url) {
      texto.push({ text: ". ", color: SUAVE });
      texto.push(enlace(t("pdf.link"), p.url, 7.4));
    }
    if (p.quartile) texto.push({ text: `   ${p.quartile}`, color: AZUL,
                                 bold: true, fontSize: 7.6 });
    if (p.top_decile) texto.push({ text: "   D1", color: NARANJA,
                                   bold: true, fontSize: 7.6 });

    return {
      unbreakable: true,
      margin: [0, 0, 0, modo === "cv" ? 3.5 : 5],
      columns: [
        { text: String(i + 1), width: 24, style: "num" },
        { text: texto, style: "ref" },
      ],
    };
  }

  function publicaciones() {
    const todas = ctx.profile.publications;
    const m = ctx.profile.metrics;
    const wos = m.wos || ctx.content.wos || {};
    const q = m.quartiles || {};
    const fmt = nf();

    const bloques = [cabecera(2, "sec-pub", t("pub.h"),
                              fmt.format(todas.length))];

    bloques.push({
      columns: [
        tablaCifras(t("pdf.bib"), [
          [t("m.jcr"), fmt.format(m.jcr_articles)],
          ["Q1", fmt.format(q.Q1 ?? 0)],
          ["Q2", fmt.format(q.Q2 ?? 0)],
          ["Q3", fmt.format(q.Q3 ?? 0)],
          ["Q4", fmt.format(q.Q4 ?? 0)],
          [t("g.q.d1"), fmt.format(q.D1 ?? 0)],
          [t("m.cit"), wos.citations != null ? fmt.format(wos.citations) : "—"],
          [t("m.h"), wos.h_index != null ? fmt.format(wos.h_index) : "—"],
        ], AZUL),
        tablaCifras(t("f.kind"), ORDEN_TIPOS
          .filter((k) => (m.by_kind || {})[k])
          .map((k) => [t("k." + k), fmt.format(m.by_kind[k])]), NARANJA),
      ],
      columnGap: 26,
    });

    ORDEN_TIPOS.forEach((tipo) => {
      const items = todas
        .filter((p) => (p.kind || "journal") === tipo)
        .sort((a, b) => (b.year - a.year) || ((b.month || 0) - (a.month || 0)));
      if (!items.length) return;

      bloques.push(barra(t("k." + tipo), items.length,
        tipo === "journal" ? { color: AZUL, fondo: AZUL_BG } : {}));

      // De la más reciente a la más antigua, pero numeradas 1, 2,
      // 3... Contar hacia atrás desde sesenta y ocho no lo hace nadie.
      items.forEach((p, i) => { bloques.push(referencia(p, i)); });
    });

    return bloques;
  }

  /* ── 03 proyectos ────────────────────────────────────────── */

  /* En una lista de doce nombres el suyo tiene que saltar a la vista;
     es el mismo criterio que en la lista de autores. */
  function conYo(nombre, i) {
    const coma = i ? ", " : "";
    return YO.test(nombre)
      ? { text: coma + nombre, bold: true, color: TINTA }
      : { text: coma + nombre };
  }

  function proyectos() {
    // La misma fusión que en la web: lo de content.json manda y el
    // Portal de la Ciencia solo añade lo que únicamente él sabe.
    const portal = ctx.profile.projects || {};
    const capa = portal.overlay || {};
    const propios = ctx.content.projects.map((p) => {
      const extra = capa[p.acronym] || capa[p.label];
      return extra ? { ...p, ...extra, amount: p.amount } : p;
    });
    const nuevos = (portal.new || []).map((p) => ({
      acronym: "", role: "researcher", from: p.from, to: p.to,
      funder: p.funder, scope: p.scope, ip: p.ip, amount: p.amount_uva,
      amount_basis: "uva", live: p.live, url: p.url,
      es: { title: p.title }, en: { title: p.title },
    }));
    const lista = [...propios, ...nuevos]
      .sort((a, b) => Number(b.from) - Number(a.from));

    const papel = {
      "ip": ctx.lang === "es" ? "Investigador principal" : "Principal investigator",
      "co-ip": ctx.lang === "es" ? "Co-IP · coordinador" : "Co-PI · coordinator",
      "director": t("proj.director"),
      "researcher": t("g.role.researcher"),
    };

    const ahora = new Date().getFullYear();
    const eur = euros();
    const bloques = [cabecera(3, "sec-pro", t("proj.h"),
                              nf().format(lista.length))];

    lista.forEach((p) => {
      const P = p[ctx.lang] || {};
      const vivo = p.live !== undefined ? p.live : Number(p.to) >= ahora;
      const tinta = vivo ? NARANJA : AZUL;
      const sello = [papel[p.role], p.scope ? t("pdf.scope." + p.scope) : ""]
        .filter(Boolean).join("   ·   ").toUpperCase();
      const gente = [
        p.ip ? `${t("pr.ip")}: ${p.ip}` : "",
        p.coip ? `${t("pr.coip")}: ${p.coip}` : "",
      ].filter(Boolean).join("   ·   ");
      const dinero = p.amount
        ? eur.format(Number(p.amount))
          + (p.amount_basis === "uva" ? ` (${t("pr.uva")})` : "")
        : "";

      const cuando = [{ text: `${p.from}–${p.to}`, color: APAGADO }];
      if (vivo) cuando.push({ text: `    ${t("proj.active").toUpperCase()}`,
                              color: NARANJA, bold: true });

      const titulo = [];
      if (p.acronym) titulo.push({ text: `${p.acronym}    `, color: tinta,
                                   bold: true });
      titulo.push({ text: P.title || "" });

      const pie = [];
      if (dinero) pie.push({ text: dinero, color: SUAVE, bold: true });
      if (p.ref) pie.push({ text: `${dinero ? "   ·   " : ""}${p.ref}`,
                            color: APAGADO });
      if (p.url) {
        pie.push({ text: pie.length ? "   ·   " : "", color: APAGADO });
        pie.push(enlace(t("pdf.record"), p.url, 8.1));
      }

      const dentro = [
        { text: cuando, style: "cuando" },
        { text: titulo, style: "proyH" },
        { text: sello, style: "papel", color: tinta },
        { text: (p.funder || "") + (P.note ? ` — ${P.note}` : ""),
          style: "cuerpo", color: SUAVE },
      ];
      if (gente) dentro.push({ text: gente, style: "meta" });

      if (pie.length) dentro.push({ text: pie, style: "meta",
                                    margin: [0, 2, 0, 0] });

      // El dosier es el documento largo: aqui va lo que la web guarda
      // detras de "leer mas" —el resumen del proyecto y lo que hizo en
      // el— y el equipo entero. Quien pide el dosier lo pide por esto.
      //
      // Va debajo de la ficha y no dentro, porque la ficha es una caja
      // y una caja no se parte: media pagina en blanco cada vez que un
      // resumen no cabia entero. Asi la ficha queda compacta y el
      // texto fluye.
      const largo = [];
      if (P.summary) {
        largo.push({ text: P.summary, style: "cuerpo",
                     margin: [14, 7, 0, 0] });
      }
      if (P.mine) {
        largo.push({ text: t("pr.mine").toUpperCase(), style: "kicker",
                     color: tinta, margin: [14, 8, 0, 2] });
        largo.push({ text: P.mine, style: "cuerpo", margin: [14, 0, 0, 0] });
      }
      const equipo = [...(p.team || []), ...(p.team_work || [])];
      if (equipo.length) {
        largo.push({ text: `${t("pr.team")} (${nf().format(equipo.length)})`,
                     style: "kicker", color: APAGADO, margin: [14, 8, 0, 2] });
        largo.push({ text: equipo.map(conYo), style: "meta",
                     margin: [14, 0, 0, 0] });
      }

      bloques.push(caja(dentro, {
        banda: vivo ? NARANJA_CLARO : AZUL_CLARO,
        fondo: vivo ? NARANJA_BG : GRIS_BG,
        abajo: largo.length ? 0 : 9,
      }));
      if (largo.length) {
        bloques.push(...largo);
        bloques.push({ text: "", margin: [0, 0, 0, 11] });
      }
    });

    bloques.push(...estancias());
    return bloques;
  }

  /* ── las estancias ───────────────────────────────────────── */

  /* Van con los proyectos, como en la web. Una estancia no se mide en
     meses: se mide en lo que sigue produciendo, asi que entra entera
     —el articulo que salio de ella y las publicaciones conjuntas que
     vinieron despues—. */
  function estancias() {
    const cfg = ctx.content.stays;
    if (!cfg || !(cfg.items || []).length) return [];
    const bloques = [barra(t("proj.tab.stays"), cfg.items.length,
                           { color: AZUL, fondo: AZUL_BG })];

    cfg.items.forEach((x) => {
      const S = x[ctx.lang] || {};
      const juntas = (ctx.profile.publications || [])
        .filter((p) => x.coauthor
          && (p.authors || "").includes(x.coauthor))
        .map((p) => Number(p.year)).filter(Boolean).sort();

      const dentro = [
        { text: `${fechaLarga(x.start)} – ${fechaLarga(x.end)}`,
          style: "cuando" },
        { text: x.centre, style: "proyH" },
        { text: [x.unit, `${x.city} (${S.country})`].filter(Boolean)
            .join("   ·   "), style: "meta" },
        { text: [S.purpose, S.funder].filter(Boolean).join("   ·   ")
            .toUpperCase(), style: "papel", color: AZUL },
      ];
      if (x.host) {
        dentro.push({ text: `${t("stay.host")}: ${x.host}`, style: "meta",
                      margin: [0, 2, 0, 0] });
      }
      if (S.what) dentro.push({ text: S.what, style: "cuerpo",
                                margin: [0, 6, 0, 0] });
      if (S.legacy) {
        dentro.push({ text: t("stay.legacy").toUpperCase(), style: "kicker",
                      color: NARANJA, margin: [0, 7, 0, 2] });
        dentro.push({ text: S.legacy, style: "cuerpo" });
      }
      if (x.paper) {
        const pap = x.paper[ctx.lang] || x.paper;
        dentro.push({ text: t("stay.paper").toUpperCase(), style: "kicker",
                      color: APAGADO, margin: [0, 7, 0, 2] });
        dentro.push({ text: [
          { text: pap.title || "" },
          { text: `. ${pap.journal || ""} (${pap.year || ""}). ` },
          ...(pap.doi ? [enlace(`doi.org/${pap.doi}`,
                                `https://doi.org/${pap.doi}`, 8.1)] : []),
        ], style: "meta" });
      }
      if (juntas.length >= 2) {
        dentro.push({ text: t("stay.joint")
            .replace("{n}", nf().format(juntas.length))
            .replace("{span}", `${juntas[0]}–${juntas[juntas.length - 1]}`),
          style: "meta", color: SUAVE, bold: true, margin: [0, 6, 0, 0] });
      }
      bloques.push(caja(dentro, { banda: AZUL_CLARO, fondo: GRIS_BG }));
    });
    return bloques;
  }

  /* ── 04 docencia ─────────────────────────────────────────── */

  function entradaTrabajo(n, titulo, pie, extra) {
    // extra son trozos ya formados —un enlace— que cuelgan del pie
    const linea = extra && extra.length
      ? { text: [pie, " \u00b7 ", ...extra], style: "meta" }
      : { text: pie, style: "meta" };
    return {
      unbreakable: true,
      margin: [0, 0, 0, 6],
      columns: [
        { text: `${n}.`, width: 22, style: "num" },
        { stack: [
            { text: titulo, bold: true, fontSize: 9 },
            linea,
          ] },
      ],
    };
  }

  function docencia() {
    const a = ctx.content.atenea;
    const A = a[ctx.lang];
    const fmt = nf();
    const bloques = [cabecera(4, "sec-doc", t("teach.h"), null)];

    const dentro = [
      { text: t("atenea.h"), bold: true, fontSize: 12.5, color: AZUL },
      { text: [
          { text: A.expansion },
          { text: "   " },
          enlace("atenea.uva.es", "https://atenea.uva.es/", 8.1),
        ], style: "meta", margin: [0, 2, 0, 9] },
      { columns: a.stats.map((s, i) => ({
          width: "*",
          stack: [
            { text: fmt.format(s.value), fontSize: 15, bold: true,
              color: i % 2 ? NARANJA : AZUL },
            { text: t(s.key).toUpperCase(), style: "cifraPie" },
          ],
        })), margin: [0, 0, 0, 11] },
      { text: conNegritas(A.text), style: "cuerpo", margin: [0, 0, 0, 6] },
      { text: A.award, style: "cuerpo", bold: true, color: NARANJA,
        margin: [0, 0, 0, 6] },
      { text: conNegritas(A.next), style: "cuerpo" },
    ];

    // Las cifras de docencia, antes de la ficha del programa
    const cifras = ctx.content.teaching_figures;
    if (cifras) {
      bloques.push({
        columns: [
          tablaCifras(t("teach.h"),
            cifras.items.slice(0, 2).map((m) => [t(m.key), fmt.format(m.value)]),
            AZUL),
          { width: 18, text: "" },
          tablaCifras(" ",
            cifras.items.slice(2).map((m) => [t(m.key), fmt.format(m.value)]),
            AZUL),
        ],
        margin: [0, 0, 0, 12],
      });
    }

    bloques.push(caja([
      imagenes.atenea
        ? { columns: [{ image: imagenes.atenea, width: 40,
                        margin: [0, 2, 0, 0] },
                      { width: "*", stack: dentro }],
            columnGap: 13 }
        : { stack: dentro },
    ], { banda: AZUL, fondo: AZUL_BG, abajo: 4 }));

    // Las convocatorias de innovacion docente del programa
    const pid = ctx.content.teaching_projects;
    if (pid && pid.items.length) {
      bloques.push(barra(t("pid.h"), pid.items.length));
      pid.items.forEach((x, i) => {
        const pie = [x.call, x.course, ips(x),
                     x.coord ? `${t("pid.coord")}: ${x.coord}` : "",
                     x.team ? t("pid.team").replace("{n}", x.team) : "",
                     x.rating
                       ? `${t("pid.rated")} ${x.rating.toUpperCase()}`
                       : "",
                     x.score
                       ? t("pid.score").replace("{n}", nf().format(x.score))
                       : ""]
          .filter(Boolean).join(" \u00b7 ");
        bloques.push(entradaTrabajo(i + 1, x[ctx.lang], pie));
      });
    }

    // Lo que no es docencia reglada pero es docencia: las horas de
    // Ottawa y las jornadas para estudiantes. En el dosier entran, que
    // para eso es el documento largo.
    const fuera = ctx.content.teaching_abroad;
    if (fuera && (fuera.items || []).length) {
      const horas = fuera.items.reduce((a, x) => a + (x.hours || 0), 0);
      bloques.push(barra(t("teach.abroad"),
                         t("teach.hours").replace("{n}", fmt.format(horas)),
                         { color: AZUL, fondo: AZUL_BG }));
      if (fuera.centre) {
        bloques.push({ text: fuera.centre, style: "meta",
                       margin: [0, 0, 0, 6] });
      }
      fuera.items.forEach((x, i) => {
        const F = x[ctx.lang] || {};
        bloques.push(entradaTrabajo(i + 1, F.name,
          [F.kind, F.host, String(x.date).slice(0, 4),
           t("teach.hours").replace("{n}", String(x.hours))]
            .filter(Boolean).join(" \u00b7 ")));
      });
    }

    const jorn = ctx.content.teaching_events;
    if (jorn && (jorn.items || []).length) {
      bloques.push(barra(t("teach.events"), jorn.items.length));
      jorn.items.forEach((x, i) => {
        const J = x[ctx.lang] || {};
        bloques.push(entradaTrabajo(i + 1, J.name,
          [J.role, String(x.date).slice(0, 4),
           t("teach.hours").replace("{n}", String(x.hours).replace(".", ",")),
           x.online ? t("teach.online") : "", J.from]
            .filter(Boolean).join(" \u00b7 ")));
      });
    }

    // Asignaturas: dos columnas, con las filas alternadas para no
    // perder el renglón en una lista de veintitantas.
    const cursos = ctx.content.teaching;
    bloques.push(barra(t("teach.courses"), cursos.length));
    const mitad = Math.ceil(cursos.length / 2);
    const celda = (c) => {
      if (!c) return { text: "" };
      const C = c[ctx.lang];
      const guia = urlGuia(c);
      const simu = urlSimu(c);
      // El titulo es el enlace a la guia, como en la web. Poner
      // ademas un "Guia docente" al pie repetia el enlace y, en
      // media columna, empujaba "Simuladores" a un renglon suelto.
      const titulo = guia
        ? { text: C.name, bold: true, fontSize: 8.9, link: guia,
            color: AZUL, decoration: "underline", decorationColor: "#c3d2ea" }
        : { text: C.name, bold: true, fontSize: 8.9 };
      const pie = [C.degree];
      if (simu) pie.push(" \u00b7 ", enlace(t("teach.simu"), simu, 7.2));
      return { stack: [titulo, { text: pie, style: "meta" }] };
    };
    const filas = [];
    for (let i = 0; i < mitad; i += 1) {
      filas.push([celda(cursos[i]), celda(cursos[i + mitad])]);
    }
    bloques.push({
      table: { widths: ["*", "*"], body: filas },
      layout: {
        defaultBorder: false,
        fillColor: (fila) => (fila % 2 ? GRIS_BG : null),
        paddingLeft: () => 9, paddingRight: () => 9,
        paddingTop: () => 5, paddingBottom: () => 5,
      },
    });

    // Tesis en dirección.
    bloques.push(barra(t("sup.h.phd"),
      `${ctx.content.theses.length} ${t("sup.inprog")}`));
    ctx.content.theses.forEach((th, i) => {
      bloques.push(entradaTrabajo(i + 1, th[ctx.lang],
        `${th.student} · ${th.programme[ctx.lang]} · ${th.from}–`));
    });

    // TFM y TFG.
    ["tfm", "tfg", "prac"].forEach((kind) => {
      const items = (ctx.content.tfgs || []).filter((x) => x.kind === kind);
      if (!items.length) return;
      bloques.push(barra(t("sup.h." + kind), items.length));
      items.forEach((x, i) => {
        const doc = urlUvadoc(x);
        bloques.push(entradaTrabajo(i + 1, x[ctx.lang],
          [x.student, x.degree[ctx.lang], x.course].filter(Boolean)
            .join(" · "),
          doc ? [enlace(t("pdf.uvadoc"), doc, 7.2)] : null));
      });
    });

    return bloques;
  }

  /* ── 05 reconocimiento ───────────────────────────────────── */

  /* Igual que en la web: el raspado los trae en español y la
     traduccion vive en content.json, emparejada por un fragmento. */
  function enIngles(texto) {
    if (ctx.lang !== "en") return texto;
    const tabla = ctx.content.awards_en?.items || [];
    const hallado = tabla.find((x) => texto.includes(x.match));
    return hallado ? hallado.text : texto;
  }

  function servicio(s) {
    const rv = (ctx.profile.metrics || {}).reviews;
    if (s.auto === "reviews" && rv && rv.count) {
      return t("rec.reviews")
        .replace("{n}", nf().format(rv.count))
        .replace("{j}", nf().format(rv.journals))
        .replace("{a}", rv.from)
        .replace("{b}", rv.to);
    }
    return s[ctx.lang];
  }

  function reconocimiento() {
    // Mismo criterio que la web: del raspado solo entran los premios
    // confirmados, y los docentes vienen a mano de content.json.
    const permitidos = ctx.content.awards_confirmed_by_cv || [];
    const raspados = (ctx.profile.awards || [])
      .filter((a) => a.confirmed
        || permitidos.some((aguja) => a.text.includes(aguja)))
      .map((a) => ({ year: a.year, text: enIngles(a.text) }));
    const extra = (ctx.content.awards_extra || [])
      .map((a) => ({ year: a.year, text: a[ctx.lang] }));
    const premios = [...raspados, ...extra]
      .sort((a, b) => (b.year || 0) - (a.year || 0));

    const bloques = [cabecera(5, "sec-rec", t("rec.h"), null)];
    bloques.push({ text: t("rec.lede"), style: "lede" });

    bloques.push(barra(t("rec.awards"), premios.length));
    premios.forEach((a) => {
      bloques.push({
        unbreakable: true,
        margin: [0, 0, 0, 6],
        columns: [
          { text: String(a.year || "—"), width: 34, fontSize: 8.6, bold: true,
            color: NARANJA },
          { text: a.text, style: "cuerpo" },
        ],
      });
    });

    bloques.push(barra(t("rec.service"), ctx.content.service.length,
      { color: AZUL, fondo: AZUL_BG }));
    bloques.push({
      // Como en la web: la linea de las revisiones no esta escrita,
      // se compone con lo que ORCID publica.
      ul: ctx.content.service.map((s) => servicio(s)),
      style: "cuerpo", markerColor: AZUL_CLARO, margin: [9, 0, 0, 0],
    });

    bloques.push(barra(t("rec.ip"), null));
    (ctx.content.patents || []).forEach((p) => {
      bloques.push(caja([
        { text: t("rec.patent").toUpperCase(), style: "kicker",
          color: NARANJA },
        { text: p[ctx.lang], bold: true, fontSize: 10, margin: [0, 4, 0, 4] },
        { text: `${p.number}   ·   ${p.pct}   ·   `
            + `${t("rec.patent.of")}: ${p.holder}`, style: "meta" },
      ], { banda: NARANJA_CLARO, fondo: NARANJA_BG }));
    });
    bloques.push({ text: t("rec.ip.soft"), style: "grupoH",
                   margin: [0, 4, 0, 6] });
    bloques.push({
      ul: ctx.content.ip.map((s) => s[ctx.lang]),
      style: "cuerpo", markerColor: APAGADO, margin: [9, 0, 0, 0],
    });

    const con = contratos();
    if (con.length) {
      bloques.push({ text: t("rec.ip.contracts"), style: "grupoH",
                     margin: [0, 10, 0, 6] });
      con.forEach((x) => {
        const C = x[ctx.lang] || {};
        bloques.push(caja([
          { text: (C.law || "").toUpperCase(), style: "kicker",
            color: NARANJA },
          { text: C.title, bold: true, fontSize: 10, margin: [0, 4, 0, 4] },
          { text: [C.role, `${x.company} (${x.place})`,
                   `${String(x.start).slice(0, 4)}`,
                   euros().format(Number(x.amount))]
              .filter(Boolean).join("   ·   "), style: "meta" },
          ...(C.what ? [{ text: C.what, style: "cuerpo",
                          margin: [0, 4, 0, 0] }] : []),
        ], { banda: NARANJA_CLARO, fondo: NARANJA_BG }));
      });
    }

    bloques.push(...pertenencias());
    bloques.push(...divulgacion());
    return bloques;
  }

  /* Los contratos salen de dos sitios, igual que en la web: lo
     escrito a mano manda, y lo que solo esta en el Portal de la
     Ciencia se publica con lo que la ficha afirma. */
  function contratos() {
    const aMano = ((ctx.content.contracts || {}).items || []);
    const esYo = (quien) => /G[oó]mez[-\s]?Pilar/i.test(String(quien || ""));
    const sueltos = (ctx.profile.contracts || [])
      .filter((c) => !aMano.some((x) => x.portal_id === c.portal_id))
      .map((c) => ({
        portal_id: c.portal_id, start: c.start, end: c.end,
        amount: c.amount, company: c.company, place: c.scope, url: c.url,
        es: { title: c.title, what: "",
              law: `Contrato del artículo ${c.article} de la LOSU`,
              role: esYo(c.ip) ? "Investigador responsable"
                               : "Miembro del equipo" },
        en: { title: c.title, what: "",
              law: `Article ${c.article} contract`,
              role: esYo(c.ip) ? "Principal investigator"
                               : "Research team member" },
      }));
    return [...aMano, ...sueltos]
      .sort((a, b) => String(b.start).localeCompare(String(a.start)));
  }

  /* ── la divulgacion ──────────────────────────────────────── */

  /* Doce entradas entre conferencias, entrevistas y ferias. En la web
     van en su pestaña; aqui, al final de reconocimiento, que es donde
     un lector las busca. Las que tienen pieza publicada llevan su
     enlace. */
  function divulgacion() {
    const cfg = ctx.content.outreach;
    if (!cfg || !(cfg.items || []).length) return [];
    const bloques = [barra(t("rec.tab.out"), cfg.items.length,
                           { color: AZUL, fondo: AZUL_BG })];
    cfg.items.forEach((x, i) => {
      const O = x[ctx.lang] || {};
      const pie = [t("out." + x.kind), O.venue, x.org,
                   String(x.date).slice(0, 4)].filter(Boolean)
        .join("   ·   ");
      bloques.push(entradaTrabajo(i + 1, O.title, pie,
        x.url ? [enlace(t("pdf.link"), x.url, 7.2)] : null));
    });
    return bloques;
  }

  /* ── 06 contacto ─────────────────────────────────────────── */

  function contacto() {
    const m = ctx.profile.metrics;
    const wos = m.wos || ctx.content.wos || {};
    const bloques = [cabecera(6, "sec-con", t("contact.h"), null)];

    bloques.push(caja([{
      columns: [
        { width: "*", style: "cuerpo", lineHeight: 1.5,
          text: [
            { text: [t("contact.dept"), t("contact.school"),
                     "Paseo de Belén 15, 47011 Valladolid, España"]
                .join("\n") + "\n" },
            ...(correoDe() ? [enlace(correoDe(), `mailto:${correoDe()}`, 9)]
                           : []),
          ] },
        { width: "*", stack: [
            { text: t("contact.profiles"), style: "grupoH",
              margin: [0, 0, 0, 6] },
            ...PERFILES.map(([nombre, id, url]) => ({
              margin: [0, 0, 0, 4],
              // Los que no tienen numero (Scholar, el Portal, el CVN)
              // llevan el enlace en el propio nombre: si no, se
              // quedaban sin enlace ninguno.
              text: id
                ? [{ text: `${nombre} `, fontSize: 8.6, bold: true },
                   enlace(id, url, 8.6)]
                : [enlace(nombre, url, 8.6)],
            })),
          ] },
      ],
      columnGap: 22,
    }], { banda: AZUL_CLARO, fondo: GRIS_BG }));

    // La cita cierra el documento. Abrir un currículum con ella era
    // raro; cerrarlo, no.
    const cita = ctx.content.epigraph;
    if (cita) {
      bloques.push(regla(FILETE, 0.5, 22, 12));
      bloques.push({ text: cita.lines.join(" "), style: "cita" });
      bloques.push({ text: `— ${cita.author.toUpperCase()}`, style: "firma" });
    }

    bloques.push(regla(FILETE, 0.5, 20, 7));
    bloques.push({
      text: [
        { text: t("pdf.note").replace("{date}",
            wos.as_of ? fechaLarga(wos.as_of) : "—") },
        { text: "\n" },
        { text: t("pdf.gen").replace("{url}", URL_SITIO)
            .replace("{date}", fechaLarga()) },
      ],
      style: "colofon",
    });
    return bloques;
  }

  /* ── el curriculum abreviado ─────────────────────────────── */

  /* El dosier lo cuenta todo; esto cabe en un adjunto. Mismos datos,
     ninguna cifra nueva que mantener: lo que se elige es cuanto se
     enseña de cada cosa. */

  /* Ocho, no diez: con diez, los dos premios de tesis y el colofon se
     caian a una tercera pagina a cuarto de llenar. */
  const CV_PUBS = 8;

  /* Las piezas del curriculum abreviado, en el orden en que salen.
     El dialogo del checklist se dibuja con esta misma lista, asi que
     no hay forma de que una seccion este en un sitio y no en el
     otro. "on" es lo que viene marcado de serie: lo que un CV de dos
     paginas lleva siempre. */
  const CV_PIEZAS = [
    ["summary", "cv.pick.summary", true],
    ["indic", "cv.pick.indic", false],
    ["metrics", "cv.pick.metrics", true],
    ["lines", "cv.pick.lines", true],
    ["pubs", "cv.pick.pubs", true],
    ["projects", "cv.pick.projects", true],
    ["stay", "cv.pick.stay", false],
    ["teaching", "cv.pick.teaching", true],
    ["pid", "cv.pick.pid", true],
    ["awards", "cv.pick.awards", true],
    ["ip", "cv.pick.ip", true],
    ["memb", "cv.pick.memb", true],
    ["service", "cv.pick.service", false],
    ["outreach", "cv.pick.outreach", false],
  ];

  const cvPorDefecto = () => Object.fromEntries(
    CV_PIEZAS.map(([clave, , on]) => [clave, on]));

  /* Diez articulos, con un criterio que se puede decir en voz alta:
     primero los de primer decil, luego los de primer cuartil, y
     dentro de cada grupo del mas reciente al mas antiguo. */
  /* Las publicaciones candidatas, mejor primero: decil, luego Q1,
     luego por fecha. Sin seleccion a mano se cogen las ocho primeras. */
  function cvPubsOrdenadas() {
    const peso = (p) => (p.top_decile ? 0 : p.quartile === "Q1" ? 1 : 2);
    return ctx.profile.publications
      .filter((p) => (p.kind || "journal") === "journal")
      .slice()
      .sort((a, b) => peso(a) - peso(b)
        || (b.year - a.year)
        || ((b.month || 0) - (a.month || 0)));
  }

  function cvSeleccion(elegidas) {
    const todas = cvPubsOrdenadas();
    if (!elegidas) return todas.slice(0, CV_PUBS);
    // El orden lo pone el documento, no el orden en que se marcaron.
    return todas.filter((p) => elegidas.includes(idPub(p)));
  }

  /* ── que entra y que no ──────────────────────────────────────
     Una seccion puede venir como true o false —toda o nada— o como
     una lista de identificadores, cuando se han elegido uno a uno en
     la pagina del curriculum. Los identificadores son texto estable:
     el DOI de un articulo, el acronimo de un proyecto. Un indice
     habria bastado hasta el dia en que se añade algo al JSON y la
     seleccion guardada en el navegador empieza a señalar otra cosa. */

  const idPub = (p) => doiLimpio(p.doi) || (p.title || "").slice(0, 80);
  const idProy = (p) => p.acronym || p.label
    || ((p[ctx.lang] || p.es || {}).title || "").slice(0, 80);
  const idPid = (x) => `${x.course}|${(x.es || "").slice(0, 60)}`;
  const idPremio = (a) => `${a.year}|${(a.text || "").slice(0, 60)}`;
  const idServicio = (x, i) => (x.auto ? `auto:${x.auto}` : `s${i}`);
  const idMemb = (x) => `${x.since}|${(x.org || "").slice(0, 60)}`;
  const idDivulga = (x) => `${x.date}|${((x.es || {}).title || "")
    .slice(0, 60)}`;

  /* true: entra entera. false o ausente: no entra. Lista: entra lo
     que figure en ella. */
  function entra(sel, clave, id) {
    const v = sel[clave];
    if (Array.isArray(v)) return v.includes(id);
    return Boolean(v);
  }

  const hay = (sel, clave) => (Array.isArray(sel[clave])
    ? sel[clave].length > 0 : Boolean(sel[clave]));

  /* Una linea de "7 asignaturas · 5 titulaciones · ..." a partir de
     las mismas cifras que abren Docencia en la web. */
  function cvLinea(pares) {
    const trozos = [];
    pares.forEach(([valor, etiqueta], i) => {
      if (i) trozos.push({ text: "   ·   ", color: FILETE });
      trozos.push({ text: String(valor), bold: true, color: AZUL });
      trozos.push({ text: ` ${etiqueta}`, color: SUAVE });
    });
    return { text: trozos, style: "cuerpo", margin: [0, 0, 0, 2] };
  }

  /* Las piezas que el curriculum no llevaba y que el checklist puede
     pedir. Son cortas a proposito: en un CV de dos paginas, una
     estancia son cuatro lineas, no una ficha. */
  function cvEstancia() {
    const x = ((ctx.content.stays || {}).items || [])[0];
    if (!x) return [];
    const S = x[ctx.lang] || {};
    return [
      barra(t("proj.tab.stays"), null, { color: AZUL, fondo: AZUL_BG }),
      { text: [
          { text: x.centre, bold: true },
          { text: `   ${x.city} (${S.country})`, color: SUAVE },
        ], style: "cuerpo" },
      { text: [S.purpose, `${t("stay.host")}: ${x.host}`,
               `${fechaCorta(x.start)} – ${fechaCorta(x.end)}`, S.funder]
          .filter(Boolean).join("   ·   "), style: "meta" },
    ];
  }

  /* A que pertenece. En el dosier entera; en el curriculum, lo que
     se haya marcado. */
  function pertenencias(elegidos) {
    const lista = ((ctx.content.memberships || {}).items || [])
      .filter((x) => !Array.isArray(elegidos) || elegidos.includes(idMemb(x)));
    if (!lista.length) return [];
    // En el curriculum, una linea cada una: la nota explicativa se
    // queda para el dosier, que es donde hay sitio.
    const corto = modo === "cv";
    return [
      barra(t("rec.memb"), lista.length),
      ...lista.map((x) => {
        const M = x[ctx.lang] || {};
        const pie = [corto ? "" : M.note, x.since
          ? t("memb.since").replace("{y}", x.since) : ""]
          .filter(Boolean).join("   ·   ");
        if (corto) {
          return {
            unbreakable: true,
            margin: [0, 0, 0, 3],
            text: [{ text: `${M.role} — `, bold: true },
                   { text: x.org },
                   { text: `   ${pie}`, color: APAGADO, fontSize: 8 }],
            style: "cuerpo",
          };
        }
        return {
          unbreakable: true,
          margin: [0, 0, 0, 5],
          stack: [
            { text: [{ text: `${M.role} — `, bold: true },
                     { text: x.org }], style: "cuerpo" },
            ...(pie ? [{ text: pie, style: "meta" }] : []),
          ],
        };
      }),
    ];
  }

  function cvServicio(elegidos) {
    const lista = (ctx.content.service || [])
      .filter((x, i) => !Array.isArray(elegidos)
        || elegidos.includes(idServicio(x, i)));
    if (!lista.length) return [];
    return [
      barra(t("rec.service"), lista.length),
      { ul: lista.map((x) => servicio(x)), style: "cuerpo",
        markerColor: AZUL_CLARO, margin: [9, 0, 0, 0] },
    ];
  }

  function cvDivulgacion(elegidos) {
    const lista = ((ctx.content.outreach || {}).items || [])
      .filter((x) => !Array.isArray(elegidos)
        || elegidos.includes(idDivulga(x)));
    if (!lista.length) return [];
    const cuenta = lista.reduce((a, x) => (a[x.kind] = (a[x.kind] || 0) + 1, a),
                                {});
    const cabeza = barra(t("rec.tab.out"), lista.length,
                         { color: AZUL, fondo: AZUL_BG });
    // Doce entradas se resumen por tipo; tres elegidas se citan.
    if (Array.isArray(elegidos) && lista.length <= 6) {
      return [cabeza, ...lista.map((x) => {
        const O = x[ctx.lang] || {};
        return {
          unbreakable: true,
          margin: [0, 0, 0, 4],
          columns: [
            { text: String(x.date).slice(0, 4), width: 34, fontSize: 8.2,
              color: APAGADO },
            { stack: [
              { text: O.title, fontSize: 9 },
              { text: [t("out." + x.kind), O.venue, x.org]
                  .filter(Boolean).join("   ·   "), style: "meta" },
            ] },
          ],
        };
      })];
    }
    return [
      cabeza,
      cvLinea(Object.entries(cuenta).map(([k, v]) => [v,
        (v === 1 ? t("out." + k) : t(`out.${k}.p`)).toLowerCase()])),
    ];
  }

  /* "ago 2017", para la estancia en una linea. */
  function fechaCorta(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? ""
      : d.toLocaleDateString(loc(), { month: "short", year: "numeric" });
  }

  function cvContenido(img, seleccion) {
    const fmt = nf();
    const m = ctx.profile.metrics;
    // Sin seleccion, el curriculum de siempre.
    const sel = { ...cvPorDefecto(), ...(seleccion || {}) };
    const bloques = [identidad(img, t("pdf.kicker.cv"))];
    if (hay(sel, "metrics")) bloques.push(cifras());
    if (hay(sel, "summary")) bloques.push(...resumenLibre());
    if (hay(sel, "indic")) bloques.push(...indicadores());

    // Las tres lineas de investigacion, en un renglon
    const lineas = sel.lines
      ? (ctx.content.lines || []).map((l) => (l[ctx.lang] || {}).title)
          .filter(Boolean)
      : [];
    if (lineas.length) {
      bloques.push({
        text: lineas.join("   ·   "),
        style: "meta", margin: [0, 13, 0, 0],
      });
    }

    // Publicaciones seleccionadas
    if (hay(sel, "pubs")) {
      const pubs = cvSeleccion(Array.isArray(sel.pubs) ? sel.pubs : null);
      bloques.push(barra(t("cv.pubs"),
        `${pubs.length} / ${fmt.format(m.jcr_articles)}`,
        { color: AZUL, fondo: AZUL_BG }));
      // La regla de seleccion solo se declara cuando es la de siempre.
      if (!Array.isArray(sel.pubs)) {
        bloques.push({ text: t("cv.pubs.rule"), style: "meta",
                       margin: [0, 0, 0, 7] });
      }
      pubs.forEach((pub, i) => { bloques.push(referencia(pub, i)); });
    }

    // Proyectos: primero los que dirige, luego los mas recientes
    const lidera = (x) => x.role === "ip" || x.role === "co-ip"
      || x.role === "director";
    const papel = {
      "ip": ctx.lang === "es" ? "IP" : "PI",
      "co-ip": ctx.lang === "es" ? "Co-IP" : "Co-PI",
      "director": t("proj.director"),
      "researcher": t("g.role.researcher"),
    };
    const ordenados = ctx.content.projects.slice()
      .sort((a, b) => (lidera(b) ? 1 : 0) - (lidera(a) ? 1 : 0)
        || Number(b.from) - Number(a.from));
    const elegidos = Array.isArray(sel.projects)
      ? ordenados.filter((x) => sel.projects.includes(idProy(x)))
      : (sel.projects ? ordenados.slice(0, 6) : []);
    if (elegidos.length) {
      const ahora = new Date().getFullYear();
      const eur = euros();
      bloques.push(barra(t("cv.proj"),
        `${elegidos.length} / ${ctx.content.projects.length}`));
      elegidos.forEach((x) => {
        const X = x[ctx.lang] || {};
        const vivo = x.live !== undefined ? x.live : Number(x.to) >= ahora;
        const titulo = [];
        if (x.acronym) titulo.push({ text: `${x.acronym}  `, bold: true,
                                     color: vivo ? NARANJA : AZUL });
        titulo.push({ text: X.title || "", bold: true });
        const pie = [papel[x.role] || "", x.funder || ""];
        if (x.amount) pie.push(eur.format(Number(x.amount))
          + (x.amount_basis === "uva" ? ` (${t("pr.uva")})` : ""));
        bloques.push({
          unbreakable: true,
          margin: [0, 0, 0, 6],
          columns: [
            { text: `${x.from}–${x.to}`, width: 54, fontSize: 8.2,
              color: vivo ? NARANJA : APAGADO, bold: vivo },
            { stack: [
              { text: titulo, fontSize: 9 },
              { text: pie.filter(Boolean).join("   ·   "), style: "meta" },
            ] },
          ],
        });
      });
    }

    // La estancia, cuando se pide: cuatro lineas, no mas.
    if (hay(sel, "stay")) bloques.push(...cvEstancia());

    // Docencia y supervision, en cifras y en dos renglones
    if (sel.teaching) {
      bloques.push(barra(t("teach.h"), null, { color: AZUL, fondo: AZUL_BG }));
      const cifrasDoc = ctx.content.teaching_figures;
      if (cifrasDoc) {
        bloques.push(cvLinea(cifrasDoc.items
          .map((x) => [fmt.format(x.value), t(x.key).toLowerCase()])));
      }
      const sup = [[ctx.content.theses.length, t("sup.h.phd").toLowerCase()]];
      ["tfm", "tfg", "prac"].forEach((kind) => {
        const n = (ctx.content.tfgs || [])
          .filter((x) => x.kind === kind).length;
        if (n) sup.push([n, t("sup.h." + kind).toLowerCase()]);
      });
      bloques.push(cvLinea(sup));
      const fuera = ctx.content.teaching_abroad;
      if (fuera && (fuera.items || []).length) {
        const horas = fuera.items.reduce((a, x) => a + (x.hours || 0), 0);
        bloques.push(cvLinea([[t("teach.hours").replace("{n}", horas),
                               t("teach.abroad").toLowerCase()]]));
      }
    }
    const pid = ctx.content.teaching_projects;
    if (pid && Array.isArray(sel.pid)) {
      // Elegidos uno a uno: se citan, no se resumen.
      const suyos = pid.items.filter((x) => sel.pid.includes(idPid(x)));
      if (suyos.length) {
        bloques.push(barra(t("pid.h"), suyos.length));
        suyos.forEach((x) => {
          const nota = x.rating ? `${t("pid.rated")} ${x.rating}`
            : (x.score ? t("pid.score").replace("{n}", x.score) : "");
          bloques.push({
            unbreakable: true,
            margin: [0, 0, 0, 5],
            columns: [
              { text: x.course, width: 44, fontSize: 8.2, color: APAGADO },
              { stack: [
                { text: x[ctx.lang], fontSize: 9, bold: true },
                { text: [x.call, x.ips ? ips(x) : "", nota]
                    .filter(Boolean).join("   ·   "), style: "meta" },
              ] },
            ],
          });
        });
      }
    } else if (pid && sel.pid) {
      bloques.push({
        text: [
          { text: t("atenea.h"), bold: true },
          { text: " — " + t("cv.atenea").replace("{n}", pid.items.length),
            color: SUAVE },
        ],
        style: "cuerpo", margin: [0, 5, 0, 0],
      });
    }

    // Reconocimiento: los premios recientes y la propiedad industrial
    const permitidos = ctx.content.awards_confirmed_by_cv || [];
    const premios = [
      ...(ctx.profile.awards || [])
        .filter((a) => a.confirmed
          || permitidos.some((aguja) => a.text.includes(aguja)))
        .map((a) => ({ year: a.year, text: enIngles(a.text) })),
      ...(ctx.content.awards_extra || [])
        .map((a) => ({ year: a.year, text: a[ctx.lang] })),
    ].sort((a, b) => (b.year || 0) - (a.year || 0));

    const suyosPremios = Array.isArray(sel.awards)
      ? premios.filter((a) => sel.awards.includes(idPremio(a)))
      : (sel.awards ? premios.slice(0, 4) : []);
    if (suyosPremios.length) {
      bloques.push(barra(t("rec.h"),
        `${suyosPremios.length} / ${premios.length}`));
    }
    suyosPremios.forEach((a) => {
      bloques.push({
        unbreakable: true,
        margin: [0, 0, 0, 5],
        columns: [
          { text: String(a.year || "—"), width: 34, fontSize: 8.6,
            bold: true, color: NARANJA },
          { text: a.text, style: "cuerpo" },
        ],
      });
    });
    const patentes = hay(sel, "ip") ? (ctx.content.patents || []) : [];
    const soft = hay(sel, "ip") ? (ctx.content.ip || []) : [];
    if (patentes.length || soft.length) {
      const resumen = [];
      patentes.forEach((x) => resumen.push(
        [1, `${t("rec.patent").toLowerCase()} (${x.number})`]));
      if (soft.length) resumen.push([soft.length,
        t("rec.ip.soft").toLowerCase()]);
      const tools = hay(sel, "ip") ? ((ctx.content.tools || {}).items || []) : [];
      tools.forEach((x) => resumen.push([1, (x.es || x.en || {}).name || ""]));
      bloques.push(cvLinea(resumen));
    }

    if (hay(sel, "memb")) bloques.push(...pertenencias(sel.memb));
    if (hay(sel, "service")) bloques.push(...cvServicio(sel.service));
    if (hay(sel, "outreach")) bloques.push(...cvDivulgacion(sel.outreach));

    // Colofon: de donde salen los numeros y donde esta todo lo demas
    // Colofon corto: el largo del dosier se comia dos lineas mas y
    // empujaba el documento a una tercera pagina.
    const comoVa = m.wos || ctx.content.wos || {};
    bloques.push(regla(FILETE, 0.5, 13, 6));
    bloques.push({
      text: [
        { text: t("cv.full").replace("{n}", fmt.format(m.jcr_articles)) + " " },
        { text: t("cv.note").replace("{date}",
            comoVa.as_of ? fechaLarga(comoVa.as_of) : "—")
            .replace("{url}", URL_SITIO) },
      ],
      style: "colofon",
    });
    return bloques;
  }

  /* ── el inventario ───────────────────────────────────────── */

  /* Todo lo que puede entrar en el curriculum, pieza a pieza, para que
     la pagina del curriculum lo pinte. Sale de aqui y no de alli para
     que no haya dos listas que mantener: la que se ve y la que se
     imprime son la misma. "on" marca lo que lleva el curriculum de
     serie. */
  function inventario(contexto) {
    ctx = contexto;
    const porDefecto = cvPorDefecto();
    const pubs = cvPubsOrdenadas();
    const deSerie = pubs.slice(0, CV_PUBS).map(idPub);

    const lidera = (x) => x.role === "ip" || x.role === "co-ip"
      || x.role === "director";
    const proyectos = ctx.content.projects.slice()
      .sort((a, b) => (lidera(b) ? 1 : 0) - (lidera(a) ? 1 : 0)
        || Number(b.from) - Number(a.from));
    const proySerie = proyectos.slice(0, 6).map(idProy);

    const permitidos = ctx.content.awards_confirmed_by_cv || [];
    const premios = [
      ...(ctx.profile.awards || [])
        .filter((a) => a.confirmed
          || permitidos.some((aguja) => a.text.includes(aguja)))
        .map((a) => ({ year: a.year, text: enIngles(a.text) })),
      ...(ctx.content.awards_extra || [])
        .map((a) => ({ year: a.year, text: a[ctx.lang] })),
    ].sort((a, b) => (b.year || 0) - (a.year || 0));

    const pid = ((ctx.content.teaching_projects || {}).items || []);
    const divulga = ((ctx.content.outreach || {}).items || []);

    return [
      { clave: "summary", titulo: t("cv.pick.summary"), suelto: true,
        on: porDefecto.summary },
      { clave: "indic", titulo: t("cv.pick.indic"), suelto: true,
        on: porDefecto.indic },
      { clave: "metrics", titulo: t("cv.pick.metrics"), suelto: true,
        on: porDefecto.metrics },
      { clave: "lines", titulo: t("cv.pick.lines"), suelto: true,
        on: porDefecto.lines },
      { clave: "pubs", titulo: t("cv.pick.pubs"), on: porDefecto.pubs,
        items: pubs.map((p) => ({
          id: idPub(p),
          texto: p.title,
          pie: [p.journal, p.year, p.top_decile ? "D1" : p.quartile]
            .filter(Boolean).join("  ·  "),
          on: deSerie.includes(idPub(p)),
        })) },
      { clave: "projects", titulo: t("cv.pick.projects"),
        on: porDefecto.projects,
        items: proyectos.map((x) => ({
          id: idProy(x),
          texto: [x.acronym, (x[ctx.lang] || {}).title].filter(Boolean)
            .join(" — "),
          pie: [t("pr." + (x.role === "co-ip" ? "coip" : x.role))
                  || x.role,
                x.funder, `${x.from}–${x.to}`].filter(Boolean)
            .join("  ·  "),
          on: proySerie.includes(idProy(x)),
        })) },
      { clave: "stay", titulo: t("cv.pick.stay"), suelto: true,
        on: porDefecto.stay },
      { clave: "teaching", titulo: t("cv.pick.teaching"), suelto: true,
        on: porDefecto.teaching },
      { clave: "pid", titulo: t("cv.pick.pid"), on: porDefecto.pid,
        items: pid.map((x) => ({
          id: idPid(x),
          texto: x[ctx.lang],
          pie: [x.call, x.course, x.rating
            ? `${t("pid.rated")} ${x.rating}`
            : (x.score ? t("pid.score").replace("{n}", x.score) : "")]
            .filter(Boolean).join("  ·  "),
          on: false,
        })) },
      { clave: "awards", titulo: t("cv.pick.awards"), on: porDefecto.awards,
        items: premios.map((a, i) => ({
          id: idPremio(a), texto: a.text, pie: String(a.year || ""),
          on: i < 4,
        })) },
      { clave: "ip", titulo: t("cv.pick.ip"), suelto: true,
        on: porDefecto.ip },
      { clave: "memb", titulo: t("cv.pick.memb"), on: porDefecto.memb,
        items: ((ctx.content.memberships || {}).items || []).map((x) => ({
          id: idMemb(x),
          texto: `${(x[ctx.lang] || {}).role} — ${x.org}`,
          pie: x.since ? t("memb.since").replace("{y}", x.since) : "",
          on: true,
        })) },
      { clave: "service", titulo: t("cv.pick.service"),
        on: porDefecto.service,
        items: (ctx.content.service || []).map((x, i) => ({
          id: idServicio(x, i), texto: servicio(x), pie: "", on: true,
        })) },
      { clave: "outreach", titulo: t("cv.pick.outreach"),
        on: porDefecto.outreach,
        items: divulga.map((x) => ({
          id: idDivulga(x),
          texto: (x[ctx.lang] || {}).title,
          pie: [t("out." + x.kind), (x[ctx.lang] || {}).venue, x.org,
                String(x.date).slice(0, 4)].filter(Boolean).join("  ·  "),
          on: true,
        })) },
    ];
  }

  /* ── el documento ────────────────────────────────────────── */

  /* "dosier" o "cv". Lo mira la cabecera de seccion, que solo abre
     pagina en el dosier. */
  let modo = "dosier";

  function documento(recursos, cual, seleccion) {
    modo = cual === "cv" ? "cv" : "dosier";
    // Admite la foto suelta por compatibilidad con la pagina de
    // prueba, que llamaba a documento(dataUri).
    imagenes = typeof recursos === "string"
      ? { retrato: recursos, atenea: "" }
      : { retrato: "", atenea: "", ...(recursos || {}) };
    const img = imagenes.retrato;

    return {
      pageSize: "A4",
      pageMargins: [52, 46, 52, 56],
      info: {
        title: `Javier Gómez Pilar — `
          + `${modo === "cv" ? t("pdf.kicker.cv") : t("pdf.kicker")}`,
        author: "Javier Gómez Pilar",
        subject: t("hero.eyebrow"),
      },
      content: modo === "cv" ? cvContenido(img, seleccion) : [
        identidad(img),
        cifras(),
        indice(),
        ...investigacion(),
        ...publicaciones(),
        ...proyectos(),
        ...docencia(),
        ...reconocimiento(),
        ...contacto(),
      ],
      // Una cabecera de sección sola al pie de la página no dice
      // nada: si no le caben detrás unas cuantas líneas, se baja
      // entera a la siguiente.
      pageBreakBefore: (nodo, siguientes) =>
        nodo.headlineLevel === 1 && siguientes.length > 0
        && siguientes.length < 3,
      footer: (pagina, total) => (pagina === 1 ? null : {
        margin: [52, 16, 52, 0],
        columns: [
          { text: `Javier Gómez Pilar · `
              + `${modo === "cv" ? t("pdf.kicker.cv") : t("pdf.kicker")}`,
            style: "pie" },
          { text: `${pagina} / ${total}`, style: "pie", alignment: "right" },
        ],
      }),
      defaultStyle: { font: "Roboto", fontSize: 9, color: TINTA,
                      lineHeight: 1.3 },
      styles: {
        cita: { fontSize: 10.5, italics: true, color: SUAVE,
                lineHeight: 1.5, alignment: "center" },
        firma: { fontSize: 7, characterSpacing: 1.4, color: APAGADO,
                 alignment: "center", margin: [0, 6, 0, 0] },
        kicker: { fontSize: 7.5, bold: true, characterSpacing: 1.8,
                  color: AZUL },
        nombre: { fontSize: 29, bold: true, margin: [0, 2, 0, 5] },
        cargo: { fontSize: 13, bold: true, margin: [0, 0, 0, 5] },
        afiliacion: { fontSize: 9, color: SUAVE, lineHeight: 1.45 },
        eyebrow: { fontSize: 7.2, characterSpacing: 1.1, color: APAGADO,
                   margin: [0, 9, 0, 0] },
        cifraPie: { fontSize: 6.6, characterSpacing: .9, color: APAGADO,
                    margin: [0, 3, 0, 0] },
        colofon: { fontSize: 7.4, color: APAGADO, lineHeight: 1.5 },
        lede: { fontSize: 10.2, color: SUAVE, lineHeight: 1.4,
                margin: [0, 0, 0, 12] },
        grupoH: { fontSize: 10, bold: true },
        tablaH: { fontSize: 7.4, characterSpacing: 1.2, color: APAGADO,
                  margin: [0, 0, 0, 4] },
        cuerpo: { fontSize: 9, lineHeight: 1.35 },
        meta: { fontSize: 8.1, color: APAGADO, lineHeight: 1.35 },
        num: { fontSize: 7.6, color: AZUL_CLARO, bold: true,
               margin: [0, 1.5, 0, 0] },
        ref: { fontSize: 8.7, lineHeight: 1.3 },
        lineaH: { fontSize: 11, bold: true },
        senales: { fontSize: 7.3, characterSpacing: 1, color: NARANJA },
        cuando: { fontSize: 7.6, characterSpacing: .8, margin: [0, 0, 0, 3] },
        proyH: { fontSize: 10.2, bold: true, margin: [0, 0, 0, 3] },
        papel: { fontSize: 7.5, characterSpacing: .9, margin: [0, 0, 0, 3] },
        pie: { fontSize: 7.2, color: APAGADO },
      },
    };
  }

  /* ── carga y descarga ────────────────────────────────────── */

  let cargando = null;

  /* Huellas de los dos ficheros (las de cdnjs, comprobadas
     descargandolos): si alguien los alterase en el CDN, el navegador no
     los ejecutaria. Al cambiar VERSION hay que cambiarlas tambien. */
  const SRI = {
    "pdfmake.min.js": "sha512-axXaF5grZBaYl7qiM6OMHgsgVXdSLxqq0w7F4CQxuFyrcPmn0JfnqsOtYHUun80g6mRRdvJDrTCyL8LQqBOt/Q==",
    "vfs_fonts.js": "sha512-nNkHPz+lD0Wf0eFGO0ZDxr+lWiFalFutgVeGkPdVgrG4eXDYUnhfEj9Zmg1QkrJFLC0tGs8ZExyU/1mjs4j93w==",
  };

  function carga(url) {
    return new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = url;
      s.integrity = SRI[url.split("/").pop()] || "";
      s.crossOrigin = "anonymous";
      s.onload = ok;
      s.onerror = () => mal(new Error(url));
      document.head.appendChild(s);
    });
  }

  /* Dos megas de librería: se piden la primera vez que se pulsa el
     botón, no al cargar la página. */
  function libreria() {
    if (window.pdfMake?.vfs) return Promise.resolve();
    if (!cargando) {
      cargando = carga(`${BASE}/pdfmake.min.js`)
        .then(() => carga(`${BASE}/vfs_fonts.js`))
        .catch((err) => { cargando = null; throw err; });
    }
    return cargando;
  }

  function nombreFichero(cual) {
    const hoy = new Date().toISOString().slice(0, 10);
    const que = cual === "cv" ? "CV" : "Dosier";
    return `Javier-Gomez-Pilar-${que}-${ctx.lang}-${hoy}.pdf`;
  }

  function genera(contexto, cual, seleccion) {
    ctx = contexto;
    if (!ctx?.content || !ctx?.profile) {
      return Promise.reject(new Error("sin datos"));
    }
    return Promise.all([libreria(), foto(), silueta(RUTA_ATENEA, AZUL)])
      .then(([, retrato, atenea]) => {
        window.pdfMake
          .createPdf(documento({ retrato, atenea }, cual, seleccion))
          .download(nombreFichero(cual));
      });
  }

  // document(), foto() y setCtx() los usa la comprobación del PDF.
  window.JGPPdf = {
    generate: genera,
    // El checklist del curriculum se dibuja con esta lista, que es la
    // misma que arma el documento.
    piezas: CV_PIEZAS,
    porDefecto: cvPorDefecto,
    inventario,
    document: documento,
    foto,
    silueta,
    RUTA_ATENEA,
    setCtx: (c) => { ctx = c; },
  };
})();
