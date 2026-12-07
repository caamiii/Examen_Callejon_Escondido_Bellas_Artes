/**
 * Callejón Escondido · receptor de relatos
 * ------------------------------------------------------------
 * Guarda cada envío del formulario "Cuéntanos tu experiencia"
 * como una fila nueva en la Planilla de Google donde pegues
 * este código (Extensiones → Apps Script).
 * Instrucciones completas en LEEME-formulario.md
 */

var PLANILLA_ID = "1srDDAZwuIxsh4lznl0pUELq0Koh5VUUDjBq4BN3FSkw"; // "Callejón Escondido · Relatos"
var HOJA = "Relatos";
var COLUMNAS = [
  "Fecha", "¿Qué callejón o lugar visitaste?", "¿Cómo fue tu experiencia?",
  "Nombre o apodo", "Otro rincón: nombre", "Otro rincón: ¿dónde está?",
  "Otro rincón: ¿por qué vale la pena?", "Página", "Idioma", "Estado"
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var p = (e && e.parameter) || {};
    var hoja = obtenerHoja_();
    hoja.appendRow([
      p.fecha ? new Date(p.fecha) : new Date(),
      limpiar_(p.lugar, 140),
      limpiar_(p.experiencia, 2000),
      limpiar_(p.nombre, 80) || "Anónimo",
      limpiar_(p.otro_lugar, 140),
      limpiar_(p.otro_donde, 200),
      limpiar_(p.otro_porque, 1500),
      limpiar_(p.pagina, 120),
      limpiar_(p.idioma, 5),
      "Por revisar"
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

/* Permite comprobar en el navegador que la URL funciona */
function doGet() {
  return ContentService.createTextOutput("Callejón Escondido: receptor de relatos activo.");
}

function obtenerHoja_() {
  var libro = SpreadsheetApp.openById(PLANILLA_ID);
  var hoja = libro.getSheetByName(HOJA);
  if (!hoja) {
    hoja = libro.insertSheet(HOJA);
    hoja.appendRow(COLUMNAS);
    hoja.setFrozenRows(1);
    hoja.getRange(1, 1, 1, COLUMNAS.length).setFontWeight("bold").setBackground("#d1e093");
  }
  return hoja;
}

/* Evita que un texto se interprete como fórmula y recorta el largo */
function limpiar_(valor, max) {
  var s = String(valor || "").trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
