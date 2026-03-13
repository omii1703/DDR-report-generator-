import { GoogleGenerativeAI } from "@google/generative-ai"
import { buildMasterPrompt } from "./prompts"
import type { RawExtracted, DDRReport } from "../types"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function synthesizeDDR(
  inspection: RawExtracted,
  thermal: RawExtracted
): Promise<DDRReport> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

  const inspectionText = inspection.text
    .map((p) => `[Page ${p.page}]\n${p.content}`)
    .join("\n\n")

  const thermalText = thermal.text
    .map((p) => `[Page ${p.page}]\n${p.content}`)
    .join("\n\n")

  const inspImgIds = inspection.images.map((img) => img.id)
  const thermImgIds = thermal.images.map((img) => img.id)

  const parts: any[] = [
    {
      text: buildMasterPrompt(inspectionText, thermalText, inspImgIds, thermImgIds),
    },
  ]

  // Attach inspection images (cap at 8)
  for (const img of inspection.images.slice(0, 8)) {
    parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } })
    parts.push({ text: `[Above: Inspection photo ID ${img.id}, page ${img.page}]` })
  }

  // Attach thermal images (cap at 8)
  for (const img of thermal.images.slice(0, 8)) {
    parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } })
    parts.push({ text: `[Above: Thermal image ID ${img.id}, page ${img.page}]` })
  }

  // Retry up to 3 times on rate limit
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await model.generateContent(parts)
      return parseResponse(result.response.text())
    } catch (err: any) {
      if (err?.status === 429 && attempt < 2) {
        await new Promise((r) => setTimeout(r, 10000 * (attempt + 1)))
      } else {
        throw err
      }
    }
  }

  throw new Error("Gemini request failed after 3 attempts")
}

function parseResponse(raw: string): DDRReport {
  const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim()
  try {
    return JSON.parse(cleaned) as DDRReport
  } catch {
    const start = cleaned.indexOf("{")
    const end = cleaned.lastIndexOf("}")
    if (start !== -1 && end !== -1) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as DDRReport
      } catch {
        throw new Error("Failed to parse Gemini JSON. Preview: " + cleaned.slice(0, 300))
      }
    }
    throw new Error("No valid JSON in Gemini response")
  }
}