/* ==========================================================================
   Configuración de Callejón Escondido
   --------------------------------------------------------------------------
   formEndpoint: URL de la "Aplicación web" de Google Apps Script que guarda
   los relatos del formulario "Cuéntanos tu experiencia" en una Planilla de
   Google. Sigue los pasos de LEEME-formulario.md y pega aquí la URL que
   termina en /exec. Mientras esté vacío, los relatos solo quedan guardados
   en el teléfono de quien los escribe (no te llegan a ti).
   ========================================================================== */
window.CALLEJON_CONFIG = {
  formEndpoint: "https://script.google.com/macros/s/AKfycbxAjeLtCr81IZxs9ATN6HgDKNfYyvvzmzLJPHccYzEvYhzLd-eKRX_akxXfggyxQG_Ymg/exec",

  /* Idiomas disponibles. El sitio elige automáticamente el idioma del
     teléfono; si no está en la lista, usa el inglés. */
  languages: ["es", "en", "pt", "fr"],
  fallbackLanguage: "en"
};
document.documentElement.classList.add("js");
try { if (sessionStorage.getItem("ce-intro") || sessionStorage.getItem("ce-nav")) document.documentElement.classList.add("intro-seen"); } catch (e) {}
