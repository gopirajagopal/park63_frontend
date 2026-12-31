import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai"
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check"
import type { AssistantSettings } from "@/lib/api"
import type { Message } from "@/lib/assistant"
import { getFirebaseApp, USE_EMULATORS } from "@/lib/firebase"

let checked = false

/** Asks Google's Gemini. `onText` gets the whole answer so far. */
export async function askAI(
  settings: AssistantSettings,
  instructions: string,
  history: Message[],
  question: string,
  onText: (text: string) => void,
  signal: AbortSignal
): Promise<string> {
  const app = await getFirebaseApp()
  // Google refuses AI requests that don't prove they come from this site.
  if (!checked && !USE_EMULATORS) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(settings.site_key),
      isTokenAutoRefreshEnabled: true,
    })
    checked = true
  }
  const model = getGenerativeModel(getAI(app, { backend: new GoogleAIBackend() }), {
    model: settings.model,
    systemInstruction: instructions,
    generationConfig: { temperature: 0.2 },
  })
  const past = history.slice(-6)
  while (past.length && past[0].role !== "user") past.shift()
  const { stream } = await model.generateContentStream(
    {
      contents: [...past, { role: "user" as const, text: question }].map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ type: "text" as const, text: m.text }],
      })),
    },
    { signal, timeout: 45_000 }
  )
  let text = ""
  for await (const chunk of stream) {
    text += chunk.text()
    onText(text)
  }
  if (!text.trim()) throw new Error("Empty answer")
  return text
}
