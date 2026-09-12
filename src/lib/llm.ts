import { generateText, type ModelMessage } from 'ai'
import { google } from '@ai-sdk/google'

// Single place that names the model. Free tier: Google Gemini Flash.
// "gemini-flash-latest" is an alias that always resolves to the current free
// flash model, so the app does not break when a pinned version is retired
// (older ids like gemini-2.5-flash now 404 for new accounts). Switch providers
// or move to the Vercel AI Gateway by changing this one line.
export const AI_MODEL = 'gemini-flash-latest'

/** One-shot text generation from a plain prompt. */
export async function llmText(prompt: string, opts?: { system?: string; maxTokens?: number }): Promise<string> {
  const { text } = await generateText({
    model: google(AI_MODEL),
    system: opts?.system,
    prompt,
    maxOutputTokens: opts?.maxTokens ?? 1500,
  })
  return text
}

/** One-shot text generation from structured messages (for file/multimodal input). */
export async function llmMessages(messages: ModelMessage[], opts?: { system?: string; maxTokens?: number }): Promise<string> {
  const { text } = await generateText({
    model: google(AI_MODEL),
    system: opts?.system,
    messages,
    maxOutputTokens: opts?.maxTokens ?? 1500,
  })
  return text
}
