import { NextRequest, NextResponse } from "next/server"
import pdfParse from "pdf-parse"

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const inspectionFile = formData.get("inspection") as File
  const thermalFile = formData.get("thermal") as File

  const [inspectionData, thermalData] = await Promise.all([
    extractFromFile(inspectionFile, "inspection"),
    extractFromFile(thermalFile, "thermal"),
  ])

  return NextResponse.json({ inspection: inspectionData, thermal: thermalData })
}

async function extractFromFile(file: File, source: "inspection" | "thermal") {
  const buffer = Buffer.from(await file.arrayBuffer())
  const parsed = await pdfParse(buffer)

  // Split into pages using form feed character
  const pages = parsed.text.split("\f").map((content, i) => ({
    page: i + 1,
    content: content.trim(),
  })).filter(p => p.content.length > 10)

  // Extract images as base64 from PDF buffer
  const images = await extractImages(buffer, source)

  return { text: pages, images }
}

async function extractImages(buffer: Buffer, source: "inspection" | "thermal") {
  // Use regex to find JPEG/PNG streams in PDF binary
  const images: any[] = []
  const pdfStr = buffer.toString("binary")

  // Match embedded JPEG images (most common in inspection reports)
  const jpegRegex = /\xff\xd8\xff[\s\S]*?\xff\xd9/g
  let match
  let index = 0

  while ((match = jpegRegex.exec(pdfStr)) !== null) {
    const imgBuffer = Buffer.from(match[0], "binary")
    if (imgBuffer.length > 5000) { // filter out tiny icons
      images.push({
        id: `${source}-img-${index++}`,
        sourceDoc: source,
        page: 1, // approximate
        base64: imgBuffer.toString("base64"),
        mimeType: "image/jpeg",
      })
    }
  }

  return images
}