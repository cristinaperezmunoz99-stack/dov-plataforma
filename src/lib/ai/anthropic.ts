import "server-only";
import Anthropic, { APIUserAbortError } from "@anthropic-ai/sdk";
import type { AIProvider, ChatRequest, ChatResult } from "./provider";

let client: Anthropic | null = null;

function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("Falta ANTHROPIC_API_KEY");
  client ??= new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
    maxRetries: 2,
  });
  return client;
}

export const anthropicProvider: AIProvider = {
  async streamChat(request: ChatRequest, onText): Promise<ChatResult> {
    const stream = getClient().messages.stream(
      {
        model: request.model,
        max_tokens: request.maxTokens,
        ...(request.effort ? { output_config: { effort: request.effort } } : {}),
        system: request.system.map((b) => ({
          type: "text" as const,
          text: b.text,
          ...(b.cache ? { cache_control: { type: "ephemeral" as const } } : {}),
        })),
        messages: request.messages.map((m) =>
          m.cache
            ? {
                role: m.role,
                content: [
                  {
                    type: "text" as const,
                    text: m.content,
                    cache_control: { type: "ephemeral" as const },
                  },
                ],
              }
            : { role: m.role, content: m.content },
        ),
      },
      { signal: request.signal },
    );

    let written = "";
    stream.on("text", (delta) => {
      written += delta;
      onText(delta);
    });

    let message: Anthropic.Message;
    try {
      message = await stream.finalMessage();
    } catch (error) {
      if (!(error instanceof APIUserAbortError) && !request.signal?.aborted) throw error;
      // Detenida por el usuario: lo escrito se guarda. La API no da el uso final; se estima.
      const partial = stream.currentMessage?.usage;
      return {
        text: written,
        stopReason: "stopped",
        usage: {
          inputTokens: partial?.input_tokens ?? 0,
          outputTokens: Math.max(partial?.output_tokens ?? 0, Math.ceil(written.length / 3)),
          cacheCreationInputTokens: partial?.cache_creation_input_tokens ?? 0,
          cacheReadInputTokens: partial?.cache_read_input_tokens ?? 0,
        },
      };
    }

    const text = message.content.map((block) => (block.type === "text" ? block.text : "")).join("");

    return {
      text,
      stopReason: message.stop_reason ?? null,
      usage: {
        inputTokens: message.usage.input_tokens ?? 0,
        outputTokens: message.usage.output_tokens ?? 0,
        cacheCreationInputTokens: message.usage.cache_creation_input_tokens ?? 0,
        cacheReadInputTokens: message.usage.cache_read_input_tokens ?? 0,
      },
    };
  },
};
