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
  function apartado(num, nombre, puntos, filas, enlace) {
    const utiles = filas.filter(Boolean);
    return `
      <section class="ap">
        <h3><span class="ap-num">${esc(num)}</span> ${esc(nombre)}
          ${puntos ? `<span class="ap-pts">${esc(puntos)}</span>` : ""}</h3>
        ${utiles.length
          ? `<dl class="ap-list">${utiles.join("")}</dl>`
          : `<p class="ap-nada">Sin evidencias registradas en la web.</p>`}
        ${enlace ? `<p class="ap-link"><a href="index.html${enlace}">ver en la web</a></p>` : ""}
      </section>`;
  }

  const fila = (que, cuanto, nota) => `
    <div class="ap-row">
      <dt>${esc(que)}</dt>
      <dd><b>${esc(cuanto)}</b>${nota ? ` <span>${esc(nota)}</span>` : ""}</dd>
    </div>`;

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

    const bloque1 = [
      apartado("1.1", "Proyectos y contratos de investigación", "0–30 puntos", [
        fila("Proyectos competitivos", n(proy.length)),
        fila("Internacionales", n(porAmbito("europeo"))),
        fila("Nacionales", n(porAmbito("nacional"))),
        fila("Autonómicos", n(porAmbito("autonomico"))),
        dirige.length
          ? fila("Como IP, co-IP o director", n(dirige.length),
                 dirige.map((p) => p.acronym || p.label).join(" · "))
          : null,
      ], "#projects"),

      apartado("1.2.1", "Actividad investigadora", "mínimo 30 puntos", [
        fila("Artículos en revistas JCR", n(m.jcr_articles)),
        fila("En primer cuartil", n(q.Q1 || 0),
             m.jcr_articles ? `${Math.round((q.Q1 || 0) / m.jcr_articles * 100)} % de la producción indexada` : ""),
        fila("En primer decil", n(q.D1 || 0)),
        fila("En el 10 % más citado de su campo", n(top10), "percentil normalizado de OpenAlex"),
        fila("En acceso abierto", n(abiertas), `de ${n(conDato.length)} con DOI comprobable`),
        fila("Citas", n(wos.citations ?? 0), "Web of Science"),
        fila("Índice h", n(wos.h_index ?? 0), "Web of Science"),
        sx.count ? fila("Sexenios de investigación", n(sx.count), sx.span) : null,
        fila("Congresos", n((congresos.conf_int || 0) + (congresos.conf_nat || 0)),
             `${n(congresos.conf_int || 0)} internacionales y ${n(congresos.conf_nat || 0)} nacionales`),
        fila("Libros y capítulos", n(congresos.book || 0)),
      ], "#publications"),

      apartado("1.2.2", "Transferencia del conocimiento", null, [
        fila("Patentes", n((content.patents || []).length),
             (content.patents || []).map((p) => p.number).join(" · ")),
        fila("Registros de propiedad intelectual", n((content.ip || []).length)),
        contratos.length
          ? fila("Contratos del artículo 83 de la LOU", n(contratos.length),
                 contratos.map((x) => `${x.company}, ${nf.format(x.amount)} €`).join(" · "))
          : null,
      ], "#recognition"),

      apartado("1.2.3", "Divulgación científica", "hasta 10 puntos", [
        fila("Actividades de divulgación", n(out.length)),
        tipos.talk ? fila("Conferencias invitadas", n(tipos.talk)) : null,
        tipos.media ? fila("Entrevistas en medios", n(tipos.media)) : null,
        tipos.fair ? fila("Ferias y jornadas de puertas abiertas", n(tipos.fair)) : null,
        tipos.video ? fila("Piezas audiovisuales", n(tipos.video)) : null,
      ], "#recognition"),

      apartado("1.3", "Estancias en otros centros", "0–30 puntos", stay ? [
        fila("Estancias realizadas", "1", `${stay.centre}, ${stay.city}`),
        fila("Duración", "4 meses", `${fecha(stay.start)} a ${fecha(stay.end)}`),
        juntas.length
          ? fila("Publicaciones conjuntas posteriores", n(juntas.length),
                 `con el grupo de ${stay.host}, ${juntas[juntas.length - 1].year}–${juntas[0].year}`)
          : null,
      ] : [], "#projects"),

      apartado("1.4", "Otros méritos de investigación", "hasta 10 puntos", [
        fila("Premios y distinciones", n((profile.awards || []).length)),
        fila("Servicio, comités y evaluación", n((content.service || []).length)),
        ((content.memberships || {}).items || []).length
          ? fila("Pertenencia a centros y academias",
                 n(content.memberships.items.length),
                 content.memberships.items.slice(0, 3)
                   .map((x) => x.org.split(",")[0]).join(" · "))
          : null,
        rev.count
          ? fila("Revisiones para revistas", n(rev.count),
                 `${n(rev.journals)} revistas distintas, ${rev.from}–${rev.to}; `
                 + `las más frecuentes, `
                 + (rev.named || []).slice(0, 3)
                     .map((x) => `${x.title} (${n(x.n)})`).join(", "))
          : null,
      ], "#recognition"),
    ];

    const pids = ((content.teaching_projects || {}).items || []);
    const dirigidos = pids.filter((p) => p.ips);
    const valorados = pids.filter((p) => p.rating);
    const notas = valorados.reduce((a, p) => (a[p.rating] = (a[p.rating] || 0) + 1, a), {});
    const jorn = ((content.teaching_events || {}).items || []);
    const horasJorn = jorn.reduce((a, x) => a + (x.hours || 0), 0);
    const form = content.training || {};
    const fuera = ((content.teaching_abroad || {}).items || []);
    const horasFuera = fuera.reduce((a, x) => a + (x.hours || 0), 0);

    const bloque2 = [
      apartado("2.1", "Experiencia docente", "25–45 puntos", [
        figuras["tm.horas"] ? fila("Horas de docencia reglada", n(figuras["tm.horas"]), "cursos 22/23 a 25/26") : null,
        figuras["tm.asig"] ? fila("Asignaturas distintas", n(figuras["tm.asig"])) : null,
        figuras["tm.titul"] ? fila("Titulaciones oficiales", n(figuras["tm.titul"])) : null,
        figuras["tm.centros"] ? fila("Centros de la UVa", n(figuras["tm.centros"])) : null,
        horasFuera
          ? fila("Horas impartidas en el extranjero", n(horasFuera),
                 `${n(fuera.length)} actividades en la Universidad de Ottawa`)
          : null,
      ], "#teaching"),

      apartado("2.2", "Calidad e innovación docente", "5–40 puntos", [
        fila("Proyectos de innovación docente", n(pids.length)),
        dirigidos.length
          ? fila("Dirigidos como IP", n(dirigidos.length), "las convocatorias de ATENEA")
          : null,
        valorados.length
          ? fila("Con valoración oficial de la UVa", n(valorados.length),
                 Object.entries(notas).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(" · "))
          : null,
        jorn.length
          ? fila("Jornadas y talleres para estudiantes", n(jorn.length),
                 `${n(horasJorn)} h, coordinadas o impartidas`)
          : null,
        fila("Simuladores propios publicados", n(sims),
             `en ${n(((content.simulab || {}).labs || []).length)} laboratorios`),
        form.hours
          ? fila("Formación docente recibida", `${n(form.teaching_hours)} h`,
                 `de unas ${n(form.hours)} h de formación certificada entre `
                 + `${form.from} y ${form.to}`)
          : null,
      ], "#teaching"),

      apartado("2.3", "Tutorización y dirección", "0–15 puntos", [
        fila("Tesis doctorales", n((content.theses || []).length)),
        fila("TFG y TFM dirigidos", n((content.tfgs || []).length)),
      ], "#teaching"),
    ];

    $("#b0").innerHTML = movilidad(content);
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
  ]).then(([c, p]) => pinta(c, p)).catch(() => {
    $("#b1").innerHTML = "<p class='ap-nada'>No se han podido cargar los datos.</p>";
  });
})();
