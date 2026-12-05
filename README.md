# javiergomezpilar — web personal

Web estática, bilingüe (ES/EN), para GitHub Pages. Las métricas bibliométricas se
regeneran solas cada semana; el resto del contenido se edita a mano en un único
fichero JSON.

---

## Qué se actualiza solo y qué no

| Bloque | Fuente | Frecuencia |
|---|---|---|
| Lista de artículos JCR, cuartiles, primer decil | GIB-UVa (`gib.uva.es/publications`) | Automático, lunes |
| Gráfica de citas por año | OpenAlex (perfiles `A5028137676` + `A5159625863`) | Automático, lunes |
| Último trabajo indexado | ORCID `0000-0001-7882-7890` | Automático, lunes |
| Premios de investigación | GIB-UVa (`gib.uva.es/awards`) | Automático, lunes |
| Proyectos: aportación UVa, si sigue vigente, ficha, altas nuevas | Portal de la Ciencia (`investigadores/180080/financiacion`) | Automático, lunes |
| Citas e índice h (Web of Science) | Web of Science Starter API (ResearcherID `B-9123-2018`) | Automático, lunes |
| Bio, líneas, proyectos, docencia, tesis, ATENEA, premios docentes | `data/content.json` | A mano, 1-2 veces al año |
| Resumen sin JavaScript en `index.html` (líneas, primer decil, proyectos) | `scripts/prerender.py`, desde los dos JSON | Automático, lunes |

### Citas e índice h de Web of Science

La web muestra las cifras de WoS, no las de OpenAlex, porque son las que usan
las comisiones de acreditación españolas. Desde noviembre de 2026 llegan solas
de la **Web of Science Starter API**, y la web enseña la fecha de consulta
junto al número.

De los tres planes de la API, solo los institucionales devuelven el número de
citas, y esa es la diferencia que importa:

| Plan | Peticiones/día | ¿Devuelve citas? |
|---|---|---|
| Free Trial | 50 | **No** |
| Free Institutional Member | 5.000 | Sí |
| Free Institutional Integration | 20.000 | Sí |

El institucional requiere que la organización tenga Web of Science contratado,
que es el caso de la UVa, y hay que pedirlo desde el correo `@uva.es`. La
aplicación registrada es `web-personal-uva`, en el plan **Free Institutional
Member**.

Una advertencia sobre las cifras: la API devuelve **89 documentos**, que es
todo lo que WoS indexa de él, mientras que la web cuenta **68 artículos JCR**.
No se contradicen — WoS incluye actas de congreso y otros tipos que no son
artículo en revista indexada. Las citas y el índice h se calculan sobre los 89,
que es como los calcula la propia plataforma.

### La clave ya esta puesta

Estado a 25 de noviembre de 2026: Clarivate aprobo la aplicacion
`web-personal-uva` en el **Free Institutional Member Plan**, que es el unico
plan gratuito que devuelve el numero de citas. La clave esta guardada como
secreto `WOS_API_KEY` del repositorio, no en ningun fichero.

Desde entonces las citas y el indice h los trae el script y ya no se escriben
a mano: `wos_metrics()` consulta `/documents?q=AI=(B-9123-2018)`, suma las
citas de cada documento y calcula el indice h, porque la API no lo ofrece. El
resultado va a `metrics.wos` en `data/profile.json`, que es lo que la web lee.

El bloque `wos` de `data/content.json` queda como respaldo y solo entra si la
consulta falla. Conviene que no envejezca: cuando cambien mucho las cifras
automaticas, copiarlas ahi.

**Si hay que cambiar la clave** (por ejemplo, porque se haya expuesto):
genera una nueva en <https://developer.clarivate.com/apis/wos-starter>,
guardala en un fichero y pasala desde ahi, sin escribirla en una conversacion
ni en el historial del shell:

```sh
printf '%s' 'LA_CLAVE_NUEVA' > ~/.wos-key && chmod 600 ~/.wos-key

# 1. Probarla sin imprimirla
WOS_API_KEY="$(cat ~/.wos-key)" python3 scripts/update_data.py

# 2. Reemplazar el secreto
gh secret set WOS_API_KEY < ~/.wos-key

# 3. Borrar el fichero
rm ~/.wos-key
```

Para comprobar que el cron la usa bien:

```sh
gh workflow run "Refresh bibliometrics"
gh run watch
```

### Cómo se escribe el financiador de un proyecto

Un criterio único para todos, porque antes cada uno decía lo suyo y
tres proyectos del mismo programa se leían como si fueran de tres sitios
distintos:

```
<convocatoria o programa> · <agencia> · <cofinanciación>
```

Por ejemplo `Plan Estatal · AEI · FEDER`, o `Interreg POCTEP · FEDER`.

El dato sale de la ficha del Portal, que para cada proyecto declara programa,
subprograma y lista de financiadores. Interreg, por ejemplo: los tres
proyectos son «Programa de Cooperación Interreg España-Portugal (POCTEP)»
financiado por FEDER, y lo único que cambia entre ellos es el periodo —V-A
para MIGRAINEE, VI-A para los otros dos—, que ya se deduce de los años.

**No es un descuido que ESC-MEG diga «Plan Nacional» y el resto «Plan
Estatal».** El programa se llamó Plan Nacional de I+D+i hasta 2013 y Plan
Estatal de Investigación Científica y Técnica y de Innovación desde entonces.
ESC-MEG es de la convocatoria de 2011, del MICINN.

**Cada financiador se ha comprobado contra su ficha del Portal** (noviembre de
2026), no contra el CVN: en la ficha se leen el tipo (proyecto, convenio,
contrato), la lista de financiadores, la convocatoria y la referencia. Así
salieron tres errores que venían del CVN: «BCI domótica» no es del Plan
Nacional sino un convenio con la Fundación General del CSIC, ESC-MEG es del
MICINN y no del MINECO, y la referencia del proyecto de alzhéimer es
TEC2014-53196-R (la que citan los artículos del grupo), no TEC2014-64498-R.

Esto se mantiene a mano: traducir el nombre largo y en mayúsculas del Portal a
una etiqueta legible exige criterio, y automatizarlo daría cadenas como
«PROGRAMA ESTATAL PARA IMPULSAR LA INVESTIGACIÓN CIENTÍFICO-TÉCNICA Y SU
TRANSFERENCIA».

### Proyectos: qué trae el Portal y qué no

El Portal de la Ciencia recoge los proyectos gestionados por la UVa, no los
del CIBER ni los de la Gerencia Regional de Salud. Esos se añaden a mano en
`data/content.json`.

El listado del Portal enseña **20 por página** si no se le pide otra cosa, y
los más antiguos quedaban fuera sin aviso. El script pide `?size=40`
(`PORTAL_PAGE_SIZE`) y compara lo leído con el «N resultados» que declara la
página: si faltan, no publica una lista recortada y hereda la anterior, y el
log dice que hay que subir ese número.

De los que sí están, el script se queda **solo con los de «carácter
Público»**: el Portal usa ese campo para separar una convocatoria competitiva
de un contrato con empresa, y la web lista las primeras. No es infalible: STR
es un contrato del artículo 60 y el Portal lo marca como público. Está en la
web porque así se decidió, con su naturaleza dicha en el financiador. También descarta los
apuntes de menos de 1.000 €, porque hay asientos administrativos colados entre
los proyectos: la incorporación de un grupo al consorcio CIBER figura con una
dotación de 0,01 €.

**`content.json` manda sobre lo que ya está.** El Portal solo aporta lo que
únicamente él mantiene al día, y nunca pisa un dato comprobado a mano:

| Dato | Quién manda | Por qué |
|---|---|---|
| Importe | `content.json` | Es el **total del proyecto**, sacado del CVN. El Portal solo conoce la aportación de la UVa, que se guarda aparte en `amount_uva`. |
| Ámbito, IP, co-IP | `content.json` | Comprobados a mano contra el CVN. |
| Fechas exactas de inicio y fin | Portal | La ficha recoge las prórrogas, que un CV ya impreso no tiene: el CVN da DEEPXSLEEP por terminado en agosto de 2024 y el Portal, prorrogado hasta abril de 2025. Tres proyectos antiguos son la excepción y llevan `dates_src`: ver abajo. |
| Equipo investigador | Portal | Es quien da de alta a cada contratado, y la ficha distingue equipo de investigación y equipo de trabajo, que es la separación que hacen las convocatorias. |
| Publicaciones del proyecto | Crossref | Las declara el propio artículo en su sección de financiación. Ver abajo. |
| ¿Sigue vigente? | Portal | Lo marca él; sin su dato se deduce del año de fin. |
| Enlace a la ficha | Portal | Solo existe allí. |

**Los nombres del equipo se reescriben.** El Portal los guarda en mayúsculas,
sin tildes y con las partículas del apellido pegadas al nombre («FELIX DEL» +
«CAMPO MATIA»). El script los devuelve a su forma —«Félix del Campo Matía»— con
una lista de palabras conocidas, `PORTAL_TILDES`: la que no esté en ella se
queda tal como viene, porque una tilde no se adivina. `PORTAL_FIRMA` arregla
aparte el caso en que el nombre del registro no es el de la firma («Gonzalo
César» en el Portal, «Gonzalo C.» en todas partes).

**Y se le añade a él si falta.** Seis fichas antiguas no tienen dado de alta a
todo el equipo y en ellas no aparece. Como la lista de proyectos sale de su
propia página de financiación, participa en todos por definición, y el CVN lo
acredita; publicar un equipo sin quien firma la página sería peor que
completarlo. Las dos listas se guardan en `profile.json`, dentro de cada
proyecto del `overlay`, y la red de seguridad vigila el total de miembros: si
el Portal cambia su HTML y los equipos se vacían, no se publica nada.

Cuando los dos discrepan, el script **lo dice y no toca nada**. La decisión es
de una persona. Ahora mismo no discrepan en nada: las dos diferencias que
encontró —la fecha de fin de Stargardt y el ámbito del proyecto COVID-19— se
resolvieron a favor del Portal.

Un proyecto que aparezca en el Portal y no esté en `content.json` sale en la
web por sí solo, con lo que el Portal sepa de él, y el log del cron lo nombra
para que se le añadan después el importe total y los IP.

Sobre los importes: los que vienen del CVN son el total del proyecto y los que
solo conoce el Portal son la parte de la UVa. La web lo dice al lado de la
cifra («aportación UVa»), porque mezclar ambos sin avisar engañaría.

### Las fechas mandan desde la ficha

Las fechas de inicio y fin salen de la ficha del Portal, que las escribe en
letra —«Duración del 01 de septiembre de 2024 al 31 de diciembre de 2027»— y
que es la única fuente que recoge las prórrogas. Un CVN exportado hace meses
da por cerrados proyectos que siguen vivos; el Portal, no.

La excepción son tres proyectos regionales de 2014 y 2015, donde la ficha
guarda cuándo se tramitó el expediente y no cuánto duró el proyecto: la
retinopatía diabética figura del 5 al 10 de diciembre de 2014, cinco días,
cuando duró el año. Esos tres llevan `"dates_src": "cvn"` en `content.json`, y
con esa marca el front usa las fechas de ahí en lugar de las del Portal.

La duración en años y meses no se escribe: se calcula de las dos fechas, y
coincide con la que el Portal publica entre paréntesis.

### Cómo se cuenta cada proyecto

La ficha de proyecto sigue, adaptado a una web, el guion de la «explicación
narrativa de la aportación» de los CV abreviados de la ANECA (CVA). Allí cada
proyecto declara naturaleza y convocatoria, duración, figura de participación,
carácter del consorcio, encaje con la línea propia, responsabilidad concreta y
producción resultante con DOI. Aquí se reparte en dos planos:

- **A la vista, los datos**: financiador, referencia, IP o co-IP, **figura de
  participación**, importe, periodo **con su duración**, equipo y enlaces. Un
  PDF repite esos datos dentro del texto; una web no tiene por qué.
- **Plegado, el relato**: resumen (convocatoria, consorcio con nombres de las
  instituciones y de los investigadores internacionales, y objeto científico),
  aportación propia (figura y etapa, encaje con la línea, tareas de las que se
  responsabilizó) y las publicaciones.

La figura de participación no se escribe a mano: sale de en qué lista del
Portal aparece él, equipo de investigación o equipo de trabajo. La duración se
calcula de `start` y `end`. Y `site` enlaza la web del proyecto en el grupo
cuando existe; solo están las verificadas, porque un enlace muerto en un CV
cuesta caro.

### Las publicaciones de cada proyecto

Una acreditación pregunta qué ha producido cada proyecto, así que cada uno
enseña sus publicaciones con el DOI al lado. La lista no la escribe nadie: la
declaran los papers.

El Portal también vincula publicaciones a sus proyectos, pero sirve de poco:
de las treinta y tantas que enlaza, cuatro son suyas. La fuente buena es el
propio artículo, que en su sección de financiación cita el código de la ayuda;
Crossref publica ese dato junto a los metadatos del DOI. El script pide a
Crossref los códigos de sus ochenta DOI —en lotes de veinte— y cruza cada uno
con la referencia del proyecto. Ahora mismo eso vincula 30 publicaciones a 8
proyectos.

Dos cuidados en el cruce:

- **Los códigos vienen mal escritos.** Las editoriales los pasan con guion
  largo, a veces sin el sufijo `-I00`, y con oes por ceros y unos por ies
  (`PID2020-115468RB100`). `codigo_ayuda()` quita todo lo que no sea
  alfanumérico y unifica esas dos confusiones; después se admite que un código
  sea prefijo del otro, con diez caracteres mínimos para no casar de más.
- **Los Interreg no usan la referencia del Plan Estatal.** Por eso esos tres
  proyectos llevan en `content.json` un campo `grants` con su código POCTEP
  (`0043_NET4SLEEP_2_E` y los suyos). Cualquier proyecto puede llevarlo si se
  declara con más de un código.

El rótulo en la web dice «publicaciones con esta financiación» y no «derivadas»
a propósito: lo que afirma la página es exactamente lo que afirma el artículo.
A veces sorprende —hay trabajos de esquizofrenia bajo un proyecto de apnea—,
pero es que esos artículos agradecen esa ayuda, y el DOI está al lado para
comprobarlo.

Si Crossref no contesta, se conservan las publicaciones ya publicadas: un
artículo no deja de declarar su ayuda de una semana para otra.

## Editar el contenido

Todo lo que no es bibliometría está en **`data/content.json`**. Cada entrada
tiene un bloque `es` y un bloque `en`; si añades uno, añade los dos.

- **`wos`** — citas e índice h de Web of Science, con `as_of`. Actualízalo
  cuando regeneres tu CVN.
- **`ui`** — etiquetas de la interfaz (menú, botones, encabezados).
- **`epigraph`** — la cita de apertura, en el bloque que antes llevaba la frase
  sobre las escalas de tiempo. Las líneas y el autor. No lleva bloque `es`/`en`
  porque una cita no se traduce: sale igual en las dos versiones. Se escribe
  una línea por renglón porque el salto es deliberado; en móvil fluyen como un
  párrafo, que es lo único que cabe. En el PDF no abre el documento, lo cierra:
  un currículum que empieza con una cita despista.
- **`lines`** — las líneas de investigación. Las etiquetas van en `signals`, y
  solo donde cambian de idioma se añade `signals_en`: «EEG» es «EEG» en los dos,
  «Teoría de grafos» no.
- **`projects`** — proyectos. `role` acepta `"ip"`, `"co-ip"`, `"director"` o
  `"researcher"`; solo los tres primeros muestran etiqueta. Aquí van también
  los proyectos de CIBER-BBN, GRS y cualquier otro que el Portal de la Ciencia
  de la UVa no recoja.

  Cada proyecto lleva, dentro de `es` y `en`, un `summary` —el planteamiento
  del proyecto— y un `mine` —qué hizo él en concreto—. Es lo que lee una
  comisión de acreditación y lo que no se deduce de un título y un importe,
  así que van en registro técnico y no divulgativo, de unas ochenta palabras
  el primero y unas sesenta el segundo. Y no repiten el título, que está
  justo encima. Son los dos únicos campos que van plegados, en un `<details>`:
  veintitrés párrafos seguidos no se recorren de un vistazo.

  Las fechas exactas (`start` y `end`, en ISO) y el equipo van a la vista,
  debajo del importe, porque son datos que se comprueban y no texto que se
  lee. Los años de `from` y `to` tienen que coincidir con los de `start` y
  `end`; son los que ordenan la lista y los que usa la cronología.

  El equipo lo pone el Portal. Un proyecto que él no recoja —Tattoo4Sleep es
  CIBER-BBN— puede llevar su `team` y su `team_work` escritos aquí: el front
  usa el del Portal cuando existe y el de aquí cuando no.

  Un contrato predoctoral no tiene IP: lleva `director` en lugar de `ip`, y
  entonces la línea de personas se rotula «Director» y no «IP».

  `grants` lista códigos de ayuda adicionales con los que buscar las
  publicaciones del proyecto, cuando no basta con `ref`. `site` es la web del
  proyecto en gib.uva.es, si la tiene.

  `summary` y `mine` son los dos textos plegados, en registro técnico y de unas
  110 y 95 palabras. No repiten el título ni los datos que ya están a la vista;
  el resumen abre por la convocatoria y el consorcio, y la aportación por la
  figura y la etapa. Nada de paquetes de trabajo numerados mientras no haya
  memoria del proyecto a mano: lo que no consta, no se escribe.
- **`teaching`** — asignaturas.
- **`theses`** — tesis en dirección. No incluyas números de expediente.
- **`tfgs`** — Trabajos de Fin de Grado y de Máster dirigidos, sacados de los
  dos certificados de la Secretaría General que hay en `fuentes/`. Llevan el
  nombre del estudiante, que es público: los trabajos se depositan en UVaDOC y
  su autoría consta ahí.

  **Sin calificaciones, a propósito.** Los certificados las traen y se
  descartan al parsear. Un «sobresaliente» junto a un nombre es rendimiento
  académico de un tercero, y la universidad no lo publica; tenerlo en un
  certificado no lo hace publicable en una web personal.

  Tampoco se distingue entre director y tutor: según él son lo mismo, y la web
  no inventa una jerarquía que la universidad no hace. Los tribunales en los
  que ha participado quedan fuera porque no son dirección.
- **`atenea`** — el bloque destacado del programa ATENEA, con sus contadores.
- **`service`**, **`ip`** — servicio científico y propiedad intelectual.
- **`awards_extra`** — premios que no están en el repositorio del grupo, como
  los de innovación docente.
- **`teaching_guides`** y el bloque `guia` de cada asignatura — el título de
  cada asignatura enlaza a su guía docente en la UVa. El enlace no se guarda
  entero: en la asignatura van `plan` y `codigo`, que no cambian de un año a
  otro, y el curso va una sola vez en `teaching_guides.curso`. Para pasar a
  2027-2028 basta cambiar ese número. Las asignaturas sin bloque `guia` salen
  sin enlace, que es mejor que un enlace roto. Los códigos salen del
  autoinforme de calidad docente (`fuentes/AnexoIII_Autoinforme_CalidadDocente.docx`),
  que los lista uno a uno; el servidor `apps.stic.uva.es` no contesta desde
  fuera de la UVa, así que no se pueden comprobar abriéndolos. Los planes son
  478 (Grado en Medicina), 512 (Grado en Ingeniería de Tecnologías Específicas
  de Telecomunicación), 637 (Grado en Ingeniería Biomédica), 723 (Máster en
  Ingeniería Biomédica) y 725 (Máster en Investigación Biomédica y Terapias
  Avanzadas).
### La cabecera de la página

- **Datos estructurados** (`application/ld+json` en `index.html`) — quién es,
  dónde trabaja y qué perfiles son suyos, para los buscadores. Se escribe en el
  HTML, no desde el JSON, para que llegue sin ejecutar nada. No lleva cifras:
  cambian cada semana.
- **`?lang=en`** — el idioma viaja en la dirección y manda sobre lo guardado y
  sobre el navegador, así que un enlace en inglés se abre en inglés. Al cambiar
  de idioma la barra se reescribe sin recargar. Las etiquetas `hreflang` de la
  cabecera le dicen al buscador que son la misma página en dos idiomas.
- **`assets/img/og-tarjeta.png`** — la tarjeta que se ve al compartir el
  enlace (1200×630). El retrato que lleva dentro, `scripts/retrato-tarjeta.png`,
  sale de `scripts/recorta_og.py`, que encuadra el original sobre la cara;
  hacer ese encuadre con porcentajes de CSS dejaba la coronilla fuera del
  círculo. Es una pieza intermedia y no está en el repositorio (`.gitignore`):
  la página nunca la carga. Para regenerar la tarjeta, primero el recorte y
  luego la captura:
  `python3 scripts/recorta_og.py && chrome --headless --window-size=1200,630
  --virtual-time-budget=16000 --screenshot=assets/img/og-tarjeta.png
  scripts/og-card.html`.
- **El retrato** — la web sirve `assets/img/javier.webp`, 600×600 y unos
  47 KB; el PNG de 800×800 que había antes pesaba 519 KB y era lo primero
  que se descargaba. El original con fondo transparente está en
  `fuentes/javier-original.png`, fuera del repositorio, y es de donde parten
  `recorta_og.py` y cualquier versión nueva:
  `python3 -c "from PIL import Image; Image.open('fuentes/javier-original.png').resize((600,600), Image.LANCZOS).save('assets/img/javier.webp', quality=88, method=6)"`.
- **Las fuentes** — Inter, Manrope e IBM Plex Mono se sirven desde
  `assets/fonts/`, no desde Google Fonts: dos dominios menos antes de pintar
  y ninguna IP de visitante enviada a Google, que en la UE no es un detalle.
  Son los mismos `woff2` que da Google, solo alfabeto latino; las reglas
  `@font-face` están al principio de `style.css`.
- **El resumen sin JavaScript** — la página se pinta desde los JSON, y lo que
  no ejecuta JS (buscadores que no son Google, previsualizaciones, resúmenes
  de IA) solo veía la cabecera. `python3 scripts/prerender.py` escribe en
  `index.html`, entre marcadores `<!-- prerender:… -->`, las líneas de
  investigación (con el mismo marcado que pinta `site.js`, que luego las
  reemplaza) y dos `<noscript>`: las cifras con los artículos de primer
  decil, y los proyectos. También copia los textos de la interfaz
  (`data-i18n`, sus `aria-label` y `placeholder`) desde `ui.es`: antes el
  HTML llevaba textos viejos y, en las pestañas, las claves tal cual
  (`g.tab.output`), que es lo que leía un buscador. Lo lanza el cron de los lunes; **lánzalo también tú
  si cambias las líneas o los proyectos en `content.json`**. Las cifras no
  van en sus casillas de la portada porque el contador las haría saltar de
  68 a 0 y vuelta a subir.
- **`404.html`** — lo que GitHub Pages enseña ante una dirección que no
  existe. Es el único fichero con rutas absolutas (`/assets/…`),
  porque se sirve a cualquier profundidad.
- **`sitemap.xml`** — las dos versiones de idioma, cada una apuntando a la
  otra. Solo sirve si se da de alta: en Google Search Console, añade la
  propiedad `https://jgompil.github.io/` (prefijo de URL)
  y envía `sitemap.xml`. **No hay `robots.txt` a propósito**: los buscadores
  solo lo leen en la raíz del dominio, `jgompil.github.io/robots.txt`, que
  pertenecería a un repositorio `jgompil.github.io` que no existe; uno en
  esta carpeta no lo miraría nadie.
  Si la cambias, **cámbiale también el nombre**: WhatsApp, LinkedIn y
  compañía guardan la previsualización en caché y, con el mismo nombre,
  siguen enseñando la vieja durante días.

- **`contact_card`** — los datos de la tarjeta de contacto: correo, dirección
  postal, organismo, ORCID y la dirección de la web. De ahí sale
  `tarjeta.vcf`, que escribe `python3 scripts/vcf.py`: **vuelve a lanzarlo si
  cambia el cargo o el departamento**. Está en la raíz y con nombre corto
  porque su dirección es lo que lleva dentro el QR, y cada carácter de más lo
  hace más denso.
- **El QR** (`assets/img/qr.svg`, de `pip install segno && python3
  scripts/qr.py`) lleva **la dirección de `tarjeta.vcf`**: se escanea, el
  teléfono abre la ficha y pregunta si la guarda. Son 33 módulos y 128 px,
  comprobado decodificando el QR renderizado —a 104 px ya no sale—. Se probó
  antes a meter la tarjeta entera dentro del QR, que funcionaría sin
  conexión, pero son 57 módulos, hacen falta 240 px y aun así hubo teléfonos
  que no ofrecieron guardar el contacto. `scripts/qr.py vcf` y `scripts/qr.py
  web` vuelven a esas dos variantes, si alguna vez hace falta. Va dibujado en
  `currentColor`, pero sobre fondo claro en los dos temas, porque un QR
  invertido no lo lee todo el mundo.
- **`teaching_figures`** — las cuatro cifras que abren Docencia (asignaturas,
  titulaciones, centros y horas impartidas). Salen del autoinforme de calidad
  docente y se escriben a mano: no hay de dónde rasparlas. Conviene repasarlas
  al cerrar cada curso.
- **`teaching_projects`** — las convocatorias de innovación docente del
  programa ATENEA (PID y Mentor-UVa), bajo su ficha. El papel es el mismo en
  todas y vive en `ui/pid.role`, no repetido en cada entrada.
- **Prácticas externas** — son entradas de `tfgs` con `kind: "prac"`, que es
  lo que las agrupa en su propio bloque detrás de los TFG. El título es la
  entidad de acogida y su unidad. Los datos salen de las memorias, que son
  documentos internos: de ellas solo se publican entidad, estudiante y curso,
  nunca el DNI, la dirección o el teléfono que también traen.
- **`degree_logos`** — el logo del centro o la titulacion que va en la cabecera
  de cada grupo de asignaturas, con el codigo de plan como clave. Los PNG de
  `assets/img/logos/` son siluetas: el color lo pone el CSS con `mask-image`,
  que es lo unico que se lee igual en tema claro y oscuro. `proporcion` es
  ancho/alto —una mascara no la deduce— y `escala` corrige el tamano aparente,
  porque a la misma altura un sello cuadrado pesa mucho menos que un rotulo
  apaisado. Los originales en color estan en `fuentes/logos/`.
- **`stays`** — las estancias de investigación. Solo hay una, la de Ottawa de
  2017: la ayuda de movilidad del CIBER-BBN de 2021 se concedió pero no se
  disfrutó, así que no figura. `coauthor` es el apellido del anfitrión y sirve
  para que la web cuente sola las publicaciones conjuntas que hay en
  `profile.json`; `paper` es el artículo que salió de la estancia. Una
  estancia no se mide en meses, se mide en lo que sigue produciendo.
- **`teaching_abroad`** — las horas impartidas en la Universidad de Ottawa, que
  no son docencia reglada y por eso no están en la tabla de asignaturas, pero
  en una acreditación cuentan y además cuentan como internacionales.
- **`service`** — el servicio a la comunidad científica. La entrada de las
  revisiones no lleva texto con cifras: lleva `auto: "reviews"`, y la frase se
  escribe sola con lo que ORCID publica (`metrics.reviews` de `profile.json`).
  La cifra anterior venía de un certificado de Web of Science de 2022 y se
  había quedado treinta revisiones corta; así no vuelve a pasar.  Se actualiza con todo lo demás, en
  el cron de los lunes, y si ORCID o Crossref no contestan ese día se conserva
  lo publicado en vez de vaciarlo: una revisión hecha no se deshace.  A Crossref solo se
  le pregunta por los ISSN que no se conozcan ya: el nombre de una revista no
  cambia de una semana a otra, y gastar ahí la cuota costaba caro, porque es la
  misma API que dice qué publicación declara qué ayuda, que sí cambia.
- **`teaching_events`** — las jornadas y talleres para estudiantes que ha
  coordinado o impartido. Van debajo de los PID porque es de donde salen casi
  todos: el PID es el proyecto, esto es lo que el proyecto produjo.
- **El PDF** sale de `assets/js/pdf.js` y son dos documentos. El **dosier** lo
  lleva todo: desde que se amplió, también el resumen de cada proyecto, lo que
  él hizo en él y el equipo entero, la estancia con su artículo, las horas de
  Ottawa, las jornadas, los contratos del 83 y la divulgación. Ese texto largo
  va **debajo** de la ficha del proyecto y no dentro, porque la ficha es una
  caja y una caja no se parte: metido dentro dejaba media página en blanco cada
  vez que un resumen no cabía entero. El **currículum** se arma a la carta: al
  pedirlo se abre un checklist, y las secciones están declaradas una sola vez
  en `CV_PIEZAS`, que es con lo que se dibuja el diálogo y con lo que se compone
  el documento, de modo que no pueden descuadrarse.
- **`cv_summary`** y **`cv_indicators`** — el «Resumen libre del currículum» y
  los «Indicadores generales de calidad de la producción científica», los dos
  apartados con los que abre un CVN. Van en Investigación, en las dos
  pestañas que siguen a las líneas, y cierran la primera sección del dosier. **Las cifras no se escriben**: van entre llaves
  —`{jcr}`, `{q1}`, `{woscitas}`, `{revisiones}`…— y las rellenan `site.js`,
  `pdf.js` y `prerender.py` con los datos de los dos JSON. Es la lección del
  CVN, que seguía diciendo 64 artículos y 1892 citas cuando ya eran otros. Los
  nombres están en `cifrasTexto()`; si un marcador no se conoce, se deja la
  llave a la vista, que es mejor que un número inventado.
- **`contracts`** — los contratos con empresa: el del artículo 83 de la LOU y
  los servicios técnicos del artículo 60 de la LOSU. **Se leen solos** del
  Portal de la Ciencia cada lunes y viajan en `profile.json` → `contracts`;
  content.json solo guarda el texto escrito a mano de los que merecen contarse
  mejor, emparejado por `portal_id`. Lo escrito a mano gana; lo que solo está
  en el Portal se publica igual, con lo que la ficha afirma. Salen en dos
  sitios: al pie de la lista de proyectos —fuera del filtro y del contador,
  porque no son convocatoria competitiva— y con la patente y los registros.
  Antes el raspado los tiraba: exigía «Con carácter Público», y un contrato
  dice «Privado» o, como el de EQA de junio de 2026, no dice nada.

- **`memberships`** — a qué pertenece: centros, redes, unidades y academias.
  No es lo mismo que `service`, donde está lo que hace para otros (asesorar,
  editar, revisar); aquí, a qué pertenece. Las dos entradas que vivían en
  `service` —Ottawa y la Real Academia— se trajeron aquí para no decirlas dos
  veces. Salen del CVA y del CVN de `fuentes/`, y la del Centro de IA, del
  listado público del pleno.
- **`cv.html`** — el currículum a medida. El menú del PDF da a elegir secciones
  enteras; esta página baja un escalón y deja marcar cada artículo, cada
  proyecto y cada premio por separado. La lista no se escribe allí: la da
  `JGPPdf.inventario()`, que es quien luego compone el PDF, así que la página
  enseña exactamente lo que el documento sabe imprimir. Lo marcado se guarda en
  el navegador. Los identificadores son texto estable —el DOI de un artículo,
  el acrónimo de un proyecto—: con índices, añadir algo al JSON habría hecho
  que una selección guardada señalara otra cosa.
- **`training`** — la formación recibida. Solo la cifra: el detalle, veintitantos
  certificados de asistencia a cursos y seminarios, no se publica, porque una
  lista de asistencias no dice nada de nadie. La página de evidencias sí la
  usa, que para eso está.
- **`contracts`** — los contratos del artículo 83 de la LOU. No son
  convocatorias competitivas, así que no van con los proyectos: van en la
  pestaña de propiedad intelectual, que es donde la acreditación busca la
  transferencia.
- **`outreach`** — las actividades de divulgación. `url` solo se rellena cuando
  la pieza se encuentra en abierto; los recortes que el GIB guarda en su
  intranet no sirven, porque no se pueden abrir desde fuera.
- **`sexenios`** — los sexenios de investigación. No hay fuente automática: se
  escriben a mano, con sus periodos.
- **`teaching_projects`** — los proyectos de innovación docente. Los de ATENEA
  llevan `ips`; los anteriores son participación y llevan `rating`, la
  valoración oficial de la UVa (Excelente, Destacado, Apto o No apto), que es
  lo que los distingue de un simple «participó». Los certificados están en
  `fuentes/AcreditacionMeritos_JavierGomezPilar.pdf`.
- **`simulab`** y el campo del mismo nombre en cada asignatura — los
  simuladores web que Javier escribe para sus clases, en JGomPil/simulab. El
  repositorio se llamaba `docencia` y, al renombrarlo, GitHub Pages dejó de
  servir la dirección antigua, que da 404. El autoinforme de calidad docente
  la llevaba en cinco sitios y está corregido en
  `fuentes/AnexoIII_Autoinforme_CalidadDocente (enlaces corregidos).docx`, con
  control de cambios. Fuera de ese borrador la dirección vieja no aparece en
  ninguna parte —ni en el repositorio, ni en los PDF de `fuentes/`, ni en
  ninguna página pública—, así que no hace falta montar redirecciones.
  En `labs` van los simuladores que ya funcionan, agrupados por laboratorio;
  los que el sitio anuncia como próximos no se listan.
- **`tfg_repo`** y el campo `uvadoc` de cada TFG/TFM — el titulo de cada
  trabajo defendido enlaza a su ficha en UVaDOC. Se guarda solo el handle
  (`10324/NNNNN`), que es la parte estable: la URL se arma con el patron. Los
  que no lo llevan salen sin enlace, porque o no estan depositados o aun no se
  han defendido. Hoy faltan dos: el TFM de 2024/25 sobre fenotipos de apnea y
  el TFG de 2018/19 sobre conectividad en migraña, que no aparecen en el
  repositorio.
- **`awards_en`** — los premios se raspan de gib.uva.es y llegan en español,
  y el raspado se repite cada lunes, así que su traducción no puede vivir en
  `profile.json`: está aquí. Cada entrada lleva un `match`, un fragmento que
  solo aparezca en ese premio, y el `text` inglés. Si un premio nuevo no
  encuentra pareja, la versión inglesa enseña el texto español, que es mejor
  que un hueco; para traducirlo, añade su entrada.
- **`awards_confirmed_by_cv`** — red de seguridad. La página de premios del GIB
  lista los de todo el grupo y no tiene filtro por autor, así que el script
  selecciona por nombre. Las entradas que dicen «Javier Gómez Pilar» se aceptan
  solas; las que solo dicen «Javier Gómez» quedan fuera salvo que incluyas aquí
  un fragmento de su texto. Es deliberado: evita atribuirse el premio de otra
  persona.

Tras editar, comprueba que el JSON sigue siendo válido:

```sh
python3 -c "import json; json.load(open('data/content.json', encoding='utf-8'))"
python3 scripts/prerender.py   # si tocaste líneas o proyectos
```

---

## Exportar la web en PDF

El botón **PDF** de la barra superior abre un menú con **dos documentos**, que
salen de los mismos datos y se descargan como PDF de verdad —páginas,
numeración, texto seleccionable y enlaces vivos— en el idioma que esté activo:

- **Currículum abreviado**, dos páginas, para adjuntar a una convocatoria. No
  es un resumen escrito aparte: es una selección de lo mismo. Ocho artículos
  (primero los de primer decil, después los de primer cuartil, dentro de cada
  grupo del más reciente al más antiguo), seis proyectos (primero los que
  dirige, luego los más recientes), la docencia y la supervisión en dos
  renglones de cifras, y los cuatro premios más recientes. Las reglas están en
  `cvSeleccion()` y en `cvContenido()`; cambiar cuántos entran es cambiar
  `CV_PUBS` y los `slice`.
- **Dosier académico**, veintitantas páginas, con todo el contenido de la web y
  cada sección empezando en página nueva.

Lo hace `assets/js/pdf.js` con [pdfmake](https://pdfmake.github.io/), en el
navegador. En el navegador y no en un servidor porque no hay servidor: esto es
GitHub Pages. La librería pesa dos megas, así que se descarga de cdnjs la
primera vez que se pulsa el botón y no al cargar la página; mientras tanto el
botón dice «Generando…».

Las dos librerías de cdnjs (pdfmake y ECharts, la de los gráficos) se cargan
con su **huella** (`integrity`, SHA-512, la que publica cdnjs): si alguien
alterase el fichero en el CDN, el navegador no lo ejecutaría. **Al cambiar de
versión hay que cambiar también la huella** (`SRI` en `pdf.js`, `ECHARTS_SRI`
en `charts.js`), o el PDF y los gráficos dejan de cargar. La nueva está en
`https://api.cdnjs.com/libraries/<lib>/<versión>?fields=sri`.

El documento se arma con los mismos datos que la web —`content.json` y
`profile.json`—, así que **no hay nada que mantener aparte**: cuando el lunes
entren publicaciones nuevas, entran también en el PDF.

Va así:

- **Cabecera**: el retrato, el nombre, el cargo, la afiliación, la línea de
  identificadores (ORCID, Scopus, WoS, Scholar, Portal de la Ciencia, CVN,
  todos enlazados), las cuatro cifras en sus cajas y el índice, que también
  lleva enlaces a cada sección.
- **01 Investigación**, **02 Publicaciones** (resumen bibliométrico y las 148
  referencias agrupadas por tipo, numeradas 1, 2, 3…, con el nombre entero en
  negrita, el DOI enlazado y las marcas Q1/D1), **03 Proyectos** (una ficha por
  proyecto, en naranja los que siguen en curso y en azul los cerrados, con
  enlace a su ficha del Portal), **04 Docencia**, **05 Reconocimiento** y
  **06 Contacto**, que cierra con la cita.
- Las secciones van seguidas, no una por página: lo que se baja de página es
  una cabecera que se quedaría sola al pie.
- Pie con el número de página en todas menos en la primera.

Para tocar el diseño, todo está en ese fichero: los colores arriba del todo y
los tamaños en `styles`, al final de `documento()`. pdfmake no entiende HTML ni
CSS; cada bloque es un objeto. Tres cosas que ya costaron un rato:

- Un filete vertical junto a un bloque no se dibuja con una línea, porque una
  línea mide lo que le digas y las fichas no miden todas lo mismo. Se hace con
  una celda estrecha con fondo, dentro de una tabla de una fila: esa sí crece
  con el bloque.
- Una celda vacía al final de una tabla con fondo deja una muesca blanca. Si no
  hay cuenta que poner a la derecha, la barra se arma con dos columnas.
- El retrato se recorta en redondo sobre un lienzo y se exporta a data URI, que
  es lo único que pdfmake admite. De paso no hay que guardar una segunda copia
  de la foto en el repositorio.

Para verlo sin ir pulsando el botón, hay una página de prueba que compone el
documento, lo rasteriza con pdf.js y escupe cada página en base64; está en el
cuaderno de trabajo, no en el repo. Lo más rápido es levantar el sitio en local
y pulsar el botón.

Y lo que **no** entra en el PDF: las calificaciones de los trabajos
dirigidos. El correo sí entra, enlazado, en la cabecera y en Contacto; sale
de `contact_card.email`.

Quien pulse Ctrl+P sobre la página en lugar de usar el botón no se lleva un
desastre: hay unas pocas reglas `@media print` al final de `style.css` que
quitan la barra, los filtros y el fondo. Pero el documento bueno es el del
botón.

---

## Ver la web en local

```sh
python3 -m http.server 8787
```

y abre <http://localhost:8787>. Hace falta un servidor: la página carga los
datos con `fetch()`, y abrir `index.html` con doble clic lo bloquea por CORS.

---

## Regenerar los datos a mano

```sh
python3 scripts/update_data.py
```

Solo usa la biblioteca estándar. Si tu Python da un error de certificados
(`CERTIFICATE_VERIFY_FAILED`), instala `certifi` y el script lo detecta solo:

```sh
pip3 install certifi
```

El script **se niega a escribir** si parsea cero artículos o si el número no
cuadra con el que declara la página del GIB. Así, si el grupo cambia su HTML, la
web se queda con los últimos datos buenos en lugar de vaciarse.

Y antes de escribir compara lo recién raspado con lo que ya estaba publicado.
Si alguna cifra se desploma —artículos JCR, publicaciones, países, premios,
proyectos, coautores, citas o índice h— no escribe nada y termina en rojo, de
modo que la ejecución de los lunes falla a la vista en lugar de publicar una
versión empobrecida de la web. El margen es un 15%: por debajo de eso, lo
normal es que una fuente haya cambiado o haya respondido a medias. Si el
recorte es deliberado —quitar una fuente, por ejemplo— se repite con la red
quitada:

```sh
JGP_SIN_RED=1 python3 scripts/update_data.py
```

Cuando una fuente no contesta, lo publicado se hereda en lugar de perderse. El
Portal de la Ciencia se cae con un 503 de vez en cuando: en esa vuelta los
proyectos se quedan como estaban y lo demás se refresca igual. Las cifras de
Web of Science se heredan igual cuando esta vuelta no las trae, que es lo que pasa al ejecutarlo en tu ordenador sin la clave: así
una prueba a mano no las borra sin querer. Si la clave está puesta y aun así la
consulta no devuelve citas, eso sí se considera una avería y la ejecución
falla.

**Cuando la ejecución de los lunes falla, abre un issue** titulado «El
refresco de los lunes ha fallado», con el enlace a la ejecución, y GitHub lo
manda por correo. Si ya hay uno abierto, comenta en él en lugar de abrir
otro. Ciérralo cuando esté arreglado; si no, los fallos siguientes se
acumulan como comentarios en ese mismo issue.

**El Portal de la Ciencia no contesta desde GitHub.** Corta casi todas las
conexiones que llegan de los servidores de GitHub (un 503 o «connection
reset»), mientras que desde un ordenador normal contesta siempre: todo apunta
a un filtro de la UVa contra centros de datos. No se sortea con un proxy a
propósito: es una restricción de la propia universidad. El cron no falla por
eso, hereda los proyectos; y para que no envejezcan sin aviso, `profile.json`
guarda en `portal_checked` la fecha de la última lectura completa. **Si pasa
de 30 días, el cron abre un issue** con los comandos para regenerar los datos
desde tu ordenador (`python3 scripts/update_data.py`, `prerender.py`, commit y
push), y lo cierra solo cuando la fecha vuelve a estar al día. Los proyectos
cambian una o dos veces al año, así que el aviso será raro. El Portal no tiene
API, así que no hay otra vía automática que leer sus páginas.

**Revisión mensual de enlaces.** El día 1 de cada mes, el workflow «Check
links» pasa `scripts/check_links.py` por los enlaces externos de la web (DOI,
fichas de UVaDOC, simuladores, perfiles; unos 130). Si alguno da 404/410, o un
DOI que doi.org no reconoce, **abre un issue** con la lista, y lo cierra solo
en la primera revisión limpia. Lo que no se puede comprobar desde fuera (un 403
de ScienceDirect o Scopus, que bloquean robots; un servidor que no contesta)
se apunta pero no avisa. Las guías docentes no se revisan: su servidor no
contesta desde fuera de la UVa. Se puede lanzar a mano en local
(`python3 scripts/check_links.py`) o desde Actions → Check links.

Si el GIB enlaza un ISBN como si fuera un DOI (`doi.org/978-…`), el script lo
guarda en `isbn` y la publicación sale sin enlace, en vez de con uno roto.

---

## Publicar en GitHub Pages

El repositorio es `JGomPil/jgompil.github.io` y la web se sirve en
<https://jgompil.github.io/>. Al ser una *project page* vive
en un subdirectorio, así que todas las rutas del HTML son relativas. Si alguna
vez escribes una ruta que empiece por `/`, romperá. La excepción es
`404.html`, que lleva `/` delante de todo porque GitHub
la sirve en cualquier ruta.

Para publicar un cambio basta con:

```sh
cd ~/PersonalWeb
git add -A
git commit -m "Describe el cambio"
git push
```

GitHub Pages reconstruye en menos de un minuto.

### Si algún día quieres dominio propio

El repositorio ya es `jgompil.github.io`, o sea *user page*, y la web se sirve
en la raíz del dominio. Para pasar a un dominio propio —`javiergomezpilar.es`,
por ejemplo— basta con añadir un fichero `CNAME` en la raíz con el dominio
dentro, apuntar el DNS a GitHub Pages y cambiar las direcciones absolutas:
`canonical`, las etiquetas `og:`, los dos bloques JSON-LD, `sitemap.xml`,
`robots.txt`, `tarjeta.vcf` y el pie del PDF.

---

## Contacto

La sección de contacto da la dirección postal, el correo y la tarjeta de
contacto (QR y `.vcf`). La ficha del **Portal de la Ciencia de la UVa** queda
en la lista de Perfiles, no como botón aparte: con el correo a la vista ya no
es la vía principal.

El correo **no está escrito en el HTML**: lo pone `initVcard()` en
`site.js` desde `contact_card.email` al cargar la página. Los robots que
recolectan direcciones leen el HTML sin ejecutar nada, así que no lo ven.
No es una barrera completa —está en `data/content.json` y en `tarjeta.vcf`,
y es la dirección que la UVa ya publica—, pero quita el grueso del correo
basura. Por eso `scripts/prerender.py` tampoco lo escribe.

Si algun dia quieres un formulario, hace falta un servicio que reenvie el
mensaje: GitHub Pages solo sirve ficheros estaticos y no ejecuta PHP ni nada
por el estilo. Un `.php` subido aqui se entregaria como texto, con su
contenido a la vista.

---

## Hacia una herramienta de acreditaciones

El objetivo a medio plazo no es solo la web: es que `data/` y `fuentes/` sean un
almacén de méritos del que salgan también las solicitudes de acreditación de la
ANECA y CVs recortados por convocatoria. La estructura actual ya apunta ahí:

- Cada publicación lleva año, revista, cuartil, primer decil, DOI y la lista de
  autores. Son exactamente los campos que piden los formularios de sexenios y
  acreditación, incluido el cuartil, que es el dato que más trabajo da reunir
  a mano.
- Proyectos, tesis, docencia, premios, servicio y propiedad intelectual están
  separados por tipo de mérito, igual que los apartados de un CVN.
- Todo es JSON, así que un script puede filtrar por ventana temporal (los
  últimos seis años para un sexenio), por rol (solo donde eres IP) o por línea
  de investigación, y volcarlo al formato que pida cada convocatoria.

Lo que falta para llegar ahí: pasar a datos los documentos que vayas dejando en
`fuentes/` (TFG y TFM dirigidos, certificados, encuestas docentes) y escribir
los exportadores. No está hecho todavía.

## Qué no se sube

Toda la carpeta **`fuentes/`** está excluida: es donde viven el CVN, los TFG y
TFM dirigidos, los certificados y las solicitudes. Ver `fuentes/LEEME.md`.

Además, `.gitignore` excluye `*.pdf`, `*.docx` y `*.xlsx` en todo el
repositorio, como segunda red por si un documento acaba fuera de `fuentes/`
por error. El CVN contiene DNI y fecha de nacimiento, así que esto no es
celo excesivo.

Si alguna vez ves un PDF o un Word en `git status`, para y revísalo.


## El requisito de movilidad

`evidencias.html` abre con él y no con el bloque 1, porque no es un apartado
que puntúe: el manual de instrucciones de las comisiones (V2026.1.2, de 10 de
julio de 2026) exige **nueve meses acumulados** de docencia, investigación o
transferencia fuera de la universidad donde se defendió la tesis, y sin ellos
la solicitud se inadmite sin que nadie mire los méritos.

Aquí **hay exención legal**, y está escrita en `mobility` de `content.json`:
la disposición transitoria quinta, apartado 3, de la LOSU exime a quien el 12
de abril de 2023, fecha de entrada en vigor de la ley, estuviera contratado
como Profesor Contratado Doctor en una universidad pública. Su contrato
indefinido es del 10 de febrero de 2023, así que entra de lleno —letra b) del
apartado «Requisito de movilidad» de la FAQ de ANECA V2026.1.0—. En la
solicitud hay que marcarlo como exención legal y adjuntar el contrato o un
certificado de la universidad.

La página enseña igualmente los meses de estancia que hay en `stays`, porque
siguen puntuando en el apartado 1.3, y si algún día `mobility.exempt` pasara a
`false` volvería sola a contar cuántos faltan para los nueve.

## Las contribuciones que caben

La acreditación no admite todos los méritos: cada apartado tiene un cupo. Para
PTU son **8 contribuciones** en el 1.2 —al menos 5 en el 1.2.1—, **3** en
proyectos y contratos, **3** en estancias, **2** en divulgación, **3** en
innovación docente, **3** en tutorización reglada, **2** en recursos
educativos. De poco sirve saber que hay 68 artículos si solo entran ocho.

Por eso `evidencias.html` sigue el árbol completo del documento de criterios
—1.1 a 1.4 y 2.1.1 a 2.4, con sus mínimos y máximos— y, en los apartados con
cupo, propone cuáles aportar con el criterio escrito al lado. Los artículos se
ordenan por decil, percentil de citas, citas y firma en primer lugar, que son
los cuatro rasgos que el baremo nombra; los proyectos, por rol, ámbito y
dotación; los proyectos de innovación docente, por calificación. Las citas de
cada artículo las trae `update_data.py` de OpenAlex, igual que el resto.

La propuesta es un punto de partida discutible, no una decisión: el criterio
está a la vista para poder llevarle la contraria.

## Dos cosas que el baremo resuelve solo

El apartado 1.2.1, actividad investigadora, **reconoce automáticamente el
máximo —40 puntos— a quien tenga dos sexenios de investigación**. Con los dos
reconocidos no hay que aportar artículos: la selección que propone la página
queda ahí por si se pidiera, no como deber. Y como el apartado 1.2 tiene tope
40, la transferencia y la divulgación ya no suman dentro de él; los puntos que
falten para los 90 de trayectoria excelente han de venir de proyectos (1.1),
estancias (1.3) y otros méritos (1.4).

El apartado 2.1.1 exige 4 años de dedicación a tiempo completo. El criterio
considera el periodo postdoctoral dedicación a tiempo completo, pero aquellos
contratos no eran de la Ley de la Ciencia y no llevaban docencia reglada: no
computan. Cuenta el de Profesor Contratado Doctor, desde el 10 de febrero de
2023, y lo que se alega son los **cursos académicos** —cinco, cuatro de ellos
completos—, que es como se están consiguiendo acreditaciones. Los contratos
están en `appointments`, con `counts` diciendo cuál computa; la página suma los
cursos y avisa del día en que el contrato cumple los cuatro años a la letra.

Sin DOCENTIA en el centro, el apartado 2.2.1 —un mínimo obligatorio de 5
puntos— se evalúa con el autoinforme del Anexo III. Es la única vía, y por eso
`self_report` deja constancia de que está preparado.

## Lo que aparece en el archivo

El dosier de la plaza de Profesor Contratado Doctor tiene 291 páginas y dentro había dos
méritos que no constaban en ninguna otra parte: una **acción de movilidad externa del
CIBER-BBN** de dos meses en Ottawa, concedida en septiembre de 2021, y un **contrato
Sara Borrell del ISCIII** concedido con 81 puntos en septiembre de 2022. Las dos se
concedieron y ninguna se disfrutó.

Eso decide dónde van. No son estancias ni contratos —no hubo desplazamiento ni hubo
relación laboral—, así que no entran en el apartado 1.3 ni en la trayectoria. Pero una
concesión en concurrencia competitiva acredita una evaluación externa favorable, y eso
es mérito del 1.4. Están en `grants_awarded`, con `taken: false`, y se alegan siempre
diciendo que no se disfrutaron: decirlo de otro modo sería falsear.

## El software, citable

Los dos programas —los simuladores de SimuLab y Thesis Manager— estaban en repositorios
públicos sin licencia, lo que en derecho significa todos los derechos reservados: se
podían leer y no se podían usar. Ahora los dos llevan licencia MIT, un `CITATION.cff`
con el ORCID y un depósito en Zenodo que se alimenta solo de cada release nueva.

Lo que se alega es el **DOI de concepto**, no el de versión: apunta siempre a la última
publicada, así que el software puede seguir creciendo sin que el identificador deje de
valer. SimuLab es `10.5281/zenodo.24861308` y Thesis Manager `10.5281/zenodo.24861409`,
y los dos salen en la web, en el pie de su sección. Con eso queda cumplido el criterio
general 5 del Anexo I: repositorio de acceso abierto, identificador persistente y
licencia aprobada por la Open Source Initiative.

## Lo que ya estaba depositado

UVaDOC, el repositorio de la Universidad, guarda más cosas suyas de las que la web
sabía. Una consulta a su API sacó **catorce trabajos dirigidos** con identificador
permanente, entre ellos uno que no estaba en los datos: un TFG del Grado en Medicina de
2016. También la memoria de ATENEA de 2024/25, firmada con él de primer autor; los dos
anexos del proyecto de innovación del *flipped classroom*; y el libro de actas de la I
Jornada de TFG, que es lo que le da su ISBN.

Cada uno lleva ahora su `uvadoc` en `content.json` y su enlace en la web. Importa
porque un depósito con identificador permanente es la evidencia más limpia que hay:
dice que el trabajo existe, quién lo dirigió y cuándo, sin depender de un certificado.

## La divulgación, que era el apartado flojo

Tenía trece actividades y ninguna con alcance acreditado: entrevistas sin enlace y
charlas sin datos. Tres trípticos lo resolvieron, y lo que cambió no fue el número de
actividades sino cómo se leen. Caben dos contribuciones y cada una tiene ahora un hilo
detrás en lugar de un acto suelto:

**Ponente invitado en las Reuniones Nacionales del Grupo de Estudio de Cefaleas de la
SEN**, 2024 en Valladolid y 2026 en Segovia, único ponente no clínico de unos programas
hechos de responsables de unidades de cefaleas de los grandes hospitales del país. Que
la sociedad científica vuelva a llamarte dos años después vale más que el acto en sí.

**Divulgación del proyecto europeo MIGRAINEE**, tres acciones entre 2018 y 2021, todas
con el aforo completo y cada una para un público distinto: profesionales sanitarios en
el curso del 10.º aniversario de la Unidad de Cefaleas, organizado con el IECSCYL —que
es socio del propio consorcio—, público general en el vídeo de la Noche Europea de los
Investigadores, y futuros investigadores en el Día de la Cooperación Europea. Duración,
financiación, medios de difusión y tipo de público, que es lo que el criterio pide leer
junto.

## Salir de la web

Todo enlace que lleve fuera de `jgompil.github.io` se abre en una pestaña nueva, con
`rel="noopener noreferrer"`. No lo hace cada plantilla: lo hace `assets/js/externos.js`,
que recorre la página y se queda escuchando con un `MutationObserver`. Los enlaces los
pintan `site.js`, `evidencias.js`, `cv.js` y `pdf.js`, y una regla repartida entre cuatro
ficheros se incumple en el quinto; además la página se vuelve a pintar entera al cambiar
de idioma, así que hace falta algo que vigile, no una pasada al arrancar.

Interno es: misma máquina, un ancla, un `mailto:`, un `tel:`. Todo lo demás sale. Los
`target="_blank"` que ya había en las plantillas siguen ahí y no estorban.

## Agrupar por líneas

El cupo obliga a elegir y elegir de uno en uno se hace mal: doce proyectos de innovación
para tres plazas, dieciséis actividades de divulgación para dos. La salida no es
descartar once, es **agrupar por línea de trabajo**, porque es lo que el criterio
pregunta de verdad —«la relevancia de los resultados obtenidos y su difusión», «la
duración, la financiación, los medios de difusión y el tipo de público»— y eso solo se
ve en el recorrido.

En `content.json` cada item lleva su `line`, y cada bloque tiene una lista `lines` con
el nombre de la línea y lo que la justifica. La página las cuenta y las pinta solas, con
su rango de años y sus calificaciones. Hoy hay cuatro líneas de innovación docente
—ATENEA, tutorización de TFG y TFM, el ámbito clínico y el aprendizaje inverso— y tres
de divulgación —migraña, medios y museos—.

## Elegir a mano

La propuesta automática ordena por un criterio objetivo, y a veces el criterio
se equivoca. El contrato predoctoral de la Junta sale primero entre los
proyectos porque es reciente y lleva dirección, pero financia un contrato, no
una investigación con equipo y presupuesto de ejecución: en una solicitud de
tres contribuciones, estorba.

Para eso está `aneca_picks` en `content.json`: por apartado, un `skip` con lo
que no debe aparecer, un `pick` con lo que debe ir delante y un `why` que
explica la decisión y se muestra en la página en lugar del criterio automático.
Se compara por texto —label, acrónimo o título—, que es lo único que se escribe
a mano sin equivocarse.

## El índice

Diecinueve apartados numerados no dicen nada por sí solos, así que la página
empieza por un índice que explica en una línea qué pide cada uno, con su tramo
de puntos y su cupo. Se construye con los apartados que se van pintando, no con
una lista aparte: no hay dos sitios que mantener de acuerdo.

## Los papeles

Lo que hay que presentar no se deduce del baremo: sale del recibo de presentación de
un compañero del mismo departamento que se acreditó a PTU en julio de 2026 **con dos
sexenios de investigación y ningún quinquenio docente**, en la misma situación. Lo que
él no presentó, no hace falta.

Presentó nueve cosas: la solicitud telemática, el CVA, la declaración de veracidad
firmada, el autoinforme del Anexo III, el certificado de docencia en titulaciones
oficiales, tres hojas de servicios, la documentación de sus estancias, el anexo de su
contrato postdoctoral con la vida laboral y el certificado R3 de investigador
establecido. **Ni un certificado de proyecto, ni una evidencia de depósito, ni una
declaración CRediT aparte.**

Porque la narrativa no es un documento que se adjunte: es el texto que se pega en los
campos del formulario, que traen su límite de caracteres —5.000 el resumen libre,
1.500 los otros méritos de investigación—. Y CRediT y el depósito en repositorio solo
obligan cuando se aportan publicaciones: con dos sexenios el apartado 1.2.1 está al
máximo y no se aporta ninguna.

`content.json` guarda la lista en `paperwork`, con el apartado al que sirve cada
documento y si está listo, a medias, falta o no hace falta; `evidencias.html` la ordena
poniendo delante lo que falta.

## Los bloques que no van

Para PTU no hay bloque 3 —el liderazgo solo se evalúa para cátedra— ni bloque 4,
que es de las áreas clínicas. Quedan investigación, docencia y el requisito de
movilidad. Lo que sí hay, y no es un certificado que pedir a nadie, son dos
documentos que hay que escribir, y que el baremo exige con la palabra «deberá»:
la **narrativa** de cada contribución aportada, porque «la evaluación se basará
en la selección de contribuciones y en la narrativa sobre su calidad, relevancia
e impacto», y la indexación en el JCR «no sirve para obtener de forma automática
una valoración positiva»; y la declaración de la aportación propia según la
**taxonomía CRediT**, más la del uso de IA generativa cuando afecte al contenido.

El tercero es el **depósito en repositorio**: hay que aportar evidencia de haber
depositado la versión final aceptada de cada artículo que se someta a
evaluación, aunque sea solo con los metadatos.

`content.json` guarda esa lista en `paperwork`, con el apartado al que sirve
cada documento y si está listo, a medias o falta; `evidencias.html` la ordena
poniendo delante lo que falta.

## Que la encuentren

Buscar «Javier Gómez Pilar» en Google devolvía los portales
institucionales y ni rastro de esta página. Lo que depende del código ya
está hecho:

- `<title>` con el nombre y el cargo, para distinguirlo de los homónimos.
- `meta robots` con `max-snippet:-1` y `max-image-preview:large`, para que
  el resultado salga con resumen largo y foto grande.
- Dos bloques JSON-LD: `ProfilePage`, que dice que la página **es** la ficha
  de una persona, y `Person` con las variantes del nombre
  (`Gómez-Pilar` con guion, sin tildes, abreviado) y `sameAs` a ORCID,
  Scholar, Scopus, Web of Science, el GIB, los portales de la UVa y de la
  Junta, el CVN y el IBioVall.
- El nombre en texto visible desde el primer párrafo del resumen.
- `sitemap.xml` y `robots.txt` (este último sin efecto mientras la página
  cuelgue de un subdirectorio de github.io: los buscadores leen el de la
  raíz del dominio).

El fichero `6b22deb38aee647d2de86b49c5657e91.txt` de la raíz es la clave de
IndexNow: con ella se avisa a Bing —y de paso a Yandex, DuckDuckGo y los
buscadores que beben de ellos— de que hay una página nueva, sin necesidad de
cuenta ni de panel. No se borra: si desaparece, el aviso deja de valer.

Lo que falta no está en el repositorio:

1. **Search Console** (`search.google.com/search-console`): dar de alta la
   propiedad por prefijo de URL, verificarla con la etiqueta `meta` y enviar
   el sitemap. Es lo que hace que Google rastree en días en vez de en meses.
2. **Enlaces entrantes**, que es lo que de verdad pesa. Poner la dirección en
   ORCID (sección *Websites*), en el perfil de Google Scholar (*Homepage*), en
   la ficha del Portal de la Ciencia de la UVa (campo *Web personal*, que hoy
   apunta al GIB), en la del Portal de la Junta, en la página del GIB, en
   LinkedIn y en la firma del correo.
3. **La dirección**. `jgompil.github.io/` es un sitio de
   proyecto: cuelga de un subdirectorio y comparte dominio con todo GitHub
   Pages. Un dominio propio, o renombrar el repositorio a `jgompil.github.io`
   para que sea página de usuario, da una dirección raíz, robots.txt propio y
   bastante mejor señal.
