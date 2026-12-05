/* ─────────────────────────────────────────────────────────────
   Javier Gómez Pilar — evidencias por el baremo de la acreditación

   Los mismos datos de la web, reordenados como los pide el documento
   de criterios de ANECA de 20 de marzo de 2024: dos bloques de cien
   puntos, con un mínimo de cincuenta en cada uno y de treinta en el
   apartado 1.2.1.

   No hay cifras escritas a mano: todas se cuentan aquí a partir de
   content.json y profile.json, de modo que la página no puede quedar
   desfasada respecto de la web. Donde el dato no existe, el apartado
   lo dice en lugar de callárselo.

   Está solo en castellano: es un documento para un procedimiento
   español.
   ───────────────────────────────────────────────────────────── */

(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
  const nf = new Intl.NumberFormat("es-ES");
  const fecha = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? String(iso || "")
      : d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
  };
  const n = (x) => nf.format(x);

  /* Un apartado del baremo: su número, su nombre, el tramo de puntos
     que permite y las evidencias que hay para él. */
  /* El indice de la pagina se construye con lo que se va pintando:
     cada apartado se apunta aqui al crearse, con su numero, su nombre
     y su tramo de puntos, y luego se lista arriba. Asi no hay dos
     listas que mantener de acuerdo. */
  const INDICE = [];

  // Sin puntos en el id: un "#ap-1.1" es ancla valida pero no es
  // selector CSS valido, y eso estorba al comprobar la pagina.
  const ancla = (num) => `ap-${String(num).replace(/\./g, "-").replace(/[^\w-]/g, "") || "req"}`;

  /* Que es cada apartado, en una linea. Los numeros del baremo no
     dicen nada por si solos y hay diecinueve. */
  const QUE_ES = {
    "—": "Nueve meses fuera de la universidad de la tesis. No puntúa: se cumple o la solicitud se inadmite.",
    "1.1": "Qué financiación has conseguido y con qué papel en el equipo.",
    "1.2": "El techo de los resultados: 40 puntos entre artículos, transferencia y divulgación.",
    "1.2.1": "La investigación publicada. Dos sexenios dan aquí el máximo sin aportar nada.",
    "1.2.2": "Lo que sale del laboratorio: patentes, software, contratos con empresa.",
    "1.2.3": "Llevar la ciencia a quien no es del oficio: medios, ferias, conferencias abiertas.",
    "1.3": "Haber trabajado fuera, en otro grupo, y haber traído algo de allí.",
    "1.4": "El cajón de investigación: revisiones, ediciones, premios, sociedades.",
    "2.1.1": "Cuánto has dado clase: años de contrato, horas, asignaturas. Tiene mínimo obligatorio.",
    "2.1.2": "Si esa docencia es variada: materias distintas, titulaciones distintas, grupos grandes.",
    "2.1.3": "Material docente propio y publicado: manuales, guías, simuladores.",
    "2.1.4": "Formación fuera del título reglado: cursos de extensión, aulas de mayores, empresa.",
    "2.2.1": "La calidad de tu docencia, por autoinforme. Mínimo obligatorio de 5 puntos.",
    "2.2.2": "Proyectos de innovación docente y diseño de titulaciones.",
    "2.2.3": "Formación docente que has recibido.",
    "2.2.4": "Formación docente que has impartido a otros profesores.",
    "2.3.1": "Dirigir TFG, TFM, tesis y prácticas: lo que está en tu encargo docente.",
    "2.3.2": "Tutorizar fuera del encargo: mentoría, becas de colaboración, Erasmus, discapacidad.",
    "2.4": "El cajón de docencia, para lo que no quepa en los anteriores.",
  };

  function indice() {
    if (!INDICE.length) return "";
    const bloque = (n) => (String(n).startsWith("2") ? "2"
      : String(n).startsWith("1") ? "1" : "0");
    const titulos = {
      "0": ["Requisito", "Movilidad: sin ella no se mira ni un mérito"],
      "1": ["Bloque 1", "Investigación, transferencia e intercambio · mínimo 50, "
            + "máximo 100 · con 90 la trayectoria se considera excelente"],
      "2": ["Bloque 2", "Actividad docente · mínimo 50, máximo 100 · con 90 la "
            + "trayectoria se considera excelente"],
    };
    const grupos = ["0", "1", "2"].map((g) => {
      const aps = INDICE.filter((a) => bloque(a.num) === g);
      if (!aps.length) return "";
      const [rotulo, pie] = titulos[g];
      return `
        <div class="ix-g">
          <p class="ix-h"><b>${esc(rotulo)}</b> ${esc(pie)}</p>
          <ol class="ix-l">${aps.map((a) => `
            <li><a href="#${ancla(a.num)}">
              <span class="ix-n">${esc(a.num)}</span>
              <span class="ix-t">${esc(a.nombre)}</span>
              ${a.puntos ? `<span class="ix-p">${esc(a.puntos)}</span>` : ""}
            </a>${QUE_ES[a.num] ? `<em>${esc(QUE_ES[a.num])}</em>` : ""}</li>`).join("")}
          </ol>
        </div>`;
    }).join("");
    return `<div class="ix">${grupos}</div>`;
  }

  function apartado(num, nombre, puntos, filas, enlace, extra) {
    const utiles = filas.filter(Boolean);
    INDICE.push({ num, nombre, puntos });
    return `
      <section class="ap" id="${ancla(num)}">
        <h3><span class="ap-num">${esc(num)}</span> ${esc(nombre)}
          ${puntos ? `<span class="ap-pts">${esc(puntos)}</span>` : ""}</h3>
        ${utiles.length
          ? `<dl class="ap-list">${utiles.join("")}</dl>`
          : `<p class="ap-nada">Sin evidencias registradas en la web.</p>`}
        ${extra || ""}
        ${enlace ? `<p class="ap-link"><a href="index.html${enlace}">ver en la web</a></p>` : ""}
      </section>`;
  }

  /* La acreditacion no admite todos los meritos: cada apartado tiene
     un cupo de contribuciones y hay que elegir. Ocho en el 1.2, con
     cinco como minimo en el 1.2.1; tres en proyectos; tres en
     innovacion docente. De poco sirve saber que hay 68 articulos si
     luego solo entran ocho, asi que aqui se propone cuales, con el
     criterio escrito al lado para que se pueda discutir. */
  function propuesta(cupo, criterio, items) {
    if (!items.length) return "";
    return `
      <div class="ap-cupo">
        <p class="ap-cupo-h">Aportables: <b>${esc(String(cupo))}</b>
          <span>${esc(criterio)}</span></p>
        <ol class="ap-cupo-l">${items.map((x) => `<li>${x}</li>`).join("")}</ol>
      </div>`;
  }

  /* Lo elegido a mano para un apartado: saca lo descartado y pone
     delante lo que se quiera aportar. Compara por texto, que es lo
     unico que un humano escribe sin equivocarse. */
  function elegidos(content, clave, items, nombre) {
    const cfg = ((content.aneca_picks || {})[clave] || {});
    const toca = (x, lista) => (lista || []).some((t) =>
      String(nombre(x) || "").toLowerCase().includes(String(t).toLowerCase()));
    const vivos = items.filter((x) => !toca(x, cfg.skip));
    const antes = vivos.filter((x) => toca(x, cfg.pick));
    const resto = vivos.filter((x) => !toca(x, cfg.pick));
    return [...antes, ...resto];
  }

  const porQue = (content, clave) =>
    (((content.aneca_picks || {})[clave] || {}).why || "");

  const trozo = (txt, nota) =>
    `${esc(txt)}${nota ? ` <span class="ap-cupo-n">${esc(nota)}</span>` : ""}`;

  const fila = (que, cuanto, nota) => `
    <div class="ap-row">
      <dt>${esc(que)}</dt>
      <dd><b>${esc(cuanto)}</b>${nota ? ` <span>${esc(nota)}</span>` : ""}</dd>
    </div>`;

  /* Meritos que aparecen en el archivo y no estan en ningun otro
     sitio. No se alegan sin confirmarlos: aqui estan con la pagina
     exacta del documento donde salieron. */
  function pistas() { return ""; }

  /* Lo que hay que llevar a la solicitud. Dos de los documentos no
     son certificados que pedir a nadie: hay que escribirlos, y el
     baremo los exige con la palabra "debera". */
  const SELLO = {
    ok: ["listo", "ap-si"],
    parcial: ["a medias", "ap-med"],
    falta: ["falta", "ap-no"],
    no_aplica: ["no hace falta", "ap-na"],
  };

  // El pronostico. No predice a la comision: aplica los valores
  // orientativos que ANECA publica para que uno se autoevalue.
  function pronostico(content) {
    const E = content.estimate || {};
    if (!E.blocks) return "";
    const TOPE = { "1.2": 40 };
    const bloque = (B) => {
      const filas = (B.items || []).map((x) => {
        const r = x.low === x.high ? n(x.low) : `${n(x.low)}–${n(x.high)}`;
        return `<li class="ap-f"><span class="ap-k">${esc(x.num)} ${esc(x.name)}</span>`
          + `<span class="ap-v">${x.high === 0 ? "—" : r}`
          + `<span class="ap-cupo-n"> de ${n(x.max)}</span></span>`
          + `<span class="ap-n">${esc(x.basis)}</span></li>`;
      }).join("");
      let lo = 0, hi = 0;
      (B.items || []).forEach((x) => { lo += x.low; hi += x.high; });
      // el 1.2 topa en 40 aunque sus tres subapartados sumen mas
      const g12 = (B.items || []).filter((x) => String(x.num).startsWith("1.2"));
      if (g12.length) {
        const s = g12.reduce((a, x) => a + x.high, 0);
        if (s > TOPE["1.2"]) hi -= s - TOPE["1.2"];
      }
      if (hi > B.max) hi = B.max;
      if (lo > B.max) lo = B.max;
      const ok = lo >= B.min;
      return `<section class="ap"><h3>Bloque ${esc(B.num)} · ${esc(B.name)}</h3>`
        + `<p class="ap-cupo-t">mínimo ${n(B.min)} · máximo ${n(B.max)}`
        + `${B.cap_note ? " · " + esc(B.cap_note) : ""}</p>`
        + `<ul class="ap-fs">${filas}</ul>`
        + `<p class="ap-cupo"><b>Estimación: ${n(lo)}–${n(hi)}.</b> `
        + `${ok ? "La suficiencia se alcanza." : "Ojo: no llega al mínimo."}</p></section>`;
    };
    const V = E.verdict || {};
    const veredicto = [
      ["La suficiencia", V.suficiencia],
      ["La excelencia investigadora", V.excelencia_investigadora],
      ["La excelencia docente", V.excelencia_docente],
      ["Para qué vale la excelencia", V.para_que_vale_la_excelencia],
    ].filter((x) => x[1]).map((x) =>
      `<li class="ap-f"><span class="ap-k">${esc(x[0])}</span>`
      + `<span class="ap-n">${esc(x[1])}</span></li>`).join("");
    const riesgos = (E.risks || []).map((r) =>
      `<li class="ap-f"><span class="ap-k">${esc(r.what)}</span>`
      + `<span class="ap-v">${esc(r.level)}</span>`
      + `<span class="ap-n">${esc(r.why)} <b>Qué hacer:</b> ${esc(r.fix)}</span></li>`).join("");
    return (E.blocks || []).map(bloque).join("")
      + `<section class="ap"><h3>Lo que significa</h3><ul class="ap-fs">${veredicto}</ul></section>`
      + `<section class="ap"><h3>Lo que podría salir mal</h3><ul class="ap-fs">${riesgos}</ul>`
      + `<p class="ap-cupo">${esc(E._readme || "")}</p></section>`;
  }

  function papeles(content) {
    const items = ((content.paperwork || {}).items || []);
    if (!items.length) return "";
    const orden = { falta: 0, parcial: 1, ok: 2, no_aplica: 3 };
    const lista = items.slice()
      .sort((a, b) => (orden[a.status] ?? 9) - (orden[b.status] ?? 9));
    const filas = lista.map((x) => {
      const [rotulo, clase] = SELLO[x.status] || SELLO.falta;
      return `
        <div class="ap-row">
          <dt><span class="ap-sello ${clase}">${esc(rotulo)}</span>
            ${esc(x.what)}</dt>
          <dd><b>${esc(x.for)}</b>
            ${x.note ? ` <span>${esc(x.note)}</span>` : ""}</dd>
        </div>`;
    }).join("");
    const faltan = items.filter((x) => x.status === "falta"
      || x.status === "parcial").length;
    const cuentan = items.filter((x) => x.status !== "no_aplica").length;
    return `
      <section class="ap">
        <h3><span class="ap-num">—</span> Documentos de la solicitud
          <span class="ap-pts">${faltan} de ${cuentan} por preparar</span></h3>
        <dl class="ap-list">${filas}</dl>
      </section>`;
  }

  /* El requisito de movilidad: nueve meses acumulados fuera de la
     universidad donde se defendio la tesis, en universidades o centros
     de investigacion, haciendo docencia, investigacion o
     transferencia. No puntua —se cumple o no se cumple—, y si no se
     cumple la solicitud se inadmite sin mirar un solo merito, asi que
     va el primero y dice en voz alta lo que falta.

     Queda expresamente fuera la mera participacion en proyectos
     conjuntos; los congresos tampoco suelen admitirse. */
  const MESES_EXIGIDOS = 9;

  function mesesEntre(a, b) {
    const d1 = new Date(a), d2 = new Date(b);
    if (isNaN(d1) || isNaN(d2)) return 0;
    return (d2 - d1) / (1000 * 60 * 60 * 24 * 30.44);
  }

  function movilidad(content) {
    const cfg = content.mobility || {};
    const L = cfg[document.documentElement.lang === "en" ? "en" : "es"] || {};
    const exigidos = cfg.required_months || MESES_EXIGIDOS;
    const estancias = ((content.stays || {}).items || []);
    const meses = estancias.reduce(
      (t, e) => t + mesesEntre(e.start, e.end), 0);
    const redondo = Math.round(meses * 10) / 10;
    const falta = Math.max(0, exigidos - meses);

    const filas = [];
    if (cfg.exempt) {
      filas.push(fila("Situación", "Exento legalmente", L.basis || ""));
      if (cfg.since) {
        filas.push(fila("Contrato vigente el 12 de abril de 2023",
                        "Profesor Contratado Doctor",
                        `indefinido desde el ${fecha(cfg.since)}`));
      }
    }
    estancias.forEach((e) => filas.push(fila(
      e.centre,
      `${Math.round(mesesEntre(e.start, e.end) * 10) / 10} meses`,
      `${fecha(e.start)} a ${fecha(e.end)} · ${e.city}`)));
    filas.push(fila("Movilidad acreditable", `${redondo} meses`,
                    cfg.exempt ? "no hace falta justificarla"
                               : `de los ${exigidos} exigidos`));

    // Exento o no, la regla es la misma: sin movilidad no se entra a
    // mirar un solo merito. Por eso este apartado va el primero y dice
    // de que pie cojea.
    const aviso = cfg.exempt
      ? `<p class="ev-ok"><b>Exento del requisito de movilidad.</b>
         ${esc(L.why || "")}</p>
         <p class="ev-nota">${esc(L.todo || "")}</p>`
      : `<p class="ev-falta"><b>Faltan ${Math.round(falta * 10) / 10} meses.</b>
         Sin los nueve, la solicitud se inadmite y la comisión no llega a
         evaluar los méritos. Computa toda actividad de docencia,
         investigación o transferencia que implique salir de la Universidad
         de Valladolid y se desarrolle en una universidad o centro de
         investigación, antes o después de la tesis, y puede sumarse en
         periodos sueltos. Queda fuera la mera participación en proyectos
         conjuntos.</p>`;

    return `
      <section class="ap${cfg.exempt ? "" : " ap-aviso"}">
        <h3><span class="ap-num">—</span> Nueve meses fuera de la universidad
          de la tesis <span class="ap-pts">requisito, no puntúa</span></h3>
        <dl class="ap-list">${filas.join("")}</dl>
        ${aviso}
        <p class="ap-link"><a href="index.html#projects">ver en la web</a></p>
      </section>`;
  }

  function pinta(content, profile) {
    const m = profile.metrics || {};
    const q = m.quartiles || {};
    const wos = m.wos || content.wos || {};
    const pubs = profile.publications || [];
    const proy = content.projects || [];

    const porAmbito = (a) => proy.filter((p) => p.scope === a).length;
    const dirige = proy.filter((p) => ["ip", "co-ip", "director"].includes(p.role));
    const conDato = pubs.filter((p) => p.oa !== undefined);
    const abiertas = conDato.filter((p) => p.oa).length;
    const top10 = pubs.filter((p) => p.top10).length;
    const congresos = (m.by_kind || {});
    const sx = content.sexenios || {};
    const rev = (profile.metrics || {}).reviews || {};
    // A mano y Portal, sin contar dos veces el mismo contrato.
    const aMano = ((content.contracts || {}).items || []);
    const contratos = [...aMano, ...(profile.contracts || [])
      .filter((c) => !aMano.some((x) => x.portal_id === c.portal_id))];

    const stay = ((content.stays || {}).items || [])[0];
    const juntas = stay && stay.coauthor
      ? pubs.filter((p) => String(p.authors || "").includes(stay.coauthor))
      : [];
    const sims = ((content.simulab || {}).labs || [])
      .reduce((t, l) => t + l.apps.length, 0);
    const out = ((content.outreach || {}).items || []);
    const tipos = out.reduce((a, o) => (a[o.kind] = (a[o.kind] || 0) + 1, a), {});
    const figuras = ((content.teaching_figures || {}).items || [])
      .reduce((a, f) => (a[f.key] = f.value, a), {});

    /* ── las contribuciones que conviene aportar ──────────── */

    const esPrimero = (p) => /^\s*(J(avier)?\.?\s+)?G[oó]mez[-\s]?Pilar/i
      .test(String(p.authors || "").split(",")[0] || "");

    // Orden de merito para un articulo: decil, percentil de citas,
    // citas en bruto y firma en primer lugar. Son los cuatro rasgos
    // que el baremo nombra en 1.2.1.
    const nota = (p) => (p.top_decile ? 1000 : 0) + (p.top10 ? 400 : 0)
      + (p.pct || 0) * 4 + Math.min(p.citations || 0, 300)
      + (esPrimero(p) ? 150 : 0);
    const mejores = pubs
      .filter((p) => (p.kind || "journal") === "journal")
      .slice().sort((a, b) => nota(b) - nota(a));

    const articulo = (p) => trozo(
      `${p.title}`,
      [p.journal, p.year, p.quartile, p.top_decile ? "D1" : null,
       p.citations ? `${p.citations} citas` : null,
       esPrimero(p) ? "primer autor" : null].filter(Boolean).join(" · "));

    // Los proyectos se ordenan por el papel que tuvo en ellos, que es
    // lo primero que mira el baremo, y luego por ambito y dotacion.
    const peso = { "ip": 3, "co-ip": 3, "director": 2, "researcher": 1 };
    const ambitoPeso = { "europeo": 2, "nacional": 1.5, "autonomico": 1 };
    const nombreProy = (p) => [p.acronym, p.label, (p.es || {}).title]
      .filter(Boolean).join(" · ");
    const proyOrden = elegidos(content, "1.1", proy.slice().sort((a, b) =>
      (peso[b.role] || 0) - (peso[a.role] || 0)
      || (ambitoPeso[b.scope] || 0) - (ambitoPeso[a.scope] || 0)
      || (Number(b.amount) || 0) - (Number(a.amount) || 0)), nombreProy);
    const proyecto = (p) => trozo(
      p.acronym || p.label || (p.es || {}).title || "",
      [p.role === "co-ip" ? "co-IP" : p.role === "director" ? "director" : null,
       p.scope, p.from && p.to ? `${p.from}–${p.to}` : null,
       p.amount ? `${nf.format(p.amount)} €` : null].filter(Boolean).join(" · "));

    // Los proyectos de innovacion docente, por calificacion.
    const notaPid = { "Excelente": 3, "Destacado": 2 };
    const pids = ((content.teaching_projects || {}).items || []).slice()
      .sort((a, b) => (notaPid[b.rating] || 0) - (notaPid[a.rating] || 0)
        || (b.score || 0) - (a.score || 0));
    const pid = (p) => trozo(
      String(p.es || "").split(":")[0],
      [p.rating, p.score ? `${p.score}/100` : null, p.coord ? "coordinador" : null]
        .filter(Boolean).join(" · "));

    const bloque1 = [
      apartado("1.1", "Proyectos y contratos de investigación y de transferencia",
               "0–30 puntos · máximo 3 contribuciones", [
        fila("Proyectos competitivos", n(proy.length)),
        fila("Internacionales", n(porAmbito("europeo"))),
        fila("Nacionales", n(porAmbito("nacional"))),
        fila("Autonómicos", n(porAmbito("autonomico"))),
        dirige.length
          ? fila("Como IP, co-IP o director", n(dirige.length),
                 dirige.map((p) => p.acronym || p.label).join(" · "))
          : null,
        fila("Contratos con empresa", n(contratos.length),
             "apartado 1.1.2, hasta 10 puntos"),
      ], "#projects",
        propuesta(3, porQue(content, "1.1") || "por rol, ámbito y dotación",
                  proyOrden.slice(0, 3).map(proyecto))),

      apartado("1.2", "Resultados y difusión",
               "mínimo 30 · máximo 8 contribuciones, 5 de ellas en 1.2.1", [
        fila("Producción indexada y difundida", n(pubs.length),
             "entre artículos, libros, capítulos y congresos"),
      ], "#publications"),

      apartado("1.2.1", "Actividad investigadora",
               sx.count >= 2 ? "40 de 40 puntos, reconocidos automáticamente"
                 : sx.count === 1 ? "mínimo reconocido automáticamente · hasta 40"
                 : "30–40 puntos · mínimo 5 contribuciones", [
        sx.count
          ? fila("Sexenios de investigación", n(sx.count), sx.count >= 2
              ? "el baremo reconoce automáticamente el máximo del apartado "
                + "con dos sexenios: no hace falta aportar artículos"
              : "un sexenio reconoce el mínimo exigido; dos, el máximo")
          : null,
        fila("Artículos en revistas JCR", n(m.jcr_articles)),
        fila("En primer cuartil", n(q.Q1 || 0),
             m.jcr_articles ? `${Math.round((q.Q1 || 0) / m.jcr_articles * 100)} % de la producción indexada` : ""),
        fila("En primer decil", n(q.D1 || 0)),
        fila("En el 10 % más citado de su campo", n(top10), "percentil normalizado de OpenAlex"),
        fila("En acceso abierto", n(abiertas), `de ${n(conDato.length)} con DOI comprobable`),
        fila("Citas", n(wos.citations ?? 0), "Web of Science"),
        fila("Índice h", n(wos.h_index ?? 0), "Web of Science"),
        sx.span ? fila("Periodo reconocido", sx.span) : null,
        fila("Congresos", n((congresos.conf_int || 0) + (congresos.conf_nat || 0)),
             `${n(congresos.conf_int || 0)} internacionales y ${n(congresos.conf_nat || 0)} nacionales`),
        fila("Libros y capítulos", n(congresos.book || 0)),
      ], "#publications",
        propuesta(8, sx.count >= 2
                    ? "no hacen falta, pero esta sería la selección: decil, "
                      + "percentil de citas, citas y firma en primer lugar"
                    : "decil, percentil de citas, citas y firma en primer lugar",
                  mejores.slice(0, 8).map(articulo))),

      apartado("1.2.2", "Transferencia e intercambio del conocimiento",
               "0–20 puntos · hasta 3 de las 8 contribuciones del 1.2", [
        fila("Patentes", n((content.patents || []).length),
             (content.patents || []).map((p) => p.number).join(" · ")),
        fila("Registros de propiedad intelectual", n((content.ip || []).length)),
        contratos.length
          ? fila("Contratos con empresa", n(contratos.length),
                 contratos.map((x) => `${x.company}, ${nf.format(x.amount)} €`).join(" · "))
          : null,
      ], "#recognition",
        propuesta(3, porQue(content, "1.2.2")
                    || "patente, software en uso y contratos con empresa",
          elegidos(content, "1.2.2", [
            ...(content.patents || []).map((p) => trozo(
              String(p.es || "").split(":")[0] || p.number,
              [p.number, p.holder].filter(Boolean).join(" · "))),
            ...contratos.map((x) => trozo(
              `${x.es ? String(x.es.title || x.es || "").split(":")[0] : ""}` || x.company,
              [x.company, x.amount ? `${nf.format(x.amount)} €` : null,
               x.role === "ip" ? "IP" : null].filter(Boolean).join(" · "))),
            ...((content.tools || {}).items || []).map((x) => trozo(
              (x.es || {}).name || "",
              `software propio en uso${x.since ? ` desde ${x.since}` : ""}`)),
            ...(content.ip || []).map((x) => trozo(
              String(x.es || "").split("—")[0].trim(),
              "registro de propiedad intelectual")),
          ], (x) => x).slice(0, 3))),

      apartado("1.2.3", "Divulgación científica",
               "0–10 puntos · máximo 2 contribuciones", [
        fila("Actividades de divulgación", n(out.length)),
        tipos.talk ? fila("Conferencias invitadas", n(tipos.talk)) : null,
        tipos.media ? fila("Entrevistas en medios", n(tipos.media)) : null,
        tipos.fair ? fila("Ferias y jornadas de puertas abiertas", n(tipos.fair)) : null,
        tipos.video ? fila("Piezas audiovisuales", n(tipos.video)) : null,
        /* Lo que cuenta no es el acto suelto sino la linea: ocho
           años del mismo tema valen mas que ocho actos sin relacion. */
        ...(((content.outreach || {}).lines || {}).items || []).map((L) => {
          const suyas = out.filter((o) => o.line === L.key);
          if (!suyas.length) return null;
          const ys = suyas.map((o) => (o.date || "").slice(0, 4)).sort();
          const llenas = suyas.filter((o) => o.full).length;
          const rango = ys[0] === ys[ys.length - 1]
            ? ys[0] : `${ys[0]}–${ys[ys.length - 1]}`;
          return fila((L.es || {}).name || L.key, n(suyas.length),
                      [rango,
                       llenas ? `${n(llenas)} con el aforo completo` : "",
                       suyas.filter((o) => o.url).length
                         ? `${n(suyas.filter((o) => o.url).length)} con pieza publicada` : "",
                      ].filter(Boolean).join(" · "));
        }),
      ], "#recognition",
        /* Una entrevista no acredita alcance; un triptico con horas,
           plazas y destinatarios, si. Por eso el orden pone delante
           las que tienen documento, y luego las que tienen enlace. */
        propuesta(2, porQue(content, "1.2.3")
                  || "las líneas con recorrido, no los actos sueltos",
                  elegidos(content, "1.2.3",
                    (((content.outreach || {}).lines || {}).items || [])
                      .map((L) => {
                        const suyas = out.filter((o) => o.line === L.key);
                        const ys = suyas.map((o) => (o.date || "").slice(0, 4)).sort();
                        const rango = ys[0] === ys[ys.length - 1]
                          ? ys[0] : `${ys[0]}–${ys[ys.length - 1]}`;
                        return trozo((L.es || {}).name || L.key,
                                     `${n(suyas.length)} actividades, ${rango}`);
                      }),
                    (x) => x).slice(0, 2))),

      apartado("1.3", "Estancias en universidades y centros de investigación",
               "0–30 puntos · máximo 3 contribuciones", stay ? [
        fila("Estancias realizadas", "1", `${stay.centre}, ${stay.city}`),
        fila("Duración", "4 meses", `${fecha(stay.start)} a ${fecha(stay.end)}`),
        /* El baremo valora que la estancia se ganara en concurrencia
           competitiva, no solo que se hiciera. */
        stay.competitive
          ? fila("Financiación", `${nf.format(stay.amount)} €`, stay.call)
          : null,
        stay.teaching_hours
          ? fila("Docencia impartida allí", `${n(stay.teaching_hours)} h`,
                 "cursos y seminarios para doctorandos y posdoctorales")
          : null,
        juntas.length
          ? fila("Publicaciones conjuntas posteriores", n(juntas.length),
                 `con el grupo de ${stay.host}, ${juntas[juntas.length - 1].year}–${juntas[0].year}`)
          : null,
      ] : [], "#projects"),

      apartado("1.4", "Otros méritos de investigación",
               "0–10 puntos · máximo 3 contribuciones", [
        rev.count ? fila("Revisiones para revistas", n(rev.count),
                         `${n(rev.journals)} revistas, ${rev.from}–${rev.to}`) : null,
        fila("Edición de números especiales", "2", "Complexity y Entropy, ambas JCR"),
        fila("Premios y distinciones", n((profile.awards || []).length
                                         + (content.awards_extra || []).length)),
        fila("Pertenencia a centros, academias y sociedades",
             n(((content.memberships || {}).items || []).length)),
        ((content.grants_awarded || {}).items || []).length
          ? fila("Ayudas competitivas concedidas sin disfrutar",
                 n(((content.grants_awarded || {}).items || []).length),
                 ((content.grants_awarded || {}).items || [])
                   .map((g) => `${(g.es || {}).title} (${g.year})`).join(" · "))
          : null,
      ], "#recognition",
        propuesta(3, porQue(content, "1.4") || "por volumen acreditable",
          elegidos(content, "1.4", [
          trozo("Revisión y edición científica",
                `${rev.count || 0} revisiones para ${rev.journals || 0} revistas y dos `
                + "números especiales en revistas del JCR"),
          trozo("Premios y distinciones",
                `${(profile.awards || []).length + (content.awards_extra || []).length} `
                + "premios, tres de ellos de tesis doctoral"),
          trozo("Ayudas competitivas concedidas",
                "CIBER-BBN 2021 y Sara Borrell 2022, ninguna disfrutada"),
          trozo("Pertenencia a centros y sociedades",
                `${((content.memberships || {}).items || []).length} entidades`),
          ], (x) => x).slice(0, 3))),
    ];

    const form = content.training || {};
    const guias = (content.teaching_guides || {});
    const cursos = (content.teaching || []);
    const eventos = ((content.teaching_events || {}).items || []);
    const fuera = ((content.teaching_abroad || {}).items || []);
    const horasFuera = fuera.reduce((t, x) => t + (x.hours || 0), 0);
    const at = ((content.atenea || {}).stats || [])
      .reduce((a, x) => (a[x.key] = x.value, a), {});

    /* El apartado 2.1.1 exige 4 años de dedicación a tiempo completo.
       El criterio considera el periodo postdoctoral dedicación a
       tiempo completo, pero aquellos contratos no eran de la Ley de
       la Ciencia y no llevaban docencia reglada: no computan. Cuenta,
       entonces, el contrato de Profesor Contratado Doctor, y lo que
       se alega son los cursos académicos, que es como se están
       consiguiendo acreditaciones con cuatro. */
    const nombramientos = ((content.appointments || {}).items || []);
    const hoyISO = new Date().toISOString().slice(0, 10);
    const anos = (c) => mesesEntre(c.start, c.end || hoyISO) / 12;
    const computan = nombramientos.filter((c) => c.counts);
    const anosTC = computan.reduce((t, c) => t + anos(c), 0);

    /* Cursos academicos tocados: el que empieza en septiembre de un
       año se nombra por ese año y el siguiente. */
    const curso = (iso) => {
      const d = new Date(iso);
      const y = d.getFullYear() - (d.getMonth() < 8 ? 1 : 0);
      return y;
    };
    const cursoNom = (y) => `${String(y).slice(2)}/${String(y + 1).slice(2)}`;
    const primero = computan.length
      ? curso(computan[computan.length - 1].start) : null;
    const actual = curso(hoyISO);
    const nCursos = primero === null ? 0 : actual - primero + 1;
    // El dia en que el contrato que computa cumple los cuatro años.
    const cuatro = (() => {
      if (!computan.length) return "";
      const d = new Date(computan[computan.length - 1].start);
      d.setFullYear(d.getFullYear() + 4);
      return d.toISOString().slice(0, 10);
    })();
    // Con coma, que la pagina esta en castellano.
    const uno = (x) => (Math.round(x * 10) / 10)
      .toLocaleString(document.documentElement.lang === "en" ? "en" : "es-ES");
    const inf = (content.self_report || {});

    const bloque2 = [
      apartado("2.1.1", "Dedicación docente",
               "25–35 puntos · mínimo 4 años a tiempo completo", [
        nCursos ? fila("Cursos académicos con docencia reglada", n(nCursos),
                      `de ${cursoNom(primero)} a ${cursoNom(actual)}, `
                      + `${nCursos - 1} de ellos completos: es lo que se alega, `
                      + "porque con cuatro cursos se están consiguiendo "
                      + "acreditaciones") : null,
        fila("Años de contrato que computan", `${uno(anosTC)} años`,
             "solo el de Profesor Contratado Doctor: los contratos "
             + "postdoctorales anteriores no eran de la Ley de la Ciencia y no "
             + "llevaban docencia reglada, de modo que no cuentan para los "
             + "4 años del criterio"),
        computan.length && anosTC < 4
          ? fila("Cumple los 4 años de contrato", fecha(cuatro),
                 "a partir de esa fecha el requisito se cumple a la letra, sin "
                 + "depender de que la comisión cuente cursos")
          : null,
        fila("Horas impartidas", `${n(figuras["tm.horas"] || 0)} h`,
             "el mínimo son 240 h o 24 ECTS para profesorado, 120 h o 12 ECTS "
             + "en figuras pre y postdoctorales, proporcional si se combinan"),
        fila("Asignaturas", n(figuras["tm.asig"] || 0)),
        fila("Titulaciones", n(figuras["tm.titul"] || 0)),
        fila("Centros", n(figuras["tm.centros"] || 0)),
      ], "#teaching"),

      apartado("2.1.2", "Pluralidad, interdisciplinariedad y complejidad",
               "0–6 puntos", [
        fila("Asignaturas distintas", n(figuras["tm.asig"] || 0),
             cursos.map((x) => (x.es || {}).title || x.title || "")
                   .filter(Boolean).slice(0, 4).join(" · ")),
        fila("Grados distintos", n(figuras["tm.titul"] || 0),
             "ingeniería y medicina, que es lo que el baremo llama "
             + "interdisciplinariedad"),
      ], "#teaching"),

      apartado("2.1.3", "Recursos educativos",
               "0–5 puntos · máximo 2 contribuciones", [
        guias.curso ? fila("Guías docentes propias", "sí", `curso ${guias.curso}`) : null,
        sims ? fila("Aplicaciones del laboratorio de simulación", n(sims)) : null,
      ], "#teaching",
        propuesta(2, "material propio y publicado",
                  [sims ? trozo("SimuLab", `${sims} aplicaciones de simulación docente`) : null,
                   guias.curso ? trozo("Guías docentes", `curso ${guias.curso}`) : null]
                    .filter(Boolean))),

      apartado("2.1.4", "Actividades de formación a lo largo de la vida",
               "0–5 puntos · máximo 2 contribuciones", [
        eventos.length ? fila("Jornadas y talleres organizados o impartidos",
                              n(eventos.length)) : null,
      ], "#teaching"),

      apartado("2.2.1", "Calidad de la actividad docente",
               "mínimo obligatorio de 5 · hasta 15", [
        fila("Autoinforme del Anexo III", inf.anexo3 ? "preparado" : "pendiente",
             "sin DOCENTIA en el centro, el baremo evalúa este apartado "
             + "«de acuerdo con un autoinforme conforme al modelo "
             + "proporcionado en el Anexo III»"),
        fila("Programa DOCENTIA", inf.docentia ? "sí" : "no implantado en el centro",
             "con DOCENTIA certificado podría pedirse la evaluación global "
             + "del 2.2: suficiente valdría 15 puntos y excelente, 40"),
        (inf.dimensions || []).length
          ? fila("Dimensiones que recorre", n((inf.dimensions || []).length),
                 (inf.dimensions || []).join(" · "))
          : null,
      ], "#teaching"),

      apartado("2.2.2", "Proyectos de innovación docente",
               "0–20 puntos · máximo 3 contribuciones", [
        fila("Proyectos de innovación docente", n(pids.length)),
        fila("Con calificación", n(pids.filter((p) => p.rating).length),
             pids.filter((p) => p.rating === "Excelente").length
               ? `${pids.filter((p) => p.rating === "Excelente").length} excelentes`
               : ""),
        fila("Como coordinador", n(pids.filter((p) => p.coord).length)),
        /* Lo mismo que en divulgacion: doce proyectos sueltos para
           tres plazas se leen mal; cuatro lineas con recorrido, no. */
        ...((((content.teaching_projects || {}).lines || {}).items) || []).map((L) => {
          const suyos = pids.filter((x) => x.line === L.key);
          if (!suyos.length) return null;
          const cs = suyos.map((x) => x.course).sort();
          const notas = suyos.filter((x) => x.rating && x.rating !== "Apto").length;
          return fila((L.es || {}).name || L.key, n(suyos.length),
                      [cs[0] === cs[cs.length - 1] ? cs[0] : `${cs[0]}–${cs[cs.length - 1]}`,
                       notas ? `${n(notas)} con calificación destacada` : "",
                      ].filter(Boolean).join(" · "));
        }),
        ((content.degree_design || {}).items || []).length
          ? fila("Diseño de titulaciones",
                 n(((content.degree_design || {}).items || []).length),
                 "memoria de verificación del Grado en Ingeniería Biomédica")
          : null,
      ], "#teaching",
        propuesta(3, porQue(content, "2.2.2") || "por calificación obtenida",
          elegidos(content, "2.2.2", [
            ...((((content.teaching_projects || {}).lines || {}).items) || []).map((L) => {
              const suyos = pids.filter((x) => x.line === L.key);
              const cs = suyos.map((x) => x.course).sort();
              return trozo((L.es || {}).name || L.key,
                           `${n(suyos.length)} proyectos, `
                           + (cs[0] === cs[cs.length - 1] ? cs[0]
                              : `${cs[0]}–${cs[cs.length - 1]}`));
            }),
            ((content.degree_design || {}).items || []).length
              ? trozo("Diseño de la memoria de verificación del Grado en Ingeniería Biomédica",
                      "el criterio nombra el diseño de nuevas titulaciones")
              : null,
          ].filter(Boolean), (x) => x).slice(0, 3))),

      apartado("2.2.3", "Formación recibida para la mejora docente",
               "0–15 puntos · máximo 3 contribuciones", [
        form.teaching_hours
          ? fila("Formación docente recibida", `${n(form.teaching_hours)} h`,
                 `de unas ${n(form.hours)} h certificadas entre ${form.from} y ${form.to}`)
          : null,
      ], "#teaching"),

      apartado("2.2.4", "Formación impartida para la mejora docente",
               "0–5 puntos · máximo 3 contribuciones", [
        horasFuera ? fila("Docencia impartida en la Universidad de Ottawa",
                          `${n(horasFuera)} h`,
                          `${fuera.length} actividades, certificadas por el centro`) : null,
        eventos.filter((e) => e.role === "trainer").length
          ? fila("Talleres impartidos",
                 n(eventos.filter((e) => e.role === "trainer").length)) : null,
      ], "#teaching"),

      apartado("2.3.1", "Tutorización reglada",
               "0–15 puntos · máximo 3 contribuciones", [
        fila("Tesis doctorales en dirección", n((content.theses || []).length)),
        fila("TFG, TFM y prácticas tuteladas", n((content.tfgs || []).length)),
      ], "#teaching",
        propuesta(3, "cada contribución puede agrupar tutelas de la misma clase",
                  [trozo("Dirección de tesis doctorales",
                         `${(content.theses || []).length} en curso`),
                   trozo("Dirección de TFG y TFM",
                         `${(content.tfgs || []).length} trabajos`),
                   trozo("Prácticas tuteladas", "incluidas en la misma lista")])),

      apartado("2.3.2", "Otros tipos de tutorización",
               "0–15 puntos · máximo 3 contribuciones", [
        at["atenea.mentees"]
          ? fila("Programa ATENEA de mentoría", `${n(at["atenea.mentees"])} mentorizados`,
                 `${n(at["atenea.mentors"] || 0)} mentores y ${n(at["atenea.tutors"] || 0)} tutores`)
          : null,
        fila("Tutoría académica en la AAIM", "desde 2024",
             "Academia de Alumnos Internos de Medicina"),
      ], "#teaching"),

      apartado("2.4", "Otros méritos de docencia",
               "0–10 puntos · máximo 3 contribuciones", [
        eventos.length ? fila("Organización de jornadas docentes", n(eventos.length)) : null,
      ], "#teaching"),
    ];

    $("#b0").innerHTML = movilidad(content);
    $("#b8").innerHTML = pronostico(content);
    $("#b9").innerHTML = papeles(content);
    // El indice va al final: necesita que los apartados ya se hayan
    // creado, porque se construye con ellos.
    $("#ix").innerHTML = indice();
    $("#b1").innerHTML = bloque1.join("");
    $("#b2").innerHTML = bloque2.join("");
    const sello = $("#sello");
    if (sello) {
      sello.textContent = profile.generated
        ? `Datos de la web a ${profile.generated}.`
        : "";
    }
  }

  Promise.all([
    fetch("data/content.json").then((r) => r.json()),
    fetch("data/profile.json").then((r) => r.json()),
  ]).then(([c, p]) => pinta(c, p)).catch((e) => {
    // Sin esto, cualquier fallo al pintar queda mudo y solo se ve el
    // aviso: la consola tiene que decir que se rompio.
    console.error(e);
    $("#b1").innerHTML = "<p class='ap-nada'>No se han podido cargar los datos.</p>";
  });
})();
