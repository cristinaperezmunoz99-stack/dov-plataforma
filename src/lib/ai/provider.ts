/**
 * Interfaz común para proveedores de IA. La plataforma solo depende de esto,
 * así que cambiar de proveedor o de modelo no afecta al resto del código.
 */
export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
  /** Punto de caché: todo lo anterior (incluido este turno) se reutiliza en la siguiente llamada. */
  cache?: boolean;
};

export type SystemBlock = {
  text: string;
  /** Marca el bloque como cacheable (contenido que se repite entre mensajes). */
  cache?: boolean;
};

export const EFFORT_LEVELS = ["low", "medium", "high"] as const;
export type Effort = (typeof EFFORT_LEVELS)[number];

export type ChatRequest = {
  model: string;
  maxTokens: number;
  /** Cuánto piensa el modelo antes de responder. Más esfuerzo: más tiempo y más coste. */
  effort?: Effort;
  /** Si se activa, la generación se corta y se devuelve lo escrito hasta ese momento. */
  signal?: AbortSignal;
  system: SystemBlock[];
  messages: ChatTurn[];
};

export type ChatUsage = {
  inputTokens: number;
  outputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
};

/** stopReason "stopped": el usuario detuvo la respuesta; el uso de salida es entonces una estimación. */
export type ChatResult = { text: string; usage: ChatUsage; stopReason: string | null };

export interface AIProvider {
  /** Emite el texto según se genera y resuelve con el resultado completo. */
  streamChat(request: ChatRequest, onText: (delta: string) => void): Promise<ChatResult>;
}
