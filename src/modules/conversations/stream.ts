/** Marca que el servidor envía al final del stream si la generación falla. */
export const STREAM_ERROR_MARKER = "\u001e[ERROR]\u001e";

/** Marca que el servidor envía al final si la respuesta llegó al límite de longitud del asistente. */
export const STREAM_CUT_MARKER = "\u001e[CUT]\u001e";
