import { NextRequest, NextResponse } from "next/server"
import { synthesizeDDR } from "@/lib/gemini/synthesizer"
import { STRUCTURAL_WARNING } from "@/lib/gemini/prompts"
import type { RawExtracted } from "@/lib/types"

export async function POST(req: NextRequest) {
  try {
    const { inspection, thermal }: {
      inspection: RawExtracted
      thermal: RawExtracted
    } = await req.json()

    const ddr = await synthesizeDDR(inspection, thermal)

    // Map actual image objects onto each observation using imageIds from LLM
    const allImages = [...inspection.images, ...thermal.images]
    ddr.areaWiseObservations = ddr.areaWiseObservations.map((obs) => ({
      ...obs,
      images: (obs.imageIds || [])
        .map((id) => allImages.find((img) => img.id === id))
        .filter(Boolean) as any[],
    }))

    // Fallback image mapping by sequence if LLM returned no imageIds for an area
    const thermalImgs = thermal.images
    ddr.areaWiseObservations = ddr.areaWiseObservations.map((obs, i) => {
      if (!obs.images || obs.images.length === 0) {
        // Try to match by thermal filename first
        if (obs.thermalImageFilename && obs.thermalImageFilename !== "Not Available") {
          const match = thermalImgs.find((img) =>
            img.id.toLowerCase().includes(obs.thermalImageFilename.toLowerCase()) ||
            obs.thermalImageFilename.toLowerCase().includes(img.id.toLowerCase())
          )
          if (match) return { ...obs, images: [match] }
        }
        // Fallback: sequence-based
        if (i < thermalImgs.length) {
          return { ...obs, images: [thermalImgs[i]] }
        }
      }
      return obs
    })

    // Inject structural warning into additionalNotes if needed
    if (ddr.structuralWarningRequired) {
      ddr.additionalNotes = STRUCTURAL_WARNING + "\n\n" + (ddr.additionalNotes || "")
    }

    return NextResponse.json(ddr)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}