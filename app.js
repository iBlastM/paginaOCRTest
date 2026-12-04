/* Demo del OCR de Programas Sociales (Metrix).
   Muestra lo que ve el revisor (ficha tecnica, cap. 13 y 14) al analizar un documento con la API de OCR.
   Sin dependencias ni paso de compilacion. La clave de la API se escribe a mano y vive solo en sessionStorage. */
(() => {
  "use strict";

  /* ------------------------------------------------------------------ catalogo (ficha cap. 7 y 28) */
  // Codigos de tipo de la API. `vigencia` = meses del catalogo de documentos (null = no aplica o la fija el propio documento).
  const TIPOS = {
    INE:              { nombre: "INE (credencial para votar)", titular: true,  vigencia: null, ayuda: "Vigente hasta el año impreso en la credencial." },
    CURP:             { nombre: "Constancia de CURP",          titular: false, vigencia: null, ayuda: "Permanente: no vence." },
    CD:               { nombre: "Comprobante de domicilio",    titular: true,  vigencia: 3,    ayuda: "Vale 3 meses desde su emisión." },
    ACTA:             { nombre: "Acta de nacimiento",          titular: false, vigencia: null, ayuda: "Permanente. Sin muestras de prueba todavía." },
    BOLETA:           { nombre: "Boleta de calificaciones",    titular: false, vigencia: null, ayuda: "Documento del alumno." },
    KARDEX:           { nombre: "Kárdex",                      titular: false, vigencia: null, ayuda: "Documento del alumno." },
    PREDIAL:          { nombre: "Boleta de predial",           titular: true,  vigencia: 12,   ayuda: "Vale 12 meses desde su emisión." },
    CARTA_COMPROMISO: { nombre: "Carta compromiso",            titular: false, vigencia: null, ayuda: "Nombre y firma manuscritos: siempre la revisa una persona." },
    RECIBO_BECA:      { nombre: "Recibo de beca",              titular: false, vigencia: null, ayuda: "Documento del alumno." },
  };

  // Observaciones frecuentes de la correccion dirigida (ficha cap. 14), con el texto que veria la persona.
  const OBSERVACIONES = {
    imagen_borrosa:           ["La imagen está borrosa", "Vuelve a tomar la foto con buena luz, sin mover el teléfono."],
    baja_resolucion:          ["La imagen es muy pequeña", "Sube una foto de mayor tamaño o el PDF original."],
    imagen_oscura:            ["La imagen está muy oscura", "Toma la foto con más luz."],
    nombre_no_coincide:       ["El nombre no coincide", "Verifica que el documento esté a nombre de la persona indicada."],
    curp_no_coincide:         ["La CURP no coincide", "Verifica que el documento corresponda a la CURP registrada."],
    domicilio_no_coincide:    ["El domicilio no coincide", "Sube un comprobante del domicilio registrado."],
    documento_vencido:        ["El documento está vencido", "Sube uno vigente."],
    tipo_incorrecto:          ["No es el documento solicitado", "Sube el documento que pide el programa."],
    texto_ilegible:           ["No se alcanza a leer", "Vuelve a escanearlo o tomar la foto de frente y completa."],
    archivo_ilegible:         ["El archivo no es válido", "Sube un PDF, JPG o PNG que abra correctamente."],
    vigencia_no_legible:      ["No se lee la vigencia", "Verifica que se vea completa la fecha de vigencia."],
    fecha_no_legible:         ["No se lee la fecha de emisión", "Verifica que se vea la fecha del documento."],
    requiere_revision_visual: ["Requiere revisión de una persona", "El nombre o la firma son manuscritos y el OCR no los puede leer."],
    expediente_sin_identidad: ["Falta el nombre y la CURP del expediente", "Sin ellos no hay contra qué comparar el documento."],
  };

  // Casos de ejemplo (documentos SINTETICOS servidos por la propia API). Cada uno fija tipo, titular y regla.
  const EJEMPLOS = [
    { id: "cfe",     titulo: "Comprobante vigente del tutor", archivo: "comprobante_cfe.png",   vista: ["ejemplos/comprobante_cfe.png"],   tipo: "CD",  titular: true,  nota: "A nombre del tutor, emitido hace poco." },
    { id: "ine",     titulo: "INE del tutor",                 archivo: "ine.png",               vista: ["ejemplos/ine.png"],               tipo: "INE", titular: true,  nota: "Credencial vigente hasta 2034." },
    { id: "paquete", titulo: "PDF con INE + CURP + carta",    archivo: "paquete_ine_curp_carta.pdf", vista: ["ejemplos/paquete_ine_curp_carta_p1.jpg", "ejemplos/paquete_ine_curp_carta_p2.jpg", "ejemplos/paquete_ine_curp_carta_p3.jpg"], paginas: ["Carta compromiso", "INE", "Constancia de CURP"], tipo: "INE", titular: true, nota: "Tres documentos en un solo PDF: el servicio encuentra la INE." },
    { id: "vencido", titulo: "Comprobante vencido",           archivo: "comprobante_vencido.png", vista: ["ejemplos/comprobante_vencido.png"], tipo: "CD", titular: true,  nota: "Emitido en febrero de 2024." },
    { id: "alumno",  titulo: "Comprobante contra el alumno",  archivo: "comprobante_cfe.png",   vista: ["ejemplos/comprobante_cfe.png"],   tipo: "CD",  titular: false, nota: "Sin titular: se compara contra el alumno y no coincide." },
    { id: "borrosa", titulo: "INE borrosa",                   archivo: "ine_borrosa.png",       vista: ["ejemplos/ine_borrosa.png"],       tipo: "INE", titular: true,  nota: "Para ver la corrección dirigida." },
    { id: "equivocado", titulo: "Documento equivocado",       archivo: "recibo_beca.png",       vista: ["ejemplos/recibo_beca.png"],       tipo: "INE", titular: true,  nota: "Se pide una INE y se sube un recibo de beca." },
  ];
  const PERSONAS = {
    alumno:  { nombre: "SOFIA PEREZ RUIZ",  curp: "PERS130415MQTRZF05", domicilio: "HIDALGO 214, EL PUEBLITO" },
    titular: { nombre: "JUAN PEREZ LOPEZ",  curp: "PELJ900101HQTRPN09" },
  };

  /* ------------------------------------------------------------------ utilidades */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    // `dataset` y los atributos ARIA no se pueden asignar con Object.assign (dataset es solo lectura)
    for (const [k, v] of Object.entries(props)) {
      if (k === "dataset") Object.assign(n.dataset, v);
      else if (k === "ariaHidden") n.setAttribute("aria-hidden", String(v));
      else n[k] = v;
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  };
  const store = {
    get: (k, d = "") => { try { return sessionStorage.getItem(k) ?? d; } catch { return d; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* modo privado: se ignora */ } },
  };

  const state = {
    file: null,          // File elegido por la persona
    sample: null,        // ejemplo elegido (usa el contrato real con URL)
    previewURL: null,
    abort: null,
    busy: false,
    history: [],
  };

  /* ------------------------------------------------------------------ tema (claro/oscuro) */
  const root = document.documentElement;
  function setTheme(t) {
    root.dataset.theme = t;
    store.set("tema", t);
    const b = $("#theme-toggle");
    b.setAttribute("aria-pressed", String(t === "dark"));
    b.querySelector(".sr-only").textContent = t === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  }
  setTheme(store.get("tema") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#theme-toggle").addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

  /* ------------------------------------------------------------------ conexion con la API */
  const apiInput = $("#api-url"), keyInput = $("#api-key");
  apiInput.value = store.get("api", apiInput.defaultValue);
  keyInput.value = store.get("key");
  const apiBase = () => apiInput.value.trim().replace(/\/+$/, "");
  const apiKey = () => keyInput.value.trim();

  function setConn(kind, text) {
    const c = $("#conn");
    c.dataset.state = kind;
    $(".conn-text", c).textContent = text;
  }

  async function checkHealth() {
    if (!/^https?:\/\//.test(apiBase())) return setConn("bad", "Dirección de la API no válida");
    setConn("wait", "Conectando…");
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(apiBase() + "/health", { signal: ctl.signal });
      const j = await r.json();
      state.demoArchivo = !!j.demo_archivo;
      setConn("ok", `API lista · ${j.motor}`);
      if (!state.demoArchivo) setConn("warn", "API lista, pero sin subida directa de archivos (solo ejemplos)");
    } catch (e) {
      setConn("bad", e.name === "AbortError" ? "La API tardó demasiado en responder" : "No se pudo conectar con la API");
    } finally { clearTimeout(t); }
  }
  for (const i of [apiInput, keyInput]) {
    i.addEventListener("change", () => { store.set("api", apiBase()); store.set("key", apiKey()); if (i === apiInput) checkHealth(); updateRunState(); });
    i.addEventListener("input", updateRunState);
  }
  $("#toggle-key").addEventListener("click", (e) => {
    const show = keyInput.type === "password";
    keyInput.type = show ? "text" : "password";
    e.currentTarget.setAttribute("aria-pressed", String(show));
    e.currentTarget.textContent = show ? "Ocultar" : "Mostrar";
  });

  /* ------------------------------------------------------------------ expediente y tipo */
  const tipoSel = $("#tipo");
  for (const [code, t] of Object.entries(TIPOS)) tipoSel.append(el("option", { value: code, textContent: t.nombre }));
  tipoSel.value = "CD";

  function refreshTipo() {
    const t = TIPOS[tipoSel.value];
    $("#tipo-ayuda").textContent = t.ayuda;
    const sec = $("#titular-sec");
    sec.hidden = !t.titular;
    const meses = $("#meses");
    meses.value = t.vigencia ?? "";
    meses.disabled = t.vigencia == null;
    $("#meses-hint").textContent = t.vigencia == null ? "No aplica a este documento" : "Regla del catálogo de documentos";
    updateRunState();
  }
  tipoSel.addEventListener("change", () => { state.sample = null; markSample(); refreshTipo(); });

  const fields = ["al-nombre", "al-curp", "al-dom", "ti-nombre", "ti-curp", "usar-titular"];
  function fillPersonas() {
    $("#al-nombre").value = PERSONAS.alumno.nombre;
    $("#al-curp").value = PERSONAS.alumno.curp;
    $("#al-dom").value = PERSONAS.alumno.domicilio;
    $("#ti-nombre").value = PERSONAS.titular.nombre;
    $("#ti-curp").value = PERSONAS.titular.curp;
    $("#usar-titular").checked = true;
  }
  fillPersonas();
  $("#limpiar-exp").addEventListener("click", () => { for (const id of fields.slice(0, 5)) $("#" + id).value = ""; $("#usar-titular").checked = false; updateRunState(); });
  $("#cargar-exp").addEventListener("click", () => { fillPersonas(); updateRunState(); });
  $("#usar-titular").addEventListener("change", () => { $("#titular-campos").hidden = !$("#usar-titular").checked; updateRunState(); });

  /* ------------------------------------------------------------------ archivo: elegir, arrastrar, previsualizar */
  const drop = $("#drop"), fileInput = $("#file");
  const MAX_UP = 4 * 1024 * 1024;

  function clearPreview() {
    if (state.previewURL && state.previewURL.startsWith("blob:")) URL.revokeObjectURL(state.previewURL);
    state.previewURL = null;
  }
  function showFile(name, sizeText, url, isPdf, tag) {
    $("#drop-empty").hidden = true;
    const f = $("#drop-file"); f.hidden = false;
    $(".file-name", f).textContent = name;
    $(".file-meta", f).textContent = sizeText;
    const img = $(".file-thumb", f), tieneVista = !isPdf && !!url;
    img.hidden = !tieneVista; img.src = tieneVista ? url : "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
    $("#ver-actual").hidden = !tieneVista;
    $(".file-pdf", f).hidden = !isPdf;
    $(".file-tag", f).textContent = tag || "";
    $(".file-tag", f).hidden = !tag;
  }
  function resetFile() {
    clearPreview(); state.file = null; state.sample = null; fileInput.value = "";
    $("#drop-empty").hidden = false; $("#drop-file").hidden = true; markSample(); updateRunState();
  }
  $("#quitar").addEventListener("click", resetFile);

  function setFile(f) {
    if (!f) return;
    const isPdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
    const isImg = /^image\/(png|jpe?g|webp)$/.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name);
    if (!isPdf && !isImg) return toast("Ese formato no se admite. Usa PDF, JPG o PNG.", "bad");
    if (isPdf && f.size > MAX_UP) return toast(`El PDF pesa ${(f.size / 1048576).toFixed(1)} MB y el demo admite hasta 4 MB.`, "bad");
    clearPreview();
    state.file = f; state.sample = null; markSample(); clearResult();
    state.previewURL = isPdf ? null : URL.createObjectURL(f);
    showFile(f.name, `${(f.size / 1024).toFixed(0)} KB · ${isPdf ? "PDF" : "imagen"}`, state.previewURL, isPdf);
    updateRunState();
  }
  fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.dataset.over = "1"; }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); delete drop.dataset.over; }));
  drop.addEventListener("drop", (e) => setFile(e.dataTransfer.files[0]));

  /* Las fotos de celular pesan mucho y Vercel rechaza cuerpos de mas de 4.5 MB: se reduce en el navegador. */
  async function prepararImagen(file) {
    if (!/^image\//.test(file.type)) return file;
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) return file;
    const MAXLADO = 2000;
    const k = Math.min(1, MAXLADO / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 1.5 * 1048576) { bmp.close?.(); return file; }
    const cv = el("canvas"); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close?.();
    const blob = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.88));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  }

  /* ------------------------------------------------------------------ ejemplos */
  function buildEjemplos() {
    const ul = $("#ejemplos");
    for (const ex of EJEMPLOS) {
      const b = el("button", { type: "button", className: "ejemplo", id: "ex-" + ex.id },
        el("span", { className: "ejemplo-titulo" }, ex.titulo),
        el("span", { className: "ejemplo-nota" }, ex.nota));
      b.addEventListener("click", () => pickSample(ex));
      const ver = el("button", { type: "button", className: "ejemplo-ver", id: "ver-" + ex.id });
      ver.setAttribute("aria-label", "Ver en grande: " + ex.titulo);
      ver.title = "Ver en grande";
      ver.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5"/></svg>';
      ver.addEventListener("click", () => abrirVisor(itemsEjemplos(), EJEMPLOS.indexOf(ex), ver));
      ul.append(el("li", { className: "ejemplo-item" }, b, ver));
    }
  }
  function markSample() { $$(".ejemplo").forEach((b) => b.setAttribute("aria-pressed", String(!!state.sample && b.id === "ex-" + state.sample.id))); }
  function pickSample(ex) {
    clearPreview(); fileInput.value = ""; state.file = null; state.sample = ex; markSample(); clearResult();
    tipoSel.value = ex.tipo; refreshTipo();
    $("#usar-titular").checked = ex.titular; $("#titular-campos").hidden = !ex.titular;
    // la vista previa sale de las imagenes que viajan con la pagina (no de la API): carga al instante y tambien muestra el PDF
    state.previewURL = ex.vista[0];
    showFile(ex.archivo, ex.vista.length > 1 ? `Documento de ejemplo · ${ex.vista.length} páginas` : "Documento de ejemplo (ficticio)", ex.vista[0], false, "Ejemplo");
    updateRunState();
    $("#analizar").focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ armar la peticion */
  function datosExpediente() {
    const ex = {};
    const v = (id) => $("#" + id).value.trim();
    if (v("al-nombre")) ex.nombre = v("al-nombre");
    if (v("al-curp")) ex.curp = v("al-curp").toUpperCase();
    if (v("al-dom")) ex.domicilio = v("al-dom");
    let ti = null;
    if (TIPOS[tipoSel.value].titular && $("#usar-titular").checked) {
      ti = {};
      if (v("ti-nombre")) ti.nombre = v("ti-nombre");
      if (v("ti-curp")) ti.curp = v("ti-curp").toUpperCase();
    }
    const m = parseInt($("#meses").value, 10);
    return { expediente: ex, titular: ti && Object.keys(ti).length ? ti : null, meses: Number.isFinite(m) && !$("#meses").disabled ? m : null };
  }

  function updateRunState() {
    const ready = (state.file || state.sample) && apiKey() && apiBase();
    $("#analizar").disabled = state.busy || !ready;
    let hint = "";
    if (!state.file && !state.sample) hint = "Elige un documento de ejemplo o sube uno.";
    else if (!apiKey()) hint = "Falta la clave de la API (arriba, en Conexión).";
    $("#run-hint").textContent = hint;
  }

  /* ------------------------------------------------------------------ llamada */
  class ApiError extends Error { constructor(kind, msg, status) { super(msg); this.kind = kind; this.status = status; } }

  async function llamar() {
    const { expediente, titular, meses } = datosExpediente();
    const ctl = new AbortController(); state.abort = ctl;
    const headers = { "X-API-Key": apiKey() };
    let req, url, body;
    const tipo = tipoSel.value;
    if (state.sample) {                                    // contrato real: documento_url
      url = apiBase() + "/ocr/analizar";
      req = { documento_url: `${apiBase()}/samples/${state.sample.archivo}`, tipo_esperado: tipo, expediente };
      if (titular) req.titular_documento = titular;
      if (meses != null) req.meses_vigencia = meses;
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(req);
    } else {                                               // demo: archivo directo
      if (!state.demoArchivo) throw new ApiError("sin_demo", "Esta API no tiene activada la subida directa de archivos.");
      const archivo = await prepararImagen(state.file);
      if (archivo.size > MAX_UP) throw new ApiError("grande", `El archivo pesa ${(archivo.size / 1048576).toFixed(1)} MB y el demo admite hasta 4 MB.`, 413);
      url = apiBase() + "/ocr/demo/analizar";
      const fd = new FormData();
      fd.append("tipo_esperado", tipo);
      fd.append("expediente", JSON.stringify(expediente));
      if (titular) fd.append("titular_documento", JSON.stringify(titular));
      if (meses != null) fd.append("meses_vigencia", String(meses));
      fd.append("archivo", archivo, archivo.name);
      body = fd;
      req = { archivo: { nombre: archivo.name, bytes: archivo.size }, tipo_esperado: tipo, expediente, titular_documento: titular ?? undefined, meses_vigencia: meses ?? undefined };
    }
    const timeout = setTimeout(() => ctl.abort(), 90000);
    let r;
    try { r = await fetch(url, { method: "POST", headers, body, signal: ctl.signal }); }
    catch (e) {
      if (e.name === "AbortError") throw new ApiError("timeout", ctl.cancelado ? "Análisis cancelado." : "La API tardó más de 90 segundos.");
      throw new ApiError("red", "No se pudo conectar con la API.");
    } finally { clearTimeout(timeout); }
    const text = await r.text();
    let j = null; try { j = JSON.parse(text); } catch { /* respuesta que no es JSON */ }
    if (!r.ok) {
      const kind = r.status === 401 ? "clave" : r.status === 413 ? "grande" : r.status === 503 ? "ocupado" : r.status === 404 ? "no_disponible" : "api";
      throw new ApiError(kind, (j && (j.mensaje || j.detail?.mensaje)) || `La API respondió ${r.status}.`, r.status);
    }
    if (!j) throw new ApiError("api", "La API respondió algo que no se entiende.", r.status);
    return { req: { url: url.replace(apiBase(), ""), ...req }, res: j };
  }

  const ERRORES = {
    clave:         ["La clave de la API no es correcta", "Revisa la clave en Conexión y vuelve a intentar."],
    grande:        ["El archivo es demasiado grande", "Sube una imagen más pequeña o un PDF de hasta 4 MB."],
    ocupado:       ["El servicio está ocupado", "Espera unos segundos y vuelve a analizar."],
    red:           ["No se pudo conectar con la API", "Revisa tu conexión y la dirección en Conexión. La primera llamada puede tardar mientras despierta."],
    timeout:       ["La API no respondió a tiempo", "Vuelve a intentar. Si el problema sigue, reinicia la conexión."],
    sin_demo:      ["La subida directa no está activa", "Usa uno de los documentos de ejemplo."],
    no_disponible: ["No se encontró el documento", "El ejemplo no está en esa API. Revisa la dirección."],
    api:           ["La API devolvió un error", ""],
  };

  async function analizar() {
    if (state.busy) return;
    state.busy = true; updateRunState(); clearResult();
    setBusy(true);
    const t0 = performance.now();
    try {
      const out = await llamar();
      out.ms = performance.now() - t0;
      pintarResultado(out);
      state.history.unshift(histEntry(out)); pintarBitacora();
    } catch (e) {
      // Errores esperados (red, clave, tamaño...) llevan un `kind`. Cualquier otro es un fallo de esta pagina:
      // se deja en la consola para depurar y la persona ve un mensaje claro, no un texto interno.
      if (!(e instanceof ApiError)) {
        console.error("Error inesperado en la página:", e);
        pintarError("Algo falló en la página", "No se pudo mostrar el resultado. Recarga la página e inténtalo de nuevo.", null);
      } else {
        const [t, d] = ERRORES[e.kind] || ERRORES.api;
        pintarError(t, e.kind === "api" || !d ? e.message : d, e.kind === "clave" ? () => { $("#conexion").open = true; keyInput.focus(); keyInput.select(); } : null);
      }
    } finally {
      state.busy = false; setBusy(false); updateRunState();
    }
  }
  $("#analizar").addEventListener("click", analizar);
  $("#cancelar").addEventListener("click", () => { if (state.abort) { state.abort.cancelado = true; state.abort.abort(); } });

  /* ------------------------------------------------------------------ resultado: lo que ve el revisor */
  const umbral = $("#umbral");
  function banda(score) {
    const alto = parseInt(umbral.value, 10);
    if (score >= alto) return "alta";
    if (score >= 65) return "media";
    return "baja";
  }
  const BANDAS = {
    alta:  { titulo: "Coincide con el expediente",  sub: "Cumple el umbral del programa: el revisor puede usar «Validar score alto».", clase: "ok" },
    media: { titulo: "Revisar a mano",               sub: "Legible, pero hay un dato que no cuadra o no se pudo verificar.", clase: "warn" },
    baja:  { titulo: "Probablemente requiere corrección", sub: "El documento es ilegible, de otro tipo o con datos distintos.", clase: "bad" },
  };
  const CHECKS = [
    ["tipo", "Tipo de documento"], ["nombre", "Nombre"], ["curp", "CURP"], ["domicilio", "Domicilio"], ["vigente", "Vigencia"],
  ];
  const CHECK_TXT = { true: "Coincide", false: "No coincide", null: "No aplica" };
  const fmtFecha = (iso) => iso ? new Date(iso + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }) : null;

  let last = null;
  function pintarResultado(out) {
    last = out;
    const r = out.res, b = BANDAS[banda(r.score)];
    const box = $("#resultado");
    box.hidden = false; box.dataset.band = b.clase;
    $("#res-vacio").hidden = true; $("#res-error").hidden = true; $("#res-cuerpo").hidden = false;

    $("#score-num").textContent = r.score;
    $("#score-titulo").textContent = b.titulo;
    $("#score-sub").textContent = b.sub;
    const bar = $("#score-bar");
    bar.style.setProperty("--score", r.score / 100);
    bar.style.setProperty("--umbral", parseInt(umbral.value, 10) / 100);
    bar.setAttribute("aria-valuenow", r.score);
    $("#score-detectado").textContent = r.tipo_detectado ? `Detectado: ${TIPOS[r.tipo_detectado]?.nombre ?? r.tipo_detectado}` : "No se reconoció el tipo de documento";
    const paginas = r.paginas_analizadas > 1 ? (r.paginas_usadas.length ? ` · usó la página ${r.paginas_usadas.join(", ")} de ${r.paginas_analizadas}` : ` · ${r.paginas_analizadas} páginas, ninguna del tipo pedido`) : "";
    $("#score-extra").textContent = `${(out.ms / 1000).toFixed(1)} s${paginas}${r.detalle?.comparado_contra === "titular_documento" ? " · comparado con el titular" : ""}`;

    // comprobaciones
    const ul = $("#checks"); ul.replaceChildren();
    for (const [k, label] of CHECKS) {
      const v = r.checks[k] ?? null;
      const sim = k === "nombre" ? r.detalle?.nombre_similitud : k === "domicilio" ? r.detalle?.domicilio_similitud : null;
      ul.append(el("li", { className: "check", dataset: { v: String(v) } },
        el("span", { className: "check-ico", ariaHidden: "true" }, v === true ? "✓" : v === false ? "✕" : "–"),
        el("span", { className: "check-label" }, label),
        el("span", { className: "check-val" }, CHECK_TXT[v], sim != null && v !== null ? el("span", { className: "check-sim" }, ` ${Math.round(sim * 100)} %`) : null)));
    }

    // datos leidos
    const dl = $("#campos"); dl.replaceChildren();
    const campos = [
      ["Nombre leído", r.campos.nombre], ["CURP leída", r.campos.curp], ["Domicilio leído", r.campos.domicilio],
      ["Fecha de emisión", fmtFecha(r.campos.fecha_emision)], ["Vigente hasta", r.campos.vigencia_hasta ? "diciembre de " + r.campos.vigencia_hasta.slice(0, 4) : null],
    ].filter(([, v]) => v);
    $("#campos-sec").hidden = campos.length === 0;
    for (const [k, v] of campos) dl.append(el("div", {}, el("dt", {}, k), el("dd", {}, v)));

    // observaciones sugeridas (correccion dirigida)
    const obs = r.observaciones.filter((o) => OBSERVACIONES[o]);
    const olist = $("#obs"); olist.replaceChildren();
    $("#obs-sec").hidden = obs.length === 0;
    for (const o of obs) olist.append(el("li", {}, el("strong", {}, OBSERVACIONES[o][0]), OBSERVACIONES[o][1] ? el("span", {}, OBSERVACIONES[o][1]) : null));
    const calidad = r.detalle?.calidad;
    $("#calidad").textContent = calidad ? `Imagen ${calidad.ancho}×${calidad.alto} px · nitidez ${calidad.nitidez} · confianza del OCR ${r.detalle.confianza_ocr != null ? Math.round(r.detalle.confianza_ocr * 100) + " %" : "—"}` : "";

    // acciones del revisor (simuladas)
    $("#acc-validar").disabled = banda(r.score) !== "alta";
    $("#acc-validar").title = banda(r.score) !== "alta" ? "Solo se habilita con score alto, como en la bandeja del revisor." : "";
    $("#acc-nota").textContent = "El OCR asiste y nunca aprueba por sí solo: aquí decide una persona.";
    $("#acc-log").textContent = "";

    // JSON
    $("#json-req").textContent = JSON.stringify(out.req, null, 2);
    $("#json-res").textContent = JSON.stringify(out.res, null, 2);

    // En una columna (movil) el panel es mas alto que la ventana: se lleva su inicio a la vista. En dos columnas basta con que se vea.
    const dosColumnas = matchMedia("(min-width: 980px)").matches;
    box.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: dosColumnas ? "nearest" : "start" });
    $("#res-foco").focus({ preventScroll: true });
  }

  function pintarError(titulo, detalle, accion) {
    const box = $("#resultado"); box.hidden = false; box.dataset.band = "error";
    $("#res-vacio").hidden = true; $("#res-cuerpo").hidden = true; $("#res-error").hidden = false;
    $("#err-titulo").textContent = titulo; $("#err-detalle").textContent = detalle;
    const b = $("#err-accion"); b.hidden = !accion; b.onclick = accion;
    box.scrollIntoView({ block: "nearest" });
    $("#res-foco-err").focus({ preventScroll: true });
  }
  function clearResult() {
    $("#res-vacio").hidden = false; $("#res-cuerpo").hidden = true; $("#res-error").hidden = true;
    $("#resultado").dataset.band = "vacio"; last = null;
  }
  function setBusy(b) {
    $("#resultado").setAttribute("aria-busy", String(b));
    $("#cargando").hidden = !b; $("#analizar").hidden = b; $("#cancelar").hidden = !b;
    if (b) { $("#res-vacio").hidden = true; $("#res-cuerpo").hidden = true; $("#res-error").hidden = true; $("#resultado").dataset.band = "vacio"; }
  }

  umbral.addEventListener("input", () => {
    $("#umbral-val").textContent = umbral.value;
    if (last) pintarResultado(last);
  });

  // acciones simuladas del revisor (ficha cap. 13-15). No guardan nada: solo dejan rastro en la bitacora de la pagina.
  for (const [id, texto] of [["acc-validar", "Documento validado"], ["acc-correccion", "Corrección solicitada"], ["acc-rechazar", "Documento rechazado"]]) {
    $("#" + id).addEventListener("click", () => {
      $("#acc-log").textContent = `${texto} (simulado). En el sistema real quedaría en la bitácora con tu usuario.`;
      if (state.history[0]) { state.history[0].accion = texto; pintarBitacora(); }
    });
  }

  /* ------------------------------------------------------------------ bitacora local */
  function histEntry(out) {
    return { hora: new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
             tipo: TIPOS[out.req.tipo_esperado]?.nombre ?? out.req.tipo_esperado, score: out.res.score, band: BANDAS[banda(out.res.score)].clase, accion: null };
  }
  function pintarBitacora() {
    const ol = $("#bitacora"); ol.replaceChildren();
    $("#bit-sec").hidden = state.history.length === 0;
    for (const h of state.history.slice(0, 8)) {
      ol.append(el("li", {}, el("time", {}, h.hora), el("span", { className: "bit-tipo" }, h.tipo),
        el("span", { className: "bit-score", dataset: { band: h.band } }, String(h.score)), h.accion ? el("span", { className: "bit-acc" }, h.accion) : null));
    }
  }

  /* ------------------------------------------------------------------ visor en grande (modal) */
  const visor = $("#visor"), vImg = $("#visor-img"), vStage = $("#visor-stage"), vEstado = $("#visor-estado");
  const V = { items: [], i: 0, p: 0, zoom: false, opener: null, token: 0 };

  function itemsEjemplos() {
    return EJEMPLOS.map((ex) => ({ ex, titulo: ex.titulo, nota: ex.nota, paginas: ex.vista, etiquetas: ex.paginas || null }));
  }
  function abrirVisor(items, i = 0, opener = null) {
    V.items = items; V.i = i; V.p = 0; V.zoom = false; V.opener = opener;
    mostrarVisor();
    if (!visor.open) visor.showModal();
    $("#visor-lienzo").scrollTo(0, 0);
  }
  function mostrarVisor() {
    const it = V.items[V.i], n = it.paginas.length, multi = V.items.length > 1;
    $("#visor-titulo").textContent = it.titulo;
    $("#visor-nota").textContent = it.nota || "";
    $("#visor-cuenta").textContent = multi ? `${V.i + 1} de ${V.items.length}` : "";
    $("#visor-prev").hidden = $("#visor-next").hidden = !multi;
    $("#visor-usar").hidden = !it.ex;
    // zoom: siempre empieza ajustado a la pantalla
    vStage.dataset.zoom = V.zoom ? "real" : "ajustar";
    $("#visor-zoom").setAttribute("aria-pressed", String(V.zoom));
    $("#visor-zoom").textContent = V.zoom ? "Ajustar a pantalla" : "Tamaño real";
    // tira de paginas
    const tira = $("#visor-paginas"); tira.replaceChildren(); tira.hidden = n < 2;
    if (n > 1) it.paginas.forEach((_, k) => {
      const b = el("button", { type: "button", className: "visor-pag", textContent: it.etiquetas ? `${k + 1} · ${it.etiquetas[k]}` : `Página ${k + 1}` });
      b.setAttribute("aria-pressed", String(k === V.p));
      b.addEventListener("click", () => { V.p = k; cargarImagen(); marcarPaginas(); });
      tira.append(b);
    });
    cargarImagen();
    // precarga los vecinos para que las flechas respondan al instante
    if (multi) for (const d of [-1, 1]) { const o = V.items[(V.i + d + V.items.length) % V.items.length]; if (o.paginas[0]) new Image().src = o.paginas[0]; }
  }
  function marcarPaginas() { $$(".visor-pag").forEach((b, k) => b.setAttribute("aria-pressed", String(k === V.p))); }
  function cargarImagen() {
    const it = V.items[V.i], url = it.paginas[V.p], token = ++V.token;
    vEstado.hidden = false; vEstado.dataset.kind = "carga"; vEstado.replaceChildren(el("span", { className: "spinner", ariaHidden: "true" }), "Cargando…");
    vImg.style.visibility = "hidden";
    vImg.alt = it.etiquetas ? `${it.titulo}, página ${V.p + 1}: ${it.etiquetas[V.p]}` : it.titulo;
    vImg.onload = () => { if (token !== V.token) return; vEstado.hidden = true; vImg.style.visibility = "visible"; };
    vImg.onerror = () => {
      if (token !== V.token) return;
      vEstado.dataset.kind = "error";
      const reintentar = el("button", { type: "button", className: "btn btn-ghost" }, "Reintentar");
      reintentar.addEventListener("click", cargarImagen);
      vEstado.replaceChildren(el("p", {}, "No se pudo cargar la imagen."), el("p", { className: "visor-estado-d" }, "Si publicaste la página en GitHub, comprueba que subiste también la carpeta «ejemplos»."), reintentar);
    };
    vImg.src = url;
  }
  function pasarDocumento(d) { V.i = (V.i + d + V.items.length) % V.items.length; V.p = 0; V.zoom = false; mostrarVisor(); $("#visor-lienzo").scrollTo(0, 0); }
  function alternarZoom() { V.zoom = !V.zoom; vStage.dataset.zoom = V.zoom ? "real" : "ajustar"; $("#visor-zoom").setAttribute("aria-pressed", String(V.zoom)); $("#visor-zoom").textContent = V.zoom ? "Ajustar a pantalla" : "Tamaño real"; $("#visor-lienzo").scrollTo(0, 0); }

  $("#visor-cerrar").addEventListener("click", () => visor.close());
  $("#visor-prev").addEventListener("click", () => pasarDocumento(-1));
  $("#visor-next").addEventListener("click", () => pasarDocumento(1));
  $("#visor-zoom").addEventListener("click", alternarZoom);
  vImg.addEventListener("click", alternarZoom);
  $("#visor-usar").addEventListener("click", () => { const ex = V.items[V.i].ex; visor.close(); if (ex) pickSample(ex); });
  // clic fuera del contenido (sobre el fondo) cierra
  visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); });
  visor.addEventListener("keydown", (e) => {
    if (V.items.length < 2 || e.target.closest("button") && e.key === " ") return;
    if (e.key === "ArrowRight") { e.preventDefault(); pasarDocumento(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); pasarDocumento(-1); }
  });
  visor.addEventListener("close", () => { vImg.removeAttribute("src"); V.token++; V.opener?.focus?.({ preventScroll: true }); });
  // la miniatura del archivo cargado abre el visor con ese documento (ejemplo o imagen subida)
  $("#ver-actual").addEventListener("click", (e) => {
    if (state.sample) { abrirVisor(itemsEjemplos(), EJEMPLOS.indexOf(state.sample), e.currentTarget); }
    else if (state.file && state.previewURL) { abrirVisor([{ titulo: state.file.name, nota: "Archivo que subiste", paginas: [state.previewURL] }], 0, e.currentTarget); }
  });

  /* ------------------------------------------------------------------ avisos */
  let toastT;
  function toast(msg, kind = "") {
    const t = $("#toast"); t.textContent = msg; t.dataset.kind = kind; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 5000);
  }

  /* ------------------------------------------------------------------ inicio */
  buildEjemplos(); refreshTipo(); clearResult(); updateRunState();
  $("#umbral-val").textContent = umbral.value;
  $("#titular-campos").hidden = !$("#usar-titular").checked;
  checkHealth();
  $("#reconectar").addEventListener("click", () => { store.set("api", apiBase()); checkHealth(); });
})();
