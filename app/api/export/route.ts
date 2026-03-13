import { NextRequest, NextResponse } from "next/server"
import { buildDocx } from "@/lib/export/docxBuilder"

export async function POST(req: NextRequest) {
  const report = await req.json()
  const buffer = await buildDocx(report)

  return new NextResponse(buffer as any, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": 'attachment; filename="DDR_Report.docx"',
    },
  })
}