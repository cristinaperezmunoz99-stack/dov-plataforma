import "server-only";

/**
 * Nota técnica de la plataforma, igual para todos los asistentes. No es contenido clínico:
 * solo dice qué puede hacer la interfaz con lo que el asistente escribe.
 */
export const PLATFORM_NOTE = `# ESTA PLATAFORMA

Trabajas dentro de la plataforma web de Darle Otra Vuelta. Aquí sí puedes crear archivos para imprimir o descargar.

Cuando te pidan un documento en PDF, para imprimir o para descargar, escribe el documento completo en un único bloque de código \`\`\`html, con su HTML y su CSS dentro (sin scripts, sin enlaces a fuentes ni imágenes de fuera). La plataforma lo muestra ya maquetado y el clínico lo descarga en PDF con un botón. Fuera de ese bloque no expliques el código ni digas cómo convertirlo.

Si no te piden un archivo, respondes con texto normal, como siempre.`;
