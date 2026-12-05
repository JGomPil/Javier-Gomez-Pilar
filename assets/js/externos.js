/* Todo enlace que saque de la web se abre en una pestaña nueva.
   Se hace aquí, en un sitio, y no en cada plantilla: los enlaces los
   pintan site.js, evidencias.js, cv.js y pdf.js, y en cuanto se
   reparte la regla por los cuatro deja de cumplirse en el quinto. Un
   observador se encarga también de los que lleguen después, que son
   casi todos: la página se vuelve a pintar al cambiar de idioma. */
(function () {
  "use strict";

  const PROPIO = location.host;

  // Interno: misma máquina, un ancla, un correo, un teléfono o un
  // fichero que la propia web sirve. Todo lo demás es salir.
  function sale(a) {
    const href = a.getAttribute("href") || "";
    if (!href || href.startsWith("#")) return false;
    const p = href.split(":")[0].toLowerCase();
    if (p === "mailto" || p === "tel" || p === "javascript") return false;
    try {
      return new URL(a.href, location.href).host !== PROPIO;
    } catch (e) {
      return false;
    }
  }

  function marcar(raiz) {
    const as = raiz.querySelectorAll
      ? raiz.querySelectorAll("a[href]") : [];
    for (const a of as) {
      if (!sale(a) || a.target === "_blank") continue;
      a.target = "_blank";
      // noopener para que la pestaña nueva no toque a la que la abrió;
      // noreferrer de paso, que no hay razón para contarle de dónde viene.
      const rel = (a.rel || "").split(/\s+/).filter(Boolean);
      for (const x of ["noopener", "noreferrer"]) {
        if (!rel.includes(x)) rel.push(x);
      }
      a.rel = rel.join(" ");
    }
  }

  function arranca() {
    marcar(document);
    new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.tagName === "A") marcar(n.parentNode || document);
          else marcar(n);
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arranca);
  } else {
    arranca();
  }
})();
