import "server-only";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.HUKUKSIM_MODEL ?? "claude-sonnet-5-5";

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | null = null;

/** Sistem istemi + tek kullanıcı mesajı ile metin yanıtı alır. */
export async function complete(system: string, user: string, maxTokens = 800): Promise<string> {
  client ??= new Anthropic();
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  });
  return res.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
}
