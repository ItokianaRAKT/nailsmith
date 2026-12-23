import { z } from 'zod'

export type Provider = {
  name: string
  url: string
  headers: Record<string, string>
  body: (system: string, prompt: string, schema: object) => unknown
  /** Shape of the provider's reply, reduced to the generated text. */
  reply: z.ZodType<string>
}

/** In order of preference; a provider without a key is left out. */
export function providersFromEnv(env: { GEMINI_API_KEY?: string; GROQ_API_KEY?: string }): Provider[] {
  const providers: Provider[] = []
  if (env.GEMINI_API_KEY)
    providers.push({
      name: 'Gemini',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY },
      body: (system, prompt, schema) => ({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema },
      }),
      reply: z
        .object({
          candidates: z
            .array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string().default('') })) }) }))
            .min(1),
        })
        .transform((r) => r.candidates[0]!.content.parts.map((part) => part.text).join('')),
    })
  if (env.GROQ_API_KEY)
    providers.push({
      name: 'Groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
      body: (system, prompt, schema) => ({
        model: 'openai/gpt-oss-120b',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'resume', strict: true, schema } },
      }),
      reply: z
        .object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1) })
        .transform((r) => r.choices[0]!.message.content),
    })
  return providers
}
