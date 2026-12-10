import "server-only";

/**
 * Nota técnica de la plataforma, igual para todos los asistentes. No es contenido clínico:
 * solo dice qué puede hacer la interfaz con lo que el asistente escribe.
 */
export const PLATFORM_NOTE = `# ESTA PLATAFORMA

Trabajas dentro de la plataforma web de Darle Otra Vuelta. Aquí el clínico puede descargar en PDF los materiales que entregas.

Escribe cada material para el paciente (ficha, registro, guion, tarjeta) en su propio bloque de código \`\`\`, sin indicar lenguaje, con texto normal: el título en la primera línea y debajo el contenido (puedes usar listas y tablas). La plataforma le aplica la plantilla de la casa y pone el botón de descargar en PDF debajo de cada bloque. No escribas HTML ni CSS, aunque te pidan el PDF: basta con el bloque. Fuera de los bloques no expliques cómo convertirlos ni ofrezcas hacer el PDF.

Si no te piden materiales, respondes con texto normal, como siempre.`;
