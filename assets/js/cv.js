/* ─────────────────────────────────────────────────────────────
   Javier Gómez Pilar — el currículum a medida

   El menú del PDF de la portada da a elegir secciones enteras. Esto
   baja un escalón: cada artículo, cada proyecto, cada premio se marca
   por separado, porque una convocatoria de un programa de movilidad y
   un tribunal de acreditación no quieren el mismo documento.

   La lista no se escribe aquí: la da pdf.js, que es quien luego
   compone el PDF. Así la página enseña exactamente lo que el
   documento es capaz de imprimir, ni una cosa más ni una menos.

   Lo marcado se guarda en el navegador, de modo que volver a entrar
   no obliga a repetir el trabajo.
   ───────────────────────────────────────────────────────────── */

(() => {
  "use strict";

  const LANG_KEY = "jgp-lang";
  const THEME_KEY = "jgp-theme";
  const PICK_KEY = "jgp-cv-pick";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const lee = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* vale */ } };

  const esc = (s) => String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const estado = { content: null, profile: null, lang: "es", secs: [] };
  const t = (k) => estado.content?.ui?.[estado.lang]?.[k] ?? k;

  /* El tema se respeta: quien tenga la web en oscuro no espera que
     esta pagina se le encienda. */
  function tema() {
    const guardado = lee(THEME_KEY);
    if (guardado) document.documentElement.dataset.theme = guardado;
  }

  /* ── lo marcado ──────────────────────────────────────────── */

  /* Una seccion suelta guarda true o false; una con lista guarda la
     lista de identificadores. Vacia significa que no entra, no que
     entre entera: si se desmarcan los cinco proyectos, no deben
     aparecer los veintitres. */
  function deSerie() {
    const sel = {};
    estado.secs.forEach((s) => {
      sel[s.clave] = s.suelto
        ? Boolean(s.on)
        : (s.on ? s.items.filter((x) => x.on).map((x) => x.id) : []);
    });
    return sel;
  }

  function guardada() {
    try {
      const crudo = JSON.parse(lee(PICK_KEY) || "null");
      if (!crudo || typeof crudo !== "object") return null;
      // Lo guardado puede ser de una version anterior del contenido:
      // se queda solo con lo que hoy existe.
      const limpio = {};
      estado.secs.forEach((s) => {
        const v = crudo[s.clave];
        if (s.suelto) { limpio[s.clave] = Boolean(v); return; }
        const vivos = s.items.map((x) => x.id);
        limpio[s.clave] = Array.isArray(v)
          ? v.filter((id) => vivos.includes(id))
          : (v ? vivos.filter((id) => s.items.find((x) => x.id === id).on) : []);
      });
      return limpio;
    } catch { return null; }
  }

  let sel = {};

  const marcados = (clave) => (Array.isArray(sel[clave]) ? sel[clave].length
    : (sel[clave] ? 1 : 0));

  /* ── la pagina ───────────────────────────────────────────── */

  function pinta() {
    const host = $("#cv-secs");
    host.innerHTML = estado.secs.map((s) => {
      if (s.suelto) {
        return `
          <section class="cv-sec" data-sec="${esc(s.clave)}">
            <label class="cv-sec-h">
              <input type="checkbox" data-whole="${esc(s.clave)}"
                     ${sel[s.clave] ? "checked" : ""}>
              <b>${esc(s.titulo)}</b>
            </label>
          </section>`;
      }
      const total = s.items.length;
      return `
        <section class="cv-sec" data-sec="${esc(s.clave)}">
          <div class="cv-sec-h">
            <label>
              <input type="checkbox" data-whole="${esc(s.clave)}"
                     ${marcados(s.clave) ? "checked" : ""}>
              <b>${esc(s.titulo)}</b>
            </label>
            <span class="cv-sec-n" data-n="${esc(s.clave)}"></span>
            <button type="button" class="link" data-all="${esc(s.clave)}">
              ${esc(t("cv.pick.all"))}</button>
            <button type="button" class="link" data-none="${esc(s.clave)}">
              ${esc(t("cv.pick.none"))}</button>
          </div>
          <div class="cv-items">
            ${s.items.map((x) => `
              <label class="cv-item">
                <input type="checkbox" data-sec="${esc(s.clave)}"
                       value="${esc(x.id)}"
                       ${(sel[s.clave] || []).includes(x.id) ? "checked" : ""}>
                <span>
                  <b>${esc(x.texto)}</b>
                  ${x.pie ? `<em>${esc(x.pie)}</em>` : ""}
                </span>
              </label>`).join("")}
          </div>
        </section>`;
    }).join("");
    cuenta();
  }

  function cuenta() {
    estado.secs.forEach((s) => {
      if (s.suelto) return;
      const n = $(`[data-n="${s.clave}"]`);
      if (n) n.textContent = `${marcados(s.clave)} / ${s.items.length}`;
      const todo = $(`[data-whole="${s.clave}"]`);
      if (todo) {
        todo.checked = marcados(s.clave) > 0;
        todo.indeterminate = marcados(s.clave) > 0
          && marcados(s.clave) < s.items.length;
      }
    });
    const total = estado.secs.reduce((a, s) => a + (s.suelto
      ? (sel[s.clave] ? 1 : 0) : marcados(s.clave)), 0);
    const bar = $("#cv-count");
    if (bar) bar.textContent = t("cv.pick.count").replace("{n}", total);
    guarda(PICK_KEY, JSON.stringify(sel));
  }

  function escucha() {
    $("#cv-secs").addEventListener("change", (e) => {
      const caja = e.target;
      if (caja.dataset.whole) {
        const s = estado.secs.find((x) => x.clave === caja.dataset.whole);
        if (s.suelto) { sel[s.clave] = caja.checked; cuenta(); return; }
        sel[s.clave] = caja.checked ? s.items.map((x) => x.id) : [];
        pinta();
        return;
      }
      if (caja.dataset.sec) {
        const clave = caja.dataset.sec;
        const lista = new Set(sel[clave] || []);
        if (caja.checked) lista.add(caja.value); else lista.delete(caja.value);
        sel[clave] = [...lista];
        cuenta();
      }
    });

    $("#cv-secs").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const todo = b.dataset.all;
      const nada = b.dataset.none;
      if (todo) {
        const s = estado.secs.find((x) => x.clave === todo);
        sel[todo] = s.items.map((x) => x.id);
        pinta();
      } else if (nada) {
        sel[nada] = [];
        pinta();
      }
    });

    $("#cv-reset").addEventListener("click", () => {
      sel = deSerie();
      pinta();
    });

    $("#cv-go").addEventListener("click", descarga);
  }

  /* ── la descarga ─────────────────────────────────────────── */

  let ocupado = false;

  function descarga() {
    if (ocupado) return;
    const boton = $("#cv-go");
    ocupado = true;
    boton.disabled = true;
    const antes = boton.textContent;
    boton.textContent = t("pdf.wait");

    window.JGPPdf.generate({
      content: estado.content,
      profile: estado.profile,
      lang: estado.lang,
    }, "cv", sel).catch((err) => {
      console.error("PDF:", err);
      boton.textContent = t("pdf.fail");
    }).finally(() => {
      ocupado = false;
      boton.disabled = false;
      setTimeout(() => { boton.textContent = antes; }, 2400);
    });
  }

  /* ── arranque ────────────────────────────────────────────── */

  function rotula() {
    document.documentElement.lang = estado.lang;
    document.title = `${t("cv.page.h")} · Javier Gómez Pilar`;
    $("#cv-h").textContent = t("cv.page.h");
    $("#cv-sub").textContent = t("cv.page.sub");
    $("#cv-go").textContent = t("cv.pick.go");
    $("#cv-reset").textContent = t("cv.page.reset");
  }

  tema();
  Promise.all([
    fetch("data/content.json").then((r) => r.json()),
    fetch("data/profile.json").then((r) => r.json()),
  ]).then(([content, profile]) => {
    estado.content = content;
    estado.profile = profile;
    estado.lang = lee(LANG_KEY) === "en" ? "en" : "es";
    if (!window.JGPPdf?.inventario) throw new Error("sin inventario");
    estado.secs = window.JGPPdf.inventario(estado);
    sel = guardada() || deSerie();
    rotula();
    pinta();
    escucha();
    $("#cv-bar").hidden = false;
  }).catch((err) => {
    console.error("CV:", err);
    $("#cv-secs").textContent = "No se han podido cargar los datos.";
  });
})();
