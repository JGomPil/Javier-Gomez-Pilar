/* ─────────────────────────────────────────────────────────────
   Javier Gómez Pilar — site behaviour
   Loads data/content.json (hand-edited) and data/profile.json
   (regenerated weekly by scripts/update_data.py), then renders.
   ───────────────────────────────────────────────────────────── */

(() => {
  "use strict";

  /* El nombre entero, no solo el apellido: en una lista de doce
     coautores lo que se busca es "Javier Gomez-Pilar". Admite el
     acento y la inicial porque las fuentes no se ponen de acuerdo. */
  const YO = /((?:Javier\s+|J\.\s*)?G[oó]mez[-\s]?Pilar(?:,\s*(?:Javier|J\.))?)/gi;
  const LANG_KEY = "jgp-lang";
  const THEME_KEY = "jgp-theme";

  const state = {
    lang: "es",
    repaintTrace: null,
    content: null,
    profile: null,
    filter: "all",
    kinds: new Set(["journal"]),   // arranca priorizando los JCR
    year: null,                    // lo fija una barra del gráfico
    query: "",
    expanded: { pubs: false, projects: false, awards: false,
               tfgs: false, tfms: false, pracs: false },
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const safeGet = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const safeSet = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* private mode */ }
  };

  const t = (key) => state.content?.ui?.[state.lang]?.[key] ?? key;

  const nf = () => new Intl.NumberFormat(state.lang === "es" ? "es-ES" : "en-GB");

  const esc = (s) => String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  /* Un <use> contra el sprite del documento. Hereda currentColor, asi
     que cambia solo con el tema, y al no ser una imagen externa no
     cuesta una peticion ni parpadea al cargar. */
  const icon = (nombre, clase) =>
    `<svg class="icon ${clase || ""}" aria-hidden="true" focusable="false">`
    + `<use href="#${nombre}"></use></svg>`;

  /* ── theme ───────────────────────────────────────────────── */

  function initTheme() {
    const saved = safeGet(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      document.documentElement.dataset.theme = saved;
    }
    $("#theme-toggle")?.addEventListener("click", () => {
      const root = document.documentElement;
      const isDark = root.dataset.theme
        ? root.dataset.theme === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches;
      const next = isDark ? "light" : "dark";
      root.dataset.theme = next;
      safeSet(THEME_KEY, next);
        state.repaintTrace?.();
    });
  }

  /* ── la banda de separacion ──────────────────────────────── */
  // La banda de separacion: cuatro curvas lentas que se cruzan.
  //
  // Cada una tiene su propia mezcla de senoides y su propia deriva,
  // de modo que se adelantan y se cruzan entre si en lugar de ir en
  // paralelo. Dos van en el azul de la pagina y dos en el naranja,
  // que es lo unico que destaca sobre este gris azulado.
  //
  // Ondas lentas superpuestas es lo que se mira en M/EEG, asi que la
  // banda dice de que va la pagina sin ilustrar nada ni afirmar
  // ningun dato.
  function initTrace() {
    const canvas = $("#trace");
    if (!canvas) return;
    const cx = canvas.getContext("2d", { alpha: true });
    if (!cx) return;

    // Cada curva:
    //   y       donde se apoya, 0 arriba y 1 abajo
    //   amp     desviacion maxima, en fraccion del alto
    //   onda    [ciclos a lo ancho, deriva rad/s, fase, peso] por
    //           componente; los pesos suman 1
    //   tono    "frio" o "calido"
    //   alpha   opacidad
    const LINEAS = [
      { y: 0.34, amp: 0.21, tono: "frio", alpha: 0.50, onda: [
          [1.5, 0.22, 0.7, 0.60], [3.1, -0.17, 2.3, 0.40]] },
      { y: 0.50, amp: 0.25, tono: "calido", alpha: 0.62, onda: [
          [1.1, -0.19, 2.1, 0.55], [2.4, 0.26, 0.4, 0.45]] },
      { y: 0.58, amp: 0.19, tono: "frio", alpha: 0.40, onda: [
          [2.0, 0.28, 4.2, 0.50], [3.7, 0.15, 1.6, 0.50]] },
      { y: 0.66, amp: 0.23, tono: "calido", alpha: 0.34, onda: [
          [1.3, 0.16, 5.1, 0.65], [2.9, -0.24, 3.4, 0.35]] },
    ];

    const PASO = 3;                // px entre muestras de la curva
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    let w = 0, h = 0, dpr = 1, raf = 0, origen = 0;

    const color = (nombre, respaldo) =>
      getComputedStyle(document.documentElement)
        .getPropertyValue(nombre).trim() || respaldo;

    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const caja = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(caja.width));
      h = Math.max(1, Math.round(caja.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function pinta(t) {
      cx.clearRect(0, 0, w, h);
      const tintas = {
        frio: color("--accent", "#1b4ea8"),
        calido: color("--warm-mark", "#d2650f"),
      };
      cx.lineWidth = 1.25;
      cx.lineJoin = "round";
      cx.lineCap = "round";

      for (const linea of LINEAS) {
        const tinta = tintas[linea.tono];
        // Las puntas se desvanecen: una curva cortada a cuchillo en
        // el borde no parece una curva, parece un recorte mal hecho.
        const degradado = cx.createLinearGradient(0, 0, w, 0);
        degradado.addColorStop(0, "transparent");
        degradado.addColorStop(0.11, tinta);
        degradado.addColorStop(0.89, tinta);
        degradado.addColorStop(1, "transparent");

        cx.globalAlpha = linea.alpha;
        cx.strokeStyle = degradado;
        cx.beginPath();
        for (let x = 0; x <= w; x += PASO) {
          const u = x / w;
          let d = 0;
          for (const [ciclos, deriva, fase, peso] of linea.onda) {
            d += peso * Math.sin(2 * Math.PI * ciclos * u + deriva * t + fase);
          }
          const y = linea.y * h + linea.amp * h * d;
          if (x === 0) cx.moveTo(x, y);
          else cx.lineTo(x, y);
        }
        cx.stroke();
      }
      cx.globalAlpha = 1;
    }

    function cuadro(ahora) {
      // Todo es funcion del tiempo absoluto: no hay estado que
      // acumular ni nada que se desajuste si se pierde un fotograma o
      // si la pestana se queda en segundo plano un rato.
      pinta((ahora - origen) / 1000);
      raf = requestAnimationFrame(cuadro);
    }

    function start() {
      cancelAnimationFrame(raf);
      medir();
      if (reduce.matches) { pinta(0); return; }
      origen = origen || performance.now();
      raf = requestAnimationFrame(cuadro);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entradas) => {
        for (const en of entradas) {
          if (en.isIntersecting) start();
          else cancelAnimationFrame(raf);
        }
      }, { rootMargin: "120px" }).observe(canvas);
    } else {
      start();
    }
    window.addEventListener("resize", start, { passive: true });
    reduce.addEventListener?.("change", start);

    return start;
  }

  /* ── language ────────────────────────────────────────────── */

  /* El idioma puede venir en la direccion (?lang=en). Manda sobre lo
     guardado y sobre el navegador, porque un enlace compartido tiene
     que abrirse en el idioma de quien lo mando. Al cambiarlo, la
     direccion se reescribe sin recargar: asi la barra del navegador
     siempre dice que se esta viendo, y el enlace se puede copiar. */
  function langUrl() {
    try {
      const v = new URL(location.href).searchParams.get("lang");
      return v === "en" || v === "es" ? v : "";
    } catch { return ""; }
  }

  function marcaUrl() {
    try {
      const u = new URL(location.href);
      if (state.lang === "es") u.searchParams.delete("lang");
      else u.searchParams.set("lang", state.lang);
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch { /* en file:// no se puede, y no pasa nada */ }
  }

  function initLang() {
    const saved = safeGet(LANG_KEY);
    const browser = (navigator.language || "es").slice(0, 2).toLowerCase();
    state.lang = langUrl()
      || (saved === "en" || saved === "es"
        ? saved
        : (browser === "es" ? "es" : "en"));

    $$(".lang button").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.lang === state.lang) return;
        state.lang = btn.dataset.lang;
        safeSet(LANG_KEY, state.lang);
        marcaUrl();
        applyLang();
        renderAll();
      });
    });
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    marcaUrl();
    $$("[data-i18n]").forEach((el) => {
      const value = state.content?.ui?.[state.lang]?.[el.dataset.i18n];
      if (value) el.textContent = value;
    });
    $$("[data-i18n-aria]").forEach((el) => {
      const value = state.content?.ui?.[state.lang]?.[el.dataset.i18nAria];
      if (value) el.setAttribute("aria-label", value);
    });
    $$("[data-i18n-ph]").forEach((el) => {
      const value = state.content?.ui?.[state.lang]?.[el.dataset.i18nPh];
      if (value) el.setAttribute("placeholder", value);
    });
    $$(".lang button").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === state.lang));
    });

    // textContent se lleva por delante a los hijos, asi que el icono
    // de cada cabecera se repone despues de traducir y no antes.
    $$("[data-icon]").forEach((el) => {
      if (!el.querySelector(".icon")) {
        el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon, "h-icon"));
      }
    });
  }

  /* ── el epigrafe ─────────────────────────────────────────── */

  /* Va igual en las dos versiones: una cita no se traduce. Las tres
     lineas son las que son, asi que se escriben como tres lineas y no
     se deja que el navegador decida donde parte. */
  function renderEpigraph() {
    const host = $("#epigraph");
    const cita = state.content.epigraph;
    if (!host || !cita) return;
    host.innerHTML = `<p>`
      // Separadas por un espacio: en pantalla ancha cada una es un
      // bloque y el espacio no cuenta, pero en movil las lineas se
      // juntan en un parrafo y sin el se pegarian las palabras.
      + cita.lines.map((l) => `<span>${esc(l)}</span>`).join(" ")
      + `</p><cite>${esc(cita.author)}</cite>`;
  }

  /* ── metrics ─────────────────────────────────────────────── */

  function renderMetrics() {
    const m = state.profile.metrics;
    const fmt = nf();
    const set = (name, value) => {
      const el = $(`[data-metric="${name}"]`);
      if (el) el.textContent = value;
    };

    set("jcr", fmt.format(m.jcr_articles));
    set("q1", fmt.format(m.quartiles.Q1 ?? 0));

    // Citations and h-index come from Web of Science: the figures Spanish
    // evaluation committees use. The script fills metrics.wos when a
    // WOS_API_KEY is configured; otherwise the hand-kept values in
    // content.json are used, and either way the date of the figures shows.
    const wos = m.wos || state.content.wos || {};
    set("citations", wos.citations != null ? fmt.format(wos.citations) : "—");
    set("h", wos.h_index != null ? fmt.format(wos.h_index) : "—");

    const asOf = wos.as_of
      ? new Date(wos.as_of).toLocaleDateString(
          state.lang === "es" ? "es-ES" : "en-GB",
          { month: "short", year: "numeric" }
        )
      : "";
    const wosSrc = `Web of Science${asOf ? ` · ${asOf}` : ""}`;
    set("cit-src", wosSrc);
    set("h-src", wosSrc);
    // Los cuartiles son dato del JCR, de Web of Science: la lista se
    // refresca cada semana desde GIB, que es su espejo, pero la autoridad
    // de la clasificacion es WoS y es lo que se acredita.
    set("jcr-src", wosSrc);

    const pct = m.jcr_articles
      ? Math.round((m.quartiles.Q1 / m.jcr_articles) * 100)
      : 0;
    const d1 = m.quartiles.D1 ?? 0;
    set("q1pct", state.lang === "es"
      ? `${pct}% · ${d1} en primer decil`
      : `${pct}% · ${d1} in top decile`);

    // Acceso abierto: lo dice OpenAlex articulo a articulo. Solo se
    // cuentan los que tienen DOI y ficha alli, asi que el denominador
    // va al lado para que el numero no se lea como un porcentaje del
    // total de la produccion.
    const pubs = state.profile.publications || [];
    const conDato = pubs.filter((p) => p.oa !== undefined);
    const abiertas = conDato.filter((p) => p.oa).length;
    if (conDato.length) {
      set("oa", fmt.format(abiertas));
      set("oa-src", state.lang === "es"
        ? `de ${conDato.length} con DOI · ${Math.round(abiertas / conDato.length * 100)}%`
        : `of ${conDato.length} with DOI · ${Math.round(abiertas / conDato.length * 100)}%`);
    }

    // Los sexenios no los publica ninguna base de datos: los concede la
    // CNEAI y los lleva la propia universidad.
    const sx = state.content.sexenios || {};
    if (sx.count) {
      set("sexenios", fmt.format(sx.count));
      set("sexenios-src", sx.span || (state.lang === "es"
        ? "investigación" : "research"));
    }

    const stamp = $("#stamp-date");
    if (stamp && m.generated !== undefined) stamp.textContent = m.generated;
    if (stamp && state.profile.generated) {
      const date = new Date(state.profile.generated);
      stamp.textContent = date.toLocaleDateString(
        state.lang === "es" ? "es-ES" : "en-GB",
        { day: "numeric", month: "long", year: "numeric" }
      );
    }
  }

  /* ── citations chart ─────────────────────────────────────── */

  /* Las etiquetas de cada linea solo se traducen donde cambian: EEG
     es EEG en los dos idiomas, "Teoria de grafos" no. */
  const senales = (linea) =>
    (state.lang === "en" && linea.signals_en) || linea.signals;

  function renderLines() {
    const host = $("#lines");
    if (!host) return;
    host.innerHTML = state.content.lines.map((line, i) => {
      const L = line[state.lang];
      return `
        <article class="line">
          <span class="line-n">${icon("i-line-" + (i + 1), "line-icon")}<b>${String(i + 1).padStart(2, "0")}</b></span>
          <h3>${esc(L.title)}</h3>
          <p>${esc(L.text)}</p>
          <ul class="signals">${senales(line).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
        </article>`;
    }).join("");
  }

  /* ── collapsing long lists ───────────────────────────────── */
  /* Every long list shows a head and keeps the rest one click away,
     so the page can be skimmed without scrolling past 68 entries. */

  function appendToggle(host, opts) {
    const { total, limit, flag, moreKey, lessKey, rerender } = opts;
    if (total <= limit) return;
    const expanded = state.expanded[flag];
    const count = opts.remaining ?? total;
    const label = expanded
      ? t(lessKey)
      : t(moreKey).replace("{n}", nf().format(count));

    const button = document.createElement("button");
    button.type = "button";
    button.className = "more";
    button.setAttribute("aria-expanded", String(expanded));
    button.textContent = label;
    button.addEventListener("click", () => {
      state.expanded[flag] = !state.expanded[flag];
      rerender();
      // Keep the button under the thumb instead of jumping to the top.
      const again = host.querySelector(".more");
      if (again) {
        again.focus({ preventScroll: true });
        again.scrollIntoView({ block: "center", behavior: "auto" });
      }
    });
    host.appendChild(button);
  }

  /* ── publications ────────────────────────────────────────── */

  function highlightName(authors) {
    return esc(authors).replace(YO, '<span class="me">$1</span>');
  }

  /* Tres de los ochenta y un DOI vienen del raspado con la URL
     entera. Sin quitarla, el enlace salia como
     doi.org/https://doi.org/10..., que no lleva a ninguna parte, y
     la ficha enseñaba el churro completo. */
  const doiLimpio = (doi) =>
    String(doi || "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");

  function isFirstAuthor(pub) {
    const first = pub.authors.split(",")[0] || "";
    return /G[oó]mez[-\s]?Pilar/i.test(first);
  }

  function matches(pub) {
    if (state.year && pub.year !== state.year) return false;
    if (state.kinds.size && !state.kinds.has(pub.kind || "journal")) return false;
    if (state.filter === "q1" && pub.quartile !== "Q1") return false;
    if (state.filter === "d1" && !pub.top_decile) return false;
    if (state.filter === "first" && !isFirstAuthor(pub)) return false;
    // El acceso abierto lo dice OpenAlex y solo de lo que tiene DOI:
    // filtrar por el deja fuera lo que no ha podido comprobarse, que es
    // lo honesto, porque "sin dato" no es "cerrado".
    if (state.filter === "oa" && !pub.oa) return false;
    if (state.query) {
      const hay = `${pub.title} ${pub.journal} ${pub.authors}`.toLowerCase();
      if (!hay.includes(state.query)) return false;
    }
    return true;
  }

  /* Las categorias se marcan como las casillas de GIB: varias a la vez.
     Ninguna marcada equivale a todas, para que la lista nunca quede vacia
     sin que el usuario lo haya pedido. */
  function renderKindChips() {
    const host = $("#kind-chips");
    if (!host) return;
    const counts = state.profile.metrics.by_kind || {};
    const order = ["journal", "book", "conf_int", "conf_nat", "conf_teach",
                   "journal_other"];

    host.innerHTML = order
      .filter((kind) => counts[kind])
      .map((kind) => {
        const on = state.kinds.has(kind);
        return `<button type="button" data-kind="${kind}" aria-pressed="${on}">`
          + `${esc(t("k." + kind))}<span class="chip-n">${counts[kind]}</span>`
          + `</button>`;
      }).join("");

    host.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.kind;
        if (state.kinds.has(kind)) state.kinds.delete(kind);
        else state.kinds.add(kind);
        if (!state.kinds.size) state.kinds.add("journal");   // nunca vacio
        state.expanded.pubs = false;
        renderKindChips();
        syncQualityRow();
        renderPublications();
      });
    });
  }

  /* Cuartil y decil solo existen en revistas indexadas: con otra categoria
     seleccionada, la fila entera se retira en lugar de ofrecer filtros que
     vaciarian la lista. */
  function syncQualityRow() {
    const row = $("#qual-row");
    if (!row) return;
    // No basta con que haya revistas seleccionadas: si ademas hay
    // capitulos o congresos, "Q1" los excluiria a todos y el chip se
    // quedaria encendido sin mostrar nada. El cuartil solo tiene
    // sentido cuando lo unico elegido son revistas.
    const revistas = ["journal", "journal_other"];
    const relevant = Array.from(state.kinds).length > 0
      && Array.from(state.kinds).every((k) => revistas.includes(k))
      && revistas.some((k) => state.kinds.has(k));
    row.hidden = !relevant;
    if (!relevant && state.filter !== "all") {
      state.filter = "all";
      $$("#qual-chips button").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.filter === "all"));
      });
    }
  }

  /* Selector de año, poblado con lo que hay en la categoria elegida. */
  function renderYearPicker() {
    const select = $("#pub-year");
    if (!select) return;

    const pool = state.profile.publications.filter((p) =>
      !state.kinds.size || state.kinds.has(p.kind || "journal"));
    const counts = {};
    pool.forEach((p) => { counts[p.year] = (counts[p.year] || 0) + 1; });
    const years = Object.keys(counts).map(Number).sort((a, b) => b - a);

    // Si el año elegido ya no existe en esta categoria, se suelta.
    if (state.year && !counts[state.year]) state.year = null;

    select.innerHTML = `<option value="">${esc(t("f.year.all"))}</option>`
      + years.map((y) => `<option value="${y}"${y === state.year ? " selected" : ""}>`
          + `${y} (${counts[y]})</option>`).join("");
  }

  // Que hizo el en cada trabajo, plegado como en los proyectos. La
  // acreditacion pide declarar la aportacion propia a cada contribucion,
  // y el criterio general obliga ademas a la taxonomia CRediT: ponerlo
  // aqui es tenerlo escrito una vez y no ciento cuarenta y cinco veces.
  function fichaCredit(pub) {
    const C = state.credit;
    if (!C || !C.items) return "";
    const doi = doiLimpio(pub.doi);
    const f = C.items[doi]
      || C.items[`${pub.year}|${(pub.title || "").slice(0, 60)}`];
    if (!f) return "";
    const terms = C.credit_terms || {};
    const i = state.lang === "en" ? 1 : 0;
    const en = state.lang === "en";
    const texto = (en && f.mine_en) ? f.mine_en : f.mine;
    const resumen = (en && f.summary_en) ? f.summary_en : (f.summary || f.summary_en);
    const roles = (f.credit || [])
      .map((k) => (terms[k] || [])[i] || k)
      .map((x) => `<li>${esc(x)}</li>`).join("");
    const cuerpo = [
      resumen ? `<p class="about">${esc(resumen)}</p>` : "",
      texto ? `<p class="mine"><b>${esc(t("pub.mine"))}</b> ${esc(texto)}</p>` : "",
      roles ? `<div class="credit"><b>${esc(t("pub.credit"))}</b>`
        + `<ul class="credit-list">${roles}</ul></div>` : "",
    ].filter(Boolean).join("");
    if (!cuerpo) return "";
    return `<details class="pub-card"><summary>${esc(t("pub.about"))}</summary>`
      + `<div class="pub-card__body">${cuerpo}</div></details>`;
  }

  function renderPublications() {
    renderYearPicker();
    const host = $("#pub-list");
    const counter = $("#pub-count");
    if (!host) return;

    const all = state.profile.publications;
    const shown = all.filter(matches);

    // A search is already a narrowing, so it is never capped on top.
    const limit = state.content.collapse?.publications ?? 12;
    const cap = !state.expanded.pubs && !state.query && shown.length > limit;
    const visible = cap ? shown.slice(0, limit) : shown;

    const note = $("#year-note");
    if (note) {
      note.hidden = !state.year;
      if (state.year) {
        note.innerHTML = `<button type="button" id="year-clear">`
          + `${state.year}<span aria-hidden="true">×</span></button>`;
        $("#year-clear").addEventListener("click", () => {
          state.year = null;
          renderPublications();
        });
      }
    }
    counter.textContent = t("pub.count")
      .replace("{n}", nf().format(visible.length))
      // El total es el de lo que queda tras filtrar, no el de la
      // categoria entera: con "Q1" o "acceso abierto" puestos, "de 68"
      // contaba articulos que la lista ya no estaba enseñando.
      .replace("{total}", nf().format(shown.length));

    if (!shown.length) {
      host.innerHTML = `<p class="count">${esc(t("pub.none"))}</p>`;
      return;
    }

    let html = "";
    let year = null;
    for (const pub of visible) {
      if (pub.year !== year) {
        year = pub.year;
        html += `<p class="pub-year">${year}</p>`;
      }

      const badges = [];
      if (pub.quartile) {
        badges.push(`<span class="q ${pub.quartile === "Q1" ? "q1" : ""}">${pub.quartile}</span>`);
      }
      if (pub.top_decile) badges.push(`<span class="q d1">D1</span>`);
      // Dos cosas distintas que conviene no confundir: D1 es el decil
      // de la revista; esto es el percentil de citas del articulo
      // dentro de su campo y su ano, que es el indicador contextualizado
      // que piden los criterios de acreditacion.
      if (pub.top1) {
        badges.push(`<span class="q cited" title="${esc(t("pub.top1"))}">1%</span>`);
      } else if (pub.top10) {
        badges.push(`<span class="q cited" title="${esc(t("pub.top10"))}">10%</span>`);
      }
      if (pub.oa) {
        badges.push(`<span class="q oa" title="${esc(t("pub.oa"))}`
          + (pub.oa_status ? ` (${esc(pub.oa_status)})` : "") + `">OA</span>`);
      }

      const kind = pub.kind || "journal";

      const where = [
        // El tipo va aqui y no en la columna de insignias: ahi solo caben
        // tres caracteres y "Congresos internacionales" se desbordaba
        // encima del titulo.
        kind !== "journal" ? `<span class="kind">${esc(t("k." + kind))}</span>` : "",
        pub.journal ? `<span class="journal">${esc(pub.journal)}</span>` : "",
        pub.volume ? `vol. ${esc(pub.volume)}` : "",
        pub.pages ? `pp. ${esc(pub.pages)}` : "",
      ].filter(Boolean).join(", ");

      const doi = doiLimpio(pub.doi);
      const href = doi ? `https://doi.org/${encodeURI(doi)}` : pub.url;
      const title = href
        ? `<a href="${esc(href)}" rel="noopener">${esc(pub.title)}</a>`
        : esc(pub.title);

      html += `
        <article class="pub" data-kind="${kind}">
          <div class="pub-badges">${badges.join("")}</div>
          <div class="pub-body">
            <h3 class="pub-title">${title}</h3>
            <p class="pub-meta">${where}</p>
            <p class="pub-authors">${highlightName(pub.authors)}</p>
            ${doi ? `<p class="pub-doi"><a href="https://doi.org/${encodeURI(doi)}" rel="noopener">${esc(doi)}</a></p>` : ""}
            ${fichaCredit(pub)}
          </div>
        </article>`;
    }
    host.innerHTML = html;

    if (!state.query) {
      appendToggle(host, {
        total: shown.length, limit,
        flag: "pubs", moreKey: "more.pubs", lessKey: "less.pubs",
        rerender: renderPublications,
      });
    }
  }

  function initFilters() {
    const quality = $$("#qual-chips button");
    quality.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.dataset.filter;
        state.expanded.pubs = false;
        quality.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderPublications();
      });
    });

    const search = $("#pub-search");
    search?.addEventListener("input", () => {
      state.query = search.value.trim().toLowerCase();
      renderPublications();
    });

    $("#pub-year")?.addEventListener("change", (ev) => {
      state.year = ev.target.value ? Number(ev.target.value) : null;
      state.expanded.pubs = false;
      renderPublications();
    });
  }

  /* ── projects ────────────────────────────────────────────── */

  /* Las fechas exactas van en content.json en ISO. Se construye la
     fecha por componentes y no con new Date("2024-09-01"), que es
     medianoche UTC: a quien lea la pagina desde America le saldria el
     dia anterior. */
  const fechaLarga = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return "";
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return new Intl.DateTimeFormat(state.lang === "es" ? "es-ES" : "en-GB",
      { day: "numeric", month: "long", year: "numeric" }).format(d);
  };

  /* Un CV de acreditacion da siempre la duracion junto a las fechas,
     porque es lo que mide la implicacion en el proyecto. Aqui se
     calcula: dos fechas exactas ya la contienen. */
  const duracion = (desde, hasta) => {
    const a = /^(\d{4})-(\d{2})/.exec(String(desde || ""));
    const b = /^(\d{4})-(\d{2})/.exec(String(hasta || ""));
    if (!a || !b) return "";
    const meses = (Number(b[1]) - Number(a[1])) * 12
                + (Number(b[2]) - Number(a[2])) + 1;
    if (meses < 1) return "";
    const es = state.lang === "es";
    const partes = [];
    const anos = Math.floor(meses / 12), resto = meses % 12;
    if (anos) partes.push(anos + (es ? (anos === 1 ? " año" : " años")
                                     : (anos === 1 ? " year" : " years")));
    if (resto) partes.push(resto + (es ? (resto === 1 ? " mes" : " meses")
                                       : (resto === 1 ? " month" : " months")));
    return partes.join(es ? " y " : " and ");
  };

  /* Para una estancia los meses se cuentan con el dia, no por el mes
     de entrada y el de salida: del 2 de agosto al 2 de diciembre son
     cuatro meses, no cinco. */
  const duracionDias = (desde, hasta) => {
    const a = new Date(desde), b = new Date(hasta);
    if (isNaN(a) || isNaN(b)) return "";
    let m = (b.getFullYear() - a.getFullYear()) * 12
          + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) m -= 1;
    if (m < 1) return "";
    const es = state.lang === "es";
    const anos = Math.floor(m / 12), resto = m % 12, partes = [];
    if (anos) partes.push(anos + (es ? (anos === 1 ? " año" : " años")
                                     : (anos === 1 ? " year" : " years")));
    if (resto) partes.push(resto + (es ? (resto === 1 ? " mes" : " meses")
                                       : (resto === 1 ? " month" : " months")));
    return partes.join(es ? " y " : " and ");
  };

  const fechaCorta = (iso) => {
    const d = new Date(iso);
    if (isNaN(d)) return String(iso || "");
    return d.toLocaleDateString(state.lang === "es" ? "es-ES" : "en-GB",
                                { day: "numeric", month: "short", year: "numeric" });
  };

  /* En su propia web, su nombre dentro del equipo se marca igual que
     en la lista de coautores: es lo primero que se busca al abrir la
     ficha de un proyecto que dirige otra persona. */
  const esMio = (nombre) => {
    YO.lastIndex = 0;      // el patron es global: hay que rebobinarlo
    return YO.test(String(nombre || ""));
  };

  const equipo = (gente) => gente
    .map((quien) => `<span class="nm">${highlightName(quien)}</span>`)
    .join(" \u00b7 ");

  function renderProjects() {
    const host = $("#projects-list");
    if (!host) return;

    const roleLabel = {
      "co-ip": state.lang === "es" ? "co-IP · coordinador" : "co-PI · coordinator",
      "ip": state.lang === "es" ? "Investigador principal" : "Principal investigator",
      // Un contrato predoctoral no tiene IP al uso: tiene quien dirige
      // el trabajo de investigacion.
      "director": t("proj.director"),
    };

    // El Portal de la Ciencia refresca cada semana lo que solo el
    // sabe: la aportacion de la UVa, si el proyecto sigue vivo y el
    // enlace a su ficha. El importe propio no se toca, porque es el
    // total del proyecto y el del Portal solo la parte de la UVa.
    const portal = state.profile.projects || {};
    const capa = portal.overlay || {};
    // Publicaciones que declaran la ayuda de cada proyecto, segun lo
    // que el propio articulo registro en Crossref.
    const papeles = portal.works || {};
    const propios = state.content.projects.map((p) => {
      const extra = capa[p.acronym] || capa[p.label];
      if (!extra) return p;
      // Una ficha del Portal sin equipo dado de alta no borra el que
      // este escrito a mano: devuelve [], que no es "no hay equipo"
      // sino "el Portal no lo sabe".
      return {
        ...p, ...extra, amount: p.amount,
        team: extra.team?.length ? extra.team : p.team,
        team_work: extra.team_work?.length ? extra.team_work : p.team_work,
        // Las fechas exactas las manda la ficha del Portal, que recoge
        // las prorrogas que un CV ya impreso no tiene. Salvo donde la
        // ficha guarda la fecha del papeleo y no la del proyecto: esas
        // tres lo dicen con dates_src.
        start: (!p.dates_src && extra.start) ? extra.start : p.start,
        end: (!p.dates_src && extra.end) ? extra.end : p.end,
      };
    });

    // Y los que aparecen en el Portal sin estar todavia en la lista a
    // mano: salen igualmente, con lo que el Portal sepa de ellos.
    const nuevos = (portal.new || []).map((p) => ({
      acronym: "",
      label: "",
      role: "researcher",
      from: p.from,
      to: p.to,
      funder: p.funder,
      scope: p.scope,
      ip: p.ip,
      amount: p.amount_uva,
      amount_basis: "uva",
      live: p.live,
      url: p.url,
      es: { title: p.title },
      en: { title: p.title },
    }));

    const lista = [...propios, ...nuevos].sort(
      (a, b) => Number(b.from) - Number(a.from));

    // Un proyecto sin ambito puesto todavia no debe desaparecer al
    // filtrar: solo se le exige el ambito a quien lo tiene declarado.
    const ambito = state.projectScope || "all";
    const todos = ambito === "all"
      ? lista
      : lista.filter((p) => p.scope === ambito);

    const limit = state.content.collapse?.projects ?? 5;
    const total = todos.length;
    const visible = state.expanded.projects ? todos : todos.slice(0, limit);

    // Un proyecto que acaba este ano o mas tarde sigue vivo. Se marca,
    // porque es lo primero que se mira en una lista de proyectos.
    const ahora = new Date().getFullYear();
    const euros = new Intl.NumberFormat(
      state.lang === "es" ? "es-ES" : "en-GB",
      { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

    host.innerHTML = visible.map((p) => {
      const P = p[state.lang];
      // El Portal marca "Vigente"; si no ha hablado, se deduce del año.
      const vivo = p.live !== undefined ? p.live : Number(p.to) >= ahora;
      // Que figura tuvo en cada proyecto es dato de acreditacion. Para
      // quien no lo dirige, la da el Portal: en que lista esta.
      const figura = roleLabel[p.role]
        || ((p.team || []).some(esMio) ? t("pr.role.team")
          : (p.team_work || []).some(esMio) ? t("pr.role.work")
          : "");
      const pi = figura ? `<span class="pi">${esc(figura)}</span>` : "";
      // Dirigir un proyecto es el merito que primero se mira, asi que
      // cuando el IP o el co-IP es el, el nombre va marcado y la
      // etiqueta tambien: no basta con que figure.
      const quienDirige = (clave, nombre) => {
        const mio = esMio(nombre);
        return `<span class="who${mio ? " who--me" : ""}">`
          + `<b>${esc(t(clave))}</b> ${highlightName(nombre)}</span>`;
      };
      const gente = [
        // Un contrato predoctoral no tiene IP: tiene quien dirige el
        // trabajo. El rotulo lo dice, en lugar de llamarle IP.
        p.director ? quienDirige("pr.director", p.director) : "",
        p.ip ? quienDirige("pr.ip", p.ip) : "",
        p.coip ? quienDirige("pr.coip", p.coip) : "",
      ].filter(Boolean).join("");
      const datos = [
        p.amount
          ? `<span class="amount">${esc(euros.format(Number(p.amount)))}`
            + (p.amount_basis === "uva"
                ? ` <i>${esc(t("pr.uva"))}</i>` : "")
            + `</span>`
          : "",
        p.ref ? `<span class="ref">${esc(p.ref)}</span>` : "",
        p.url ? `<a class="ref-link" href="${esc(p.url)}" target="_blank"`
          + ` rel="noopener">${esc(t("pr.portal"))}</a>` : "",
        // Los proyectos grandes tienen pagina propia en el grupo, y un
        // CV de acreditacion la cita siempre que existe.
        p.site ? `<a class="ref-link" href="${esc(p.site)}" target="_blank"`
          + ` rel="noopener">${esc(t("pr.site"))}</a>` : "",
      ].filter(Boolean).join("");

      // Fechas exactas y equipo son datos de ficha, no lectura: van a
      // la vista, debajo del importe, porque es lo que se comprueba de
      // un proyecto sin tener que abrir nada.
      const plazo = duracion(p.start, p.end);
      const periodo = [fechaLarga(p.start), fechaLarga(p.end)]
        .filter(Boolean).join(" \u2013 ");
      const ficha = [
        periodo
          ? `<p class="span"><b>${esc(t("pr.period"))}</b> ${esc(periodo)}`
            // La duracion no se parte entre dos lineas.
            + (plazo ? ` <span class="nm">(${esc(plazo)})</span>` : "")
            + `</p>`
          : "",
        p.team?.length
          ? `<p class="team"><b>${esc(t("pr.team"))}</b> ${equipo(p.team)}</p>`
          : "",
        p.team_work?.length
          ? `<p class="team"><b>${esc(t("pr.team.work"))}</b>`
            + ` ${equipo(p.team_work)}</p>`
          : "",
      ].filter(Boolean).join("");

      // Lo que se lee con calma —el planteamiento del proyecto y que
      // hizo el en concreto— sigue plegado: son parrafos, y veintitres
      // seguidos no se pueden recorrer de un vistazo.
      // Lo primero que mira una comision de acreditacion es que el
      // proyecto haya producido algo. Cada entrada lleva su DOI, que es
      // lo que permite comprobarlo sin creerse la pagina.
      const obras = papeles[p.acronym] || papeles[p.label] || p.works || [];
      const listaObras = obras.map((w) => `<li>`
        + `<span class="w-title">${esc(w.title)}</span>`
        // Un titulo que ya acaba en interrogacion no lleva punto detras.
        + (/[.?!]$/.test(w.title) ? "" : ".")
        + (w.journal ? ` <i>${esc(w.journal)}</i>` : "")
        + (w.year ? `, ${esc(w.year)}` : "")
        + (w.doi
            ? `. <a href="https://doi.org/${esc(w.doi)}" target="_blank"`
              + ` rel="noopener">${esc(w.doi)}</a>`
            : "")
        + `</li>`).join("");

      const texto = [
        P.summary ? `<p class="about">${esc(P.summary)}</p>` : "",
        P.mine
          ? `<p class="mine"><b>${esc(t("pr.mine"))}</b> ${esc(P.mine)}</p>`
          : "",
        listaObras
          ? `<div class="works"><b>${esc(t("pr.works"))}</b>`
            + `<ol>${listaObras}</ol></div>`
          : "",
      ].filter(Boolean).join("");

      return `
        <article class="project${vivo ? " live" : ""}">
          <p class="when">
            <span class="years">${esc(p.from)}\u2013${esc(p.to)}</span>
            ${vivo ? `<span class="live-tag">${esc(t("proj.active"))}</span>` : ""}
          </p>
          <h3>${p.acronym ? `<span class="acronym">${esc(p.acronym)}</span>` : ""}${esc(P.title)}${pi}</h3>
          <p class="funder">${esc(p.funder)}${P.note ? ` \u2014 ${esc(P.note)}` : ""}</p>
          ${gente ? `<p class="people">${gente}</p>` : ""}
          ${datos ? `<p class="meta">${datos}</p>` : ""}
          ${ficha ? `<div class="proj-facts">${ficha}</div>` : ""}
          ${texto ? `<details class="proj-card">`
            + `<summary>${esc(obras.length
                  ? t("pr.about.works").replace("{n}", obras.length)
                  : t("pr.about"))}</summary>`
            + `<div class="proj-card__body">${texto}</div></details>` : ""}
        </article>`;
    }).join("");

    appendToggle(host, {
      total, limit, flag: "projects",
      moreKey: "more.generic", lessKey: "less.generic",
      remaining: total - limit,
      rerender: renderProjects,
    });

    $$("#scope-chips button").forEach((btn) => {
      const mio = btn.dataset.scope;
      btn.setAttribute("aria-pressed", String(mio === ambito));
      btn.onclick = () => {
        state.projectScope = mio;
        // Al cambiar de filtro la lista se recoge: si no, "ver mas"
        // queda pulsado sobre un conjunto que ya no es el mismo.
        state.expanded.projects = false;
        renderProjects();
      };
    });
  }

  /* ── teaching & supervision ──────────────────────────────── */

  function renderAtenea() {
    const host = $("#atenea");
    const a = state.content.atenea;
    if (!host || !a) return;
    const A = a[state.lang];
    const fmt = nf();

    // The three branch names and the two highlighted sentences carry inline
    // <b> from content.json, so this block is written as trusted content.
    host.innerHTML = `
      <div class="feature-head">
        <div class="feature-id">
          <span class="atenea-logo" aria-hidden="true"></span>
          <div>
            <h3>${esc(t("atenea.h"))}</h3>
            <p class="feature-sub">${esc(A.expansion)}</p>
          </div>
        </div>
        <div class="feature-statsbox">
          <ul class="feature-stats">
            ${a.stats.map((s) => `
              <li><b>${fmt.format(s.value)}</b><span>${esc(t(s.key))}</span></li>
            `).join("")}
          </ul>
          ${a.stats_course
            // Sin el curso, cuatro numeros se leen como el total de ocho
            // años de programa, y son de uno.
            ? `<p class="feature-statsnote">${esc(t("atenea.course"))}</p>` : ""}
        </div>
      </div>
      <div class="feature-body">
        <p>${A.text}</p>
        <p class="feature-award">${esc(A.award)}</p>
        <p>${A.next}</p>
        <p><a href="${esc(a.url)}" rel="noopener">${esc(t("atenea.visit"))}</a></p>
      </div>`;
  }

  /* Docencia en cifras, con el mismo bloque que las bibliometricas:
     la seccion era la unica que entraba sin un solo numero. Salen a
     mano de content.json, que no hay de donde rasparlas. */
  function renderTeachingFigures() {
    const host = $("#teach-metrics");
    const cfg = state.content.teaching_figures;
    if (!host || !cfg) return;
    const fmt = nf();
    host.innerHTML = cfg.items.map((m) => `
      <div class="metric">
        <dt>${esc(t(m.key))}</dt>
        <dd class="num">${fmt.format(m.value)}</dd>
        <dd class="src">${esc(t(m.src))}</dd>
      </div>`).join("");
  }

  /* Las convocatorias de innovacion docente del programa ATENEA, bajo
     su ficha: son la misma historia contada por sus concesiones. */
  /* "IPs: A, B y C". La conjuncion y el rotulo estan traducidos; los
     nombres, en orden, van en cada convocatoria. */
  function ips(x) {
    const n = x.ips || [];
    if (!n.length) return "";
    const lista = n.length === 1 ? n[0]
      : `${n.slice(0, -1).join(", ")} ${t("conj.y")} ${n[n.length - 1]}`;
    return `${t("pid.ips")}: ${lista}`;
  }

  function renderPids() {
    const host = $("#pid-list");
    const cfg = state.content.teaching_projects;
    if (!host || !cfg) return;
    host.innerHTML = `
      <h4 class="pids-h">${esc(t("pid.h"))}</h4>`
      + cfg.items.map((x) => {
        // De los proyectos en que solo participo, lo que cuenta es la
        // valoracion que les puso la UVa al cerrarlos; de los que
        // dirige, quienes los dirigen.
        const pie = [
          x.call, x.course,
          x.ips ? ips(x) : "",
          x.team ? t("pid.team").replace("{n}", x.team) : "",
          x.coord ? `${t("pid.coord")}: ${x.coord}` : "",
        ].filter(Boolean).join(" \u00b7 ");
        /* Si los materiales estan depositados, el enlace: es lo que
           permite comprobar que el proyecto produjo algo. */
        const dep = (x.uvadoc || []).map((h, i) => `<a
          href="https://uvadoc.uva.es/handle/${esc(h)}" rel="noopener"
          >${esc(t("tfg.uvadoc"))}${(x.uvadoc || []).length > 1 ? ` ${i + 1}` : ""}</a>`)
          .join(" \u00b7 ");
        return `
        <div class="course">
          <b>${esc(x[state.lang])}</b>
          <span>${esc(pie)}${dep ? ` \u00b7 ${dep}` : ""}</span>
          ${x.rating ? `<em class="rated">${esc(t("pid.rated"))} `
            + `<b>${esc(x.rating)}</b></em>` : ""}
          ${x.score ? `<em class="rated"><b>${esc(t("pid.score")
            .replace("{n}", nf().format(x.score)))}</b></em>` : ""}
        </div>`;
      }).join("");
  }

  /* La guia docente de cada asignatura, en la web de la UVa.
   *
   * El enlace no se guarda entero: en content.json van el plan y el
   * codigo, que no cambian, y el curso va una sola vez. Asi, pasar al
   * curso siguiente es cambiar un numero. Quien no tiene codigo sale
   * sin enlace, que es mejor que un enlace roto. */
  function urlGuia(c) {
    const cfg = state.content.teaching_guides;
    if (!c.guia || !cfg || !cfg.patron) return "";
    return cfg.patron
      .replace("{curso}", cfg.curso)
      .replace("{plan}", c.guia.plan)
      .replace("{codigo}", c.guia.codigo);
  }

  // El logo del centro de la titulacion, para la cabecera del grupo.
  // Va como mascara: el ancho lo fija la proporcion, que la mascara
  // no conoce, y el color lo pone la hoja de estilos.
  function logoTit(c) {
    const cfg = state.content.degree_logos;
    const L = cfg && c.guia && cfg[String(c.guia.plan)];
    if (!L) return "";
    // La mascara va en el atributo y no en una variable: una url
    // dentro de una propiedad personalizada se resuelve contra la
    // hoja de estilos, y saldria assets/css/assets/img/... Ya paso
    // una vez con el logo del GIB.
    const ruta = esc(cfg.carpeta + L.archivo);
    return `<span class="courses-logo" style="`
      + `-webkit-mask-image:url('${ruta}');mask-image:url('${ruta}');`
      + `--prop:${Number(L.proporcion) || 1};`
      + `--esc:${Number(L.escala) || 1}"></span>`;
  }

  /* Docencia impartida fuera: setenta y nueve horas en Ottawa que no
     son docencia reglada y por eso no estan en la tabla de
     asignaturas, pero que en una acreditacion cuentan, y ademas
     cuentan como internacionales. */
  function renderTeachingAbroad() {
    const host = $("#teaching-abroad");
    const cfg = state.content.teaching_abroad;
    if (!host || !cfg) return;
    const total = (cfg.items || []).reduce((a, x) => a + (x.hours || 0), 0);
    host.innerHTML = `
      <h3 class="sub">${esc(t("teach.abroad"))}</h3>
      <p class="abroad-where">${esc(cfg.centre)} · `
      + `<span class="nm">${esc(t("teach.hours").replace("{n}", total))}</span></p>
      <ul class="abroad">`
      + (cfg.items || [])
        .slice()
        .sort((a, b) => String(a.date).localeCompare(String(b.date)))
        .map((x) => {
          const L = x[state.lang] || {};
          return `<li>
            <span class="ab-when">${esc(String(x.date).slice(0, 4))}</span>
            <span class="ab-body"><b>${esc(L.name)}</b>
              <span>${esc(L.kind)} · ${esc(L.host)} · `
              + `${esc(t("teach.hours").replace("{n}", x.hours))}</span></span>
          </li>`;
        }).join("")
      + `</ul>`;
  }

  /* Jornadas y talleres para estudiantes: no son docencia reglada ni
     son el PID, son lo que el PID produjo. Van debajo de los PID,
     porque es de donde salen. */
  function renderTeachingEvents() {
    const host = $("#teaching-events");
    const cfg = state.content.teaching_events;
    if (!host || !cfg) return;
    host.innerHTML = `<h4 class="pids-h">${esc(t("teach.events"))}</h4>`
      + (cfg.items || []).map((x) => {
        const L = x[state.lang] || {};
        const pie = [
          L.role,
          String(x.date).slice(0, 4),
          t("teach.hours").replace("{n}", String(x.hours).replace(".", ",")),
          x.online ? t("teach.online") : "",
          L.from,
        ].filter(Boolean).join(" · ");
        /* El ISBN de las actas convierte el taller en publicacion, y
           el enlace del deposito deja comprobarlo. */
        const extra = [
          x.isbn ? `ISBN ${esc(x.isbn)}` : "",
          x.uvadoc ? `<a href="https://uvadoc.uva.es/handle/${esc(x.uvadoc)}"
            rel="noopener">${esc(t("tfg.uvadoc"))}</a>` : "",
        ].filter(Boolean).join(" \u00b7 ");
        return `
          <div class="course">
            <b>${esc(L.name)}</b>
            <span>${esc(pie)}${extra ? ` \u00b7 ${extra}` : ""}</span>
          </div>`;
      }).join("");
  }

  function renderTeaching() {
    const host = $("#teaching-list");
    if (host) {
      const cfg = state.content.teaching_guides || {};
      const curso = cfg.curso ? `${cfg.curso}-${cfg.curso + 1}` : "";
      // Agrupadas por titulacion: siete titulos seguidos no dicen de
      // donde sale cada uno, y la titulacion repetida debajo de cada
      // uno es un estribillo. Va de cabecera, y el orden lo pone el
      // JSON, que ya viene de grado a master.
      let titulacion = null;
      host.innerHTML = state.content.teaching.map((c) => {
        const C = c[state.lang];
        const url = urlGuia(c);
        const rotulo = url
          ? `<a href="${esc(url)}" target="_blank" rel="noopener"`
            + ` title="${esc(t("teach.guia").replace("{curso}", curso))}">`
            + `${esc(C.name)}</a>`
          : esc(C.name);
        // Los simuladores que escribe para la asignatura, cuando los hay
        const sim = state.content.simulab;
        const extra = (c.simulab && sim && sim.patron)
          ? `<span><a class="simu" target="_blank" rel="noopener"`
            + ` href="${esc(sim.patron.replace("{sitio}", c.simulab))}">`
            + `${esc(t("teach.simu"))}</a></span>`
          : "";
        const cabecera = C.degree === titulacion
          ? "" : `<h4 class="courses-h${logoTit(c) ? " con-logo" : ""}">`
            + `${logoTit(c)}${esc(C.degree)}</h4>`;
        titulacion = C.degree;
        return `${cabecera}<div class="course"><b>${rotulo}</b>${extra}</div>`;
      }).join("");
    }

    const sup = $("#supervision");
    if (!sup) return;
    const theses = state.content.theses;
    sup.innerHTML = `
      <section class="sup-block">
      <h4>${esc(t("sup.h.phd"))}<span class="n">${theses.length}</span><i>${esc(t("sup.inprog"))}</i></h4>
      <div class="courses">
        ${theses.map((th) => `
          <div class="course">
            <b>${esc(th[state.lang])}</b>
            <span>${esc(th.student)} · ${esc(th.programme[state.lang])} · ${esc(th.from)}–</span>
          </div>`).join("")}
      </div>
      </section>
    `;
    renderTfgs();
  }

  // Tesis, TFM y TFG son tres cosas distintas y antes se leian como
  // una sola lista. Cada una va en su bloque, con su encabezado y su
  // contador.
  //
  // Director y tutor no se distinguen: segun el son lo mismo, y la
  // web no va a inventar una jerarquia que la universidad no hace.
  /* El texto completo, en UVaDOC.
   *
   * De cada trabajo se guarda solo el handle: el que no lo tiene sale
   * sin enlace, porque o no esta depositado o aun no se ha
   * defendido. */
  function rotuloTfg(x) {
    const titulo = esc(x[state.lang]);
    const cfg = state.content.tfg_repo;
    if (!x.uvadoc || !cfg || !cfg.patron) return titulo;
    // Admite el handle (10324/NNNNN) y la direccion entera, que es
    // como UVaDOC las da desde que cambio de version.
    const url = /^https?:/.test(x.uvadoc)
      ? x.uvadoc : cfg.patron.replace("{id}", x.uvadoc);
    return `<a href="${esc(url)}" target="_blank" rel="noopener"`
      + ` title="${esc(t("sup.uvadoc"))}">${titulo}</a>`;
  }

  function renderTfgs() {
    const host = $("#tfg-list");
    const todos = state.content.tfgs;
    if (!host || !todos || !todos.length) return;

    const limit = state.content.collapse?.tfgs ?? 5;

    const bloque = (kind, flag) => {
      const items = todos.filter((x) => x.kind === kind);
      if (!items.length) return "";
      const visible = state.expanded[flag] ? items : items.slice(0, limit);
      return `
        <section class="sup-block" data-kind="${kind}" data-flag="${flag}">
          <h4>${esc(t("sup.h." + kind))}<span class="n">${items.length}</span></h4>
          <ol class="tfg-items">
            ${visible.map((x) => `
              <li>
                <b>${rotuloTfg(x)}</b>
                <span>`
                  + (x.student ? `${esc(x.student)} \u00b7 ` : "")
                  + `${esc(x.degree[state.lang])} \u00b7 ${esc(x.course)}`
                  /* El enlace al deposito: la evidencia mas limpia de
                     que el trabajo existe y de quien lo dirigio. */
                  + (x.uvadoc
                      ? ` \u00b7 <a href="https://uvadoc.uva.es/handle/${esc(x.uvadoc)}"
                           rel="noopener">${esc(t("tfg.uvadoc"))}</a>`
                      : "")
                  + `</span>
              </li>`).join("")}
          </ol>
        </section>`;
    };

    // Las practicas externas van detras, con la misma ficha que un
    // trabajo dirigido: entidad de acogida, estudiante y curso.
    host.innerHTML = bloque("tfm", "tfms") + bloque("tfg", "tfgs")
      + bloque("prac", "pracs");

    $$(".sup-block", host).forEach((sec) => {
      const n = todos.filter((x) => x.kind === sec.dataset.kind).length;
      appendToggle(sec, {
        total: n, limit, flag: sec.dataset.flag,
        moreKey: "more.generic", lessKey: "less.generic",
        remaining: n - limit,
        rerender: renderTfgs,
      });
    });
  }

  /* ── recognition ─────────────────────────────────────────── */

  /* El raspado trae los premios en español. La version inglesa busca
     su traduccion en content.json por un fragmento del texto; si no
     la encuentra, deja el original, que es mejor que un hueco. */
  function enIngles(texto) {
    if (state.lang !== "en") return texto;
    const tabla = state.content.awards_en?.items || [];
    const hallado = tabla.find((x) => texto.includes(x.match));
    return hallado ? hallado.text : texto;
  }

  function renderRecognition() {
    const awardsHost = $("#awards-list");
    if (awardsHost) {
      awardsHost.parentNode.querySelector(".more")?.remove();
      // Entries the scraper could not attribute by full surname are shown only
      // when the CV corroborates them (content.json → awards_confirmed_by_cv).
      const allow = state.content.awards_confirmed_by_cv || [];
      const scraped = (state.profile.awards || [])
        .filter((a) => a.confirmed || allow.some((needle) => a.text.includes(needle)))
        .map((a) => ({ year: a.year, text: enIngles(a.text) }));

      // Teaching awards do not appear in the group's research repository,
      // so they are kept by hand in content.json and merged in here.
      const extra = (state.content.awards_extra || [])
        .map((a) => ({ year: a.year, text: a[state.lang] }));

      const awards = [...scraped, ...extra]
        .sort((a, b) => (b.year || 0) - (a.year || 0));

      const limit = state.content.collapse?.awards ?? 5;
      const visible = state.expanded.awards ? awards : awards.slice(0, limit);

      awardsHost.innerHTML = visible.map((a) => `
        <li><span class="yr">${a.year || "—"}</span><span>${esc(a.text)}</span></li>
      `).join("");

      appendToggle(awardsHost.parentNode, {
        total: awards.length, limit, flag: "awards",
        moreKey: "more.generic", lessKey: "less.generic",
        remaining: awards.length - limit,
        rerender: renderRecognition,
      });
    }

    const serviceHost = $("#service-list");
    if (serviceHost) {
      // La linea de las revisiones se escribe sola con lo que ORCID
      // publica: la anterior venia de un certificado de 2022 y se habia
      // quedado treinta revisiones corta.
      const rv = (state.profile.metrics || {}).reviews;
      serviceHost.innerHTML = state.content.service
        .map((s) => {
          let texto = s[state.lang];
          if (s.auto === "reviews" && rv && rv.count) {
            texto = t("rec.reviews")
              .replace("{n}", nf().format(rv.count))
              .replace("{j}", nf().format(rv.journals))
              .replace("{a}", rv.from)
              .replace("{b}", rv.to);
          }
          return `<li>${icon("i-advise")}<span>${esc(texto)}</span></li>`;
        })
        .join("");
    }

    // A que pertenece, que no es lo mismo que lo que hace para
    // otros: eso esta arriba, en el servicio.
    const membHost = $("#memb-list");
    const memb = state.content.memberships;
    if (membHost && memb) {
      membHost.innerHTML = (memb.items || []).map((x) => {
        const M = x[state.lang] || {};
        const nombre = x.url
          ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">`
            + `${esc(x.org)}</a>`
          : esc(x.org);
        const pie = [M.note, x.since
          ? t("memb.since").replace("{y}", x.since) : ""]
          .filter(Boolean).join(" \u00b7 ");
        return `<li>${icon("i-advise")}<span><b>${esc(M.role)}</b> — `
          + `${nombre}${pie ? `<em class="memb-note">${esc(pie)}</em>` : ""}`
          + `</span></li>`;
      }).join("");
    }

    const patHost = $("#patents");
    if (patHost) {
      // La patente pesa mas que los registros de software, asi que va
      // delante y con su propia ficha, no como un punto mas de lista.
      patHost.innerHTML = (state.content.patents || []).map((p) => `
        <article class="patent">
          <p class="kicker">${icon("i-patent")}${esc(t("rec.patent"))}</p>
          <h4>${esc(p[state.lang])}</h4>
          <p class="refs">
            <span class="num">${esc(p.number)}</span>
            <span>${esc(p.pct)}</span>
            <span>${esc(t("rec.patent.of"))}: ${esc(p.holder)}</span>
          </p>
        </article>`).join("");
    }

    // Los contratos salen en dos sitios: con la patente y los
    // registros, que es donde la acreditacion busca la transferencia,
    // y al pie de la lista de proyectos, porque es lo que se parece a
    // un proyecto aunque no sea convocatoria competitiva.
    const tarjetasContrato = () => contratos().map((x) => {
      const L = x[state.lang] || {};
      const anos = x.end && String(x.end).slice(0, 4) !== String(x.start).slice(0, 4)
        ? `${String(x.start).slice(0, 4)}–${String(x.end).slice(0, 4)}`
        : String(x.start).slice(0, 4);
      const titulo = x.url
        ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(L.title)}</a>`
        : esc(L.title);
      return `
        <article class="patent contract">
          <p class="kicker">${icon("i-patent")}${esc(L.law)}</p>
          <h4>${titulo}</h4>
          <p class="refs">
            <span class="num">${esc(L.role)}</span>
            <span>${esc(x.company)} · ${esc(x.place)}</span>
            <span>${esc(anos)}</span>
            <span>${esc(new Intl.NumberFormat(
              state.lang === "es" ? "es-ES" : "en-GB",
              { style: "currency", currency: "EUR",
                maximumFractionDigits: 0 }).format(Number(x.amount)))}</span>
          </p>
          <p class="contract-what">${esc(L.what)}</p>
        </article>`;
    }).join("");

    const conHost = $("#contracts");
    if (conHost) {
      conHost.innerHTML = `<h3 class="sub">${esc(t("rec.ip.contracts"))}</h3>`
        + tarjetasContrato();
    }
    const conProy = $("#contracts-proj");
    if (conProy) {
      conProy.innerHTML = `<h3 class="sub">${esc(t("proj.contracts"))}</h3>`
        + tarjetasContrato();
    }

    const ipHost = $("#ip-list");
    if (ipHost) {
      ipHost.innerHTML = state.content.ip
        .map((s) => `<li>${icon("i-code")}<span>${esc(s[state.lang])}</span></li>`)
        .join("");
    }
  }

  /* ── pestañas ────────────────────────────────── */
  /* Un solo panel visible por grupo. Teclado completo, porque un
     tablist que no responde a las flechas no es un tablist.

     Al mostrarse un panel se avisa con un evento: ECharts no sabe
     dimensionarse dentro de un contenedor oculto, asi que necesita
     enterarse del momento exacto en que deja de estarlo. */
  function initTabs() {
    $$("[data-tabs]").forEach((group) => {
      const tabs = Array.from(group.querySelectorAll('[role="tab"]'));
      if (!tabs.length) return;

      const show = (tab, focus) => {
        tabs.forEach((other) => {
          const on = other === tab;
          other.setAttribute("aria-selected", String(on));
          other.tabIndex = on ? 0 : -1;
          const panel = document.getElementById(
            other.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
        const panel = document.getElementById(tab.getAttribute("aria-controls"));
        if (panel) {
          window.dispatchEvent(new CustomEvent("jgp:tabshown", { detail: panel }));
        }
      };

      tabs.forEach((tab, i) => {
        tab.addEventListener("click", () => show(tab, false));
        tab.addEventListener("keydown", (ev) => {
          const map = { ArrowRight: 1, ArrowLeft: -1, Home: "first", End: "last" };
          const move = map[ev.key];
          if (move === undefined) return;
          ev.preventDefault();
          const next = move === "first" ? 0
            : move === "last" ? tabs.length - 1
            : (i + move + tabs.length) % tabs.length;
          show(tabs[next], true);
        });
      });
    });
  }

  /* ── gráficos ─────────────────────────────────────────────── */

  function paintCharts() {
    if (!window.JGPCharts || !state.profile) return;

    const net = state.profile.collaboration;
    const sub = $("#net-sub");
    if (sub && net) {
      sub.textContent = t("g.net.sub")
        .replace("{n}", nf().format(net.nodes.length))
        .replace("{m}", net.threshold)
        .replace("{total}", nf().format(net.total_coauthors));
      // En un movil los nodos van sin nombre, porque se pisarian: hay
      // que decir donde esta el nombre.
      if (window.matchMedia("(max-width: 560px)").matches) {
        sub.textContent += ` \u00b7 ${t("g.net.tap")}`;
      }
    }

    window.JGPCharts.render({
      profile: state.profile,
      content: state.content,
      lang: state.lang,
      onYearClick: (year, grupo) => {
        const kinds = (grupo?.kinds || [])
          .filter((k) => (state.profile.metrics.by_kind || {})[k]);
        const mismos = kinds.length
          && kinds.length === state.kinds.size
          && kinds.every((k) => state.kinds.has(k));
        // Pulsar el mismo segmento otra vez lo suelta: vuelve el año
        // entero y los tipos de serie.
        const suelta = state.year === year && mismos;
        state.year = suelta ? null : year;
        if (kinds.length) {
          state.kinds = suelta ? new Set(["journal"]) : new Set(kinds);
          renderKindChips();
          syncQualityRow();
        }
        state.expanded.pubs = false;
        renderPublications();
        // La lista vive ahora en su propia pestaña: filtrar desde el
        // grafico sin abrirla dejaria el filtro puesto en un sitio que
        // no se ve.
        $("#t-list")?.click();
        $("#pub-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    });
  }

  /* ── efectos ──────────────────────────────────────────────── */

  /* Aparicion al entrar en pantalla. Si no hay IntersectionObserver, todo
     queda visible: el efecto es un anadido, nunca un requisito. */
  function initReveal() {
    const targets = $$(".band-body > *, .hero-text > *, .hero-photo");
    if (!targets.length) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("reveal", "seen"));
      return;
    }

    targets.forEach((el) => el.classList.add("reveal"));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("seen");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    targets.forEach((el) => io.observe(el));
  }

  /* Las cifras suben desde cero la primera vez que se ven. Con movimiento
     reducido se escriben directamente. */
  function initCounters() {
    const nums = $$(".metric .num");
    if (!nums.length) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !("IntersectionObserver" in window)) return;

    const run = (el) => {
      const text = el.textContent.trim();
      const target = Number(text.replace(/[^\d]/g, ""));
      if (!target || target > 100000) return;      // solo cifras limpias
      const suffix = text.replace(/[\d.,\s]/g, "");
      const t0 = performance.now();
      const ms = 900;

      const tick = (now) => {
        // El primer fotograma puede traer una marca de tiempo anterior
        // a t0, y sin el max la cifra salia en negativo un instante.
        const k = Math.min(1, Math.max(0, (now - t0) / ms));
        const eased = 1 - Math.pow(1 - k, 3);      // frena al final
        el.textContent = nf().format(Math.round(target * eased)) + suffix;
        if (k < 1) requestAnimationFrame(tick);
        else el.textContent = text;                // el valor exacto, intacto
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    nums.forEach((el) => io.observe(el));
  }

  /* ── el PDF ──────────────────────────────────────────────── */

  /* El PDF lo compone assets/js/pdf.js con los mismos datos que la
     pagina y en el idioma activo. Aqui solo se le pasa el contexto y
     se entretiene al que ha pulsado: la primera vez hay que bajar dos
     megas de libreria y componer veintitantas paginas, y sin aviso
     parece que el boton no ha hecho nada. */
  function initPdf() {
    const boton = $("#pdf-btn");
    const menu = $("#pdf-menu");
    if (!boton) return;
    if (!window.JGPPdf) { boton.hidden = true; return; }

    const etiqueta = boton.querySelector("span");
    let ocupado = false;

    const abre = (si) => {
      if (!menu) return;
      menu.hidden = !si;
      boton.setAttribute("aria-expanded", String(si));
    };

    const descarga = (cual, seleccion) => {
      if (ocupado) return;
      ocupado = true;
      abre(false);
      boton.disabled = true;
      if (etiqueta) etiqueta.textContent = t("pdf.wait");

      window.JGPPdf.generate({
        content: state.content,
        profile: state.profile,
        lang: state.lang,
      }, cual, seleccion).catch((err) => {
        console.error("PDF:", err);
        if (etiqueta) etiqueta.textContent = t("pdf.fail");
      }).finally(() => {
        ocupado = false;
        boton.disabled = false;
        // Si ha fallado, el aviso se queda un momento antes de
        // volver a poner "PDF".
        setTimeout(() => {
          if (etiqueta) etiqueta.textContent = t("pdf.btn");
        }, 2600);
      });
    };

    // Sin menu en el HTML —una version vieja en cache— el boton
    // sigue bajando el dosier, que es lo que hacia antes.
    if (!menu) {
      boton.addEventListener("click", () => descarga("dosier"));
      return;
    }

    boton.addEventListener("click", (e) => {
      e.stopPropagation();
      abre(menu.hidden);
    });
    menu.querySelectorAll("[data-pdf]").forEach((b) => {
      b.addEventListener("click", () => {
        // El dosier lo lleva todo y no hay nada que elegir; el
        // curriculum se arma a la carta, porque cada convocatoria
        // pide una cosa distinta.
        if (b.dataset.pdf === "cv" && pregunta()) return;
        descarga(b.dataset.pdf);
      });
    });

    /* El checklist. Devuelve true si se ha hecho cargo de la
       descarga: entonces el que ha pulsado espera al dialogo. */
    function pregunta() {
      const dlg = $("#cv-pick");
      const lista = $("#cv-pick-list");
      if (!dlg || !lista || !window.JGPPdf.piezas
          || typeof dlg.showModal !== "function") return false;

      const marcado = state.cvPick || window.JGPPdf.porDefecto();
      lista.innerHTML = window.JGPPdf.piezas.map(([clave, etiqueta]) => `
        <label class="cv-pick-item">
          <input type="checkbox" value="${esc(clave)}"
                 ${marcado[clave] ? "checked" : ""}>
          <span>${esc(t(etiqueta))}</span>
        </label>`).join("");

      const cajas = () => [...lista.querySelectorAll("input")];
      $("#cv-pick-all").onclick = () => {
        cajas().forEach((c) => { c.checked = true; });
      };
      $("#cv-pick-none").onclick = () => {
        cajas().forEach((c) => { c.checked = false; });
      };

      abre(false);
      dlg.returnValue = "";
      dlg.showModal();
      dlg.addEventListener("close", () => {
        if (dlg.returnValue !== "go") return;
        const sel = {};
        cajas().forEach((c) => { sel[c.value] = c.checked; });
        // Se recuerda para la proxima vez, mientras dure la visita.
        state.cvPick = sel;
        descarga("cv", sel);
      }, { once: true });
      return true;
    }
    document.addEventListener("click", (e) => {
      if (!menu.hidden && !menu.contains(e.target)) abre(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menu.hidden) { abre(false); boton.focus(); }
    });
  }

  /* ── los contratos ───────────────────────────────────────── */

  /* Dos origenes. El Portal de la Ciencia los da todos cada lunes,
     con lo que la ficha afirma; content.json guarda ademas el texto
     escrito a mano de los que merecen contarse mejor, emparejado por
     portal_id. Gana lo escrito a mano, y lo que solo esta en el
     Portal sale igualmente: el contrato con EQA aparecio en junio de
     2026 y no se publico hasta que alguien lo trajo a mano, que es
     justo lo que no debe volver a pasar. */
  function contratos() {
    const aMano = ((state.content.contracts || {}).items || []);
    const sueltos = (state.profile.contracts || [])
      .filter((c) => !aMano.some((x) => x.portal_id === c.portal_id))
      .map((c) => ({
        portal_id: c.portal_id,
        role: nombreEs(c.ip) ? "ip" : "researcher",
        start: c.start, end: c.end,
        amount: c.amount,
        company: c.company,
        place: c.scope,
        url: c.url,
        es: { title: c.title, what: "",
              law: `Contrato del artículo ${c.article} de la LOSU`,
              role: nombreEs(c.ip) ? "Investigador responsable"
                                   : "Miembro del equipo" },
        en: { title: c.title, what: "",
              law: `Article ${c.article} contract`,
              role: nombreEs(c.ip) ? "Principal investigator"
                                   : "Research team member" },
      }));
    return [...aMano, ...sueltos]
      .sort((a, b) => String(b.start).localeCompare(String(a.start)));
  }

  const nombreEs = (quien) => /G[oó]mez[-\s]?Pilar/i.test(String(quien || ""));

  /* ── el resumen y los indicadores ────────────────────────── */

  /* Las cifras de estos dos textos no se escriben a mano: en el JSON
     van entre llaves y aqui se rellenan con lo que digan los datos.
     Es la leccion del CVN, que seguia diciendo 64 articulos y 1892
     citas cuando ya eran otros. Si un marcador no se conoce, se deja
     como esta: mejor una llave a la vista que un numero inventado. */
  function cifrasTexto() {
    const p = state.profile;
    const c = state.content;
    const m = p.metrics || {};
    const oa = m.openalex || {};
    const wos = m.wos || c.wos || {};
    const rev = m.reviews || {};
    const q = m.quartiles || {};
    const kind = m.by_kind || {};
    const jcr = m.jcr_articles || 0;
    const pct = (n) => (jcr ? Math.round((n / jcr) * 100) : 0);
    const conOa = p.publications.filter((x) => x.oa !== undefined);
    const proy = c.projects || [];
    const ambito = (s) => proy.filter((x) => x.scope === s).length;
    const n = (v) => nf().format(v);

    return {
      jcr: n(jcr),
      q1: n(q.Q1 || 0), q1pct: String(pct(q.Q1 || 0)),
      d1: n(q.D1 || 0), d1pct: String(pct(q.D1 || 0)),
      libros: n(kind.book || 0),
      congint: n(kind.conf_int || 0),
      congnac: n((kind.conf_nat || 0) + (kind.conf_teach || 0)),
      congresos: n((kind.conf_int || 0) + (kind.conf_nat || 0)
                   + (kind.conf_teach || 0)),
      woscitas: n(wos.citations || 0), wosh: n(wos.h_index || 0),
      wosfecha: fechaLarga(wos.as_of) || "—",
      oacitas: n(oa.citations || 0), oah: n(oa.h_index || 0),
      oai10: n(oa.i10_index || 0),
      oapct: String(conOa.length
        ? Math.round((conOa.filter((x) => x.oa).length / conOa.length) * 100)
        : 0),
      paises: n((p.countries || []).length),
      coautores: n((p.collaboration || {}).total_coauthors || 0),
      tesis: n((c.theses || []).length),
      tfg: n((c.tfgs || []).length),
      proyectos: n(proy.length),
      europeos: n(ambito("europeo")),
      nacionales: n(ambito("nacional")),
      autonomicos: n(ambito("autonomico")),
      sexenios: n((c.sexenios || {}).count || 0),
      sexeniospan: ((c.sexenios || {}).span || "").replace(/\s*·\s*/, " y "),
      revisiones: n(rev.count || 0), revistas: n(rev.journals || 0),
      revdesde: String(rev.from || ""), revhasta: String(rev.to || ""),
      premios: n((p.awards || []).length + (c.awards_extra || []).length),
      software: n((c.ip || []).length),
      patentes: n((c.patents || []).length),
      contratos: n(contratos().length),
    };
  }

  const conCifras = (texto, cifras) => String(texto)
    .replace(/\{(\w+)\}/g, (todo, clave) => (clave in cifras
      ? cifras[clave] : todo));

  function renderResumen() {
    const cifras = cifrasTexto();
    const pon = (sel, parrafos, clase) => {
      const host = $(sel);
      if (!host || !parrafos) return;
      host.innerHTML = parrafos
        .map((x) => `<p class="${clase}">${esc(conCifras(x, cifras))}</p>`)
        .join("");
    };
    pon("#cv-summary", (state.content.cv_summary || {})[state.lang], "sum-p");
    pon("#cv-indicators", (state.content.cv_indicators || {})[state.lang],
        "ind-p");
  }

  /* ── la tarjeta de contacto ──────────────────────────────── */

  /* El .vcf es un fichero de verdad (tarjeta.vcf, en la raiz, que
     hace scripts/vcf.py con los datos de content.json). Se armaba
     aqui con un blob y habia navegadores que se tragaban la descarga
     sin decir nada; un enlace normal lo abre cualquiera, y el telefono
     ensena la ficha y pregunta si se guarda. Aqui solo queda el
     correo, que sale del JSON y se escribe desde aqui: asi no esta
     en el HTML que leen los robots que recolectan direcciones. */
  function initVcard() {
    const correo = $("#correo");
    const c = state.content.contact_card || {};
    if (!correo) return;
    if (c.email) {
      correo.textContent = c.email;
      correo.href = `mailto:${c.email}`;
    } else {
      correo.closest("span")?.remove();
    }
  }

  /* ── boot ────────────────────────────────────────────────── */

  /* ── movilidad ───────────────────────────────────────────────
     Una estancia no se mide en meses, se mide en lo que sigue
     produciendo: la de Ottawa duro cuatro meses de 2017 y la
     colaboracion con aquel grupo no ha parado desde entonces. La
     cuenta de publicaciones conjuntas se saca de profile.json con el
     apellido del anfitrion, de modo que se actualiza sola. */
  function renderStays() {
    const host = $("#stays-list");
    if (!host) return;
    const stays = (state.content.stays || {}).items || [];
    const pubs = state.profile.publications || [];

    host.innerHTML = stays.map((e) => {
      const L = e[state.lang] || {};
      const juntas = e.coauthor
        ? pubs.filter((p) => String(p.authors || "").includes(e.coauthor))
              .sort((a, b) => b.year - a.year || b.month - a.month)
        : [];
      const anos = juntas.length
        ? `${juntas[juntas.length - 1].year}–${juntas[0].year}`
        : "";

      const lista = juntas.map((w) => `<li>`
        + `<span class="w-title">${esc(w.title)}</span>`
        + (/[.?!]$/.test(w.title) ? "" : ".")
        + (w.journal ? ` <i>${esc(w.journal)}</i>` : "")
        + (w.year ? `, ${esc(w.year)}` : "")
        + (w.doi
            ? `. <a href="https://doi.org/${esc(doiLimpio(w.doi))}" target="_blank"`
              + ` rel="noopener">${esc(doiLimpio(w.doi))}</a>`
            : "")
        + `</li>`).join("");

      const fechas = `${fechaCorta(e.start)} – ${fechaCorta(e.end)}`;
      const plazo = duracionDias(e.start, e.end);

      return `
        <article class="project stay">
          <p class="when"><span class="years">${esc(fechas)}</span>
            ${plazo ? `<span class="nm">(${esc(plazo)})</span>` : ""}</p>
          <h3>${esc(e.centre)}</h3>
          <p class="funder">${esc(e.unit)} — ${esc(e.city)}, ${esc(L.country)}</p>
          <p class="people"><b>${esc(t("stay.host"))}</b> <span class="nm">${esc(e.host)}</span></p>
          <p class="meta">${esc(L.purpose)}${L.funder ? ` · ${esc(L.funder)}` : ""}</p>
          <p class="about">${esc(L.what)}</p>
          ${L.legacy ? `<p class="mine"><b>${esc(t("stay.legacy"))}</b> ${esc(L.legacy)}</p>` : ""}
          ${e.paper ? `<p class="stay-paper"><b>${esc(t("stay.paper"))}.</b> `
            + `<span class="w-title">${esc(e.paper.title)}</span>. `
            + `<i>${esc(e.paper.journal)}</i>, ${esc(e.paper.year)}. `
            + `<a href="https://doi.org/${esc(e.paper.doi)}" target="_blank"`
            + ` rel="noopener">${esc(e.paper.doi)}</a></p>` : ""}
          ${juntas.length ? `<details class="proj-card">`
            + `<summary>${esc(t("stay.joint").replace("{n}", juntas.length)
                              .replace("{span}", anos))}</summary>`
            + `<div class="proj-card__body"><div class="works"><ol>${lista}</ol></div></div>`
            + `</details>` : ""}
        </article>`;
    }).join("");
  }

  /* ── simuladores ─────────────────────────────────────────────
     Material docente propio, agrupado por el laboratorio al que
     pertenece. Solo los que ya funcionan: los que el sitio anuncia
     como proximos no se listan aqui, porque un enlace que no lleva a
     ninguna parte vale menos que no estar. */
  function renderSimulab() {
    const host = $("#simulab-list");
    if (!host) return;
    const sim = state.content.simulab || {};
    const base = (slug, file) => (sim.patron || "").replace("{sitio}", slug)
      + `apps/${file}.html`;

    host.innerHTML = (sim.labs || []).map((lab) => {
      const L = lab[state.lang] || {};
      return `
        <section class="lab">
          <h3><a href="${esc((sim.patron || "").replace("{sitio}", lab.slug))}"
                 rel="noopener">${esc(L.name)}</a></h3>
          <p class="lab-for">${esc(L.for)}</p>
          <ul class="sims">
            ${lab.apps.map((a) => {
              const A = a[state.lang] || {};
              return `<li>
                <a href="${esc(base(lab.slug, a.file))}" rel="noopener">${esc(A.name)}</a>
                <span>${esc(A.what)}</span>
              </li>`;
            }).join("")}
          </ul>
        </section>`;
    }).join("");

    /* El pie dice bajo que licencia estan y, cuando lo haya, el DOI:
       sin licencia aprobada por la OSI no son software libre, y una
       URL de GitHub Pages no es un identificador persistente. */
    const pie = [
      sim.repo ? `<a href="${esc(sim.repo)}" rel="noopener">${esc(t("tool.code"))}</a>` : "",
      sim.licence ? esc(sim.licence) : "",
      sim.doi ? `<a href="https://doi.org/${esc(sim.doi)}" rel="noopener">${esc(sim.doi)}</a>` : "",
    ].filter(Boolean);
    if (pie.length) {
      host.innerHTML += `<p class="lab-pie">${pie.join(" · ")}</p>`;
    }
  }

  /* Las herramientas no son simuladores de aula: son la
     infraestructura con la que el grupo lleva los trabajos de sus
     estudiantes. Van debajo, con su pie tecnico, porque lo que
     sostiene a treinta personas se cuenta de otra manera. */
  function renderTools() {
    const host = $("#tools-list");
    if (!host) return;
    const items = (state.content.tools || {}).items || [];
    if (!items.length) { host.innerHTML = ""; return; }
    host.innerHTML = items.map((h) => {
      const L = h[state.lang] || {};
      return `
        <section class="tool">
          <h3><a href="${esc(h.url)}" rel="noopener">${esc(L.name)}</a></h3>
          <p>${esc(L.what)}</p>
          <p class="tool-tech">${esc(L.tech)}
            ${h.repo ? ` · <a href="${esc(h.repo)}" rel="noopener">${esc(t("tool.code"))}</a>` : ""}
            ${h.licence ? ` · ${esc(h.licence)}` : ""}
            ${h.doi ? ` · <a href="https://doi.org/${esc(h.doi)}" rel="noopener">${esc(h.doi)}</a>` : ""}
          </p>
        </section>`;
    }).join("");
  }

  /* La memoria de verificacion de un titulo no es un proyecto de
     innovacion, pero el baremo la mete en el mismo apartado: diseñar
     una titulacion es innovacion docente. */
  function renderDegreeDesign() {
    const host = $("#degree-design");
    if (!host) return;
    const items = (state.content.degree_design || {}).items || [];
    if (!items.length) { host.innerHTML = ""; return; }
    host.innerHTML = `<ul class="dd-list">` + items.map((d) => {
      const L = d[state.lang] || {};
      return `<li>
        <b>${esc(L.title)}</b>
        <span>${esc(L.role)}${d.centre ? ` · ${esc(d.centre)}` : ""}${d.year ? ` · ${esc(d.year)}` : ""}</span>
        <em>${esc(L.what)}</em>
      </li>`;
    }).join("") + `</ul>`;
  }

  /* ── divulgacion ─────────────────────────────────────────── */
  function renderOutreach() {
    const host = $("#outreach-list");
    if (!host) return;
    const items = (state.content.outreach || {}).items || [];
    host.innerHTML = `<ul class="out-list">` + items.map((o) => {
      const L = o[state.lang] || {};
      // Un "0000" en la columna del año queda peor que un hueco: hay
      // una actividad cuyo triptico no lleva el año impreso.
      const ano = o.year_unknown ? "" : String(o.date).slice(0, 4);
      const tit = o.url
        ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(L.title)}</a>`
        : esc(L.title);
      return `<li>
        <span class="out-year">${esc(ano)}</span>
        <span class="out-kind">${esc(t("out." + o.kind))}</span>
        <span class="out-body"><b>${tit}</b>
          <span class="out-where">${esc([L.venue, o.org].filter(Boolean).join(" · "))}</span></span>
      </li>`;
    }).join("") + `</ul>`;
  }

  function renderAll() {
    applyLang();
    renderEpigraph();
    renderMetrics();
    renderLines();
    renderKindChips();
    syncQualityRow();
    renderPublications();
    paintCharts();
    renderProjects();
    renderAtenea();
    renderTeachingFigures();
    renderPids();
    renderResumen();
    renderTeaching();
    renderTeachingEvents();
    renderTeachingAbroad();
    renderRecognition();
    renderStays();
    renderSimulab();
    renderTools();
    renderDegreeDesign();
    renderOutreach();
  }

  async function boot() {
    initTheme();
    state.repaintTrace = initTrace();

    const yearEl = $("#year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    try {
      // credit.json es el unico que puede faltar sin que la pagina deje
      // de servir: si no esta, las publicaciones salen sin su desplegable.
      const [content, profile, credit] = await Promise.all([
        fetch("data/content.json").then((r) => r.json()),
        fetch("data/profile.json").then((r) => r.json()),
        fetch("data/credit.json").then((r) => r.json()).catch(() => null),
      ]);
      state.content = content;
      state.profile = profile;
      state.credit = credit;
    } catch (err) {
      console.error("Data load failed:", err);
      const counter = $("#pub-count");
      if (counter) counter.textContent = "No se han podido cargar los datos. Recarga la página.";
      return;
    }

    initLang();
    initFilters();
    initPdf();
    initVcard();
    initTabs();
    initReveal();
    initCounters();
    renderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
