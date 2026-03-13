import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  ImageRun, AlignmentType, Table, TableRow, TableCell,
  WidthType, BorderStyle,
} from "docx"
import type { DDRReport } from "@/lib/types"

const SEVERITY_COLORS: Record<string, string> = {
  Critical: "FF0000",
  High: "FF6600",
  Medium: "FFA500",
  Low: "008000",
  "Not Available": "808080",
}

function bold(text: string) {
  return new TextRun({ text, bold: true })
}

function labelValue(label: string, value: string) {
  return new Paragraph({
    children: [
      new TextRun({ text: `${label}: `, bold: true }),
      new TextRun({ text: value || "Not Available" }),
    ],
    spacing: { after: 80 },
  })
}

export async function buildDocx(report: DDRReport): Promise<Buffer> {
  const children: any[] = []

  // ── Title ─────────────────────────────────────────────────────────────────
  children.push(
    new Paragraph({
      text: "Detailed Diagnostic Report (DDR)",
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Generated: ${new Date(report.generatedAt).toLocaleString()}`,
          color: "808080",
          size: 18,
        }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
    })
  )

  // ── Property Details Block ─────────────────────────────────────────────────
  children.push(
    new Paragraph({ text: "Property Details", heading: HeadingLevel.HEADING_1 })
  )
  const pd = report.propertyDetails || ({} as any)
  const detailFields: [string, string][] = [
    ["Property / Unit", pd.unitNumber],
    ["Address", pd.address],
    ["Property Type", pd.propertyType],
    ["Total Floors", pd.totalFloors],
    ["Property Age", pd.propertyAge],
    ["Previous Structural Audit", pd.previousAudit],
    ["Previous Repair Work", pd.previousRepairs],
    ["Inspection Date", pd.inspectionDate],
    ["Inspected By", pd.inspectedBy],
    ["Inspection Score", pd.inspectionScore],
    ["Report Generated", new Date(report.generatedAt).toLocaleString()],
  ]
  for (const [label, value] of detailFields) {
    children.push(labelValue(label, value))
  }

  // ── Section 1: Property Issue Summary ─────────────────────────────────────
  children.push(
    new Paragraph({ text: "1. Property Issue Summary", heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: report.propertyIssueSummary, spacing: { after: 200 } })
  )

  // ── Severity Scale Legend ──────────────────────────────────────────────────
  children.push(
    new Paragraph({ text: "2. Area-wise Observations", heading: HeadingLevel.HEADING_1 }),
    new Paragraph({
      children: [new TextRun({ text: "Severity Scale: ", bold: true })],
    }),
    new Paragraph({ text: "Critical = Active failure, act immediately", bullet: { level: 0 } }),
    new Paragraph({ text: "High = Significant damage, act within 30 days", bullet: { level: 0 } }),
    new Paragraph({ text: "Medium = Moderate issue, act within 90 days", bullet: { level: 0 } }),
    new Paragraph({ text: "Low = Minor/cosmetic, monitor and address when convenient", bullet: { level: 0 } })
  )

  // ── Area-wise Observations ─────────────────────────────────────────────────
  report.areaWiseObservations.forEach((obs, index) => {
    children.push(
      new Paragraph({ text: `2.${index + 1}. ${obs.area}`, heading: HeadingLevel.HEADING_2 })
    )

    children.push(labelValue("Visual Observation", obs.observation))
    children.push(labelValue("Source of Issue", obs.sourceOfIssue))

    // Thermal block
    if (obs.thermalImageFilename && obs.thermalImageFilename !== "Not Available") {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: "Thermal Image: ", bold: true }),
            new TextRun({ text: obs.thermalImageFilename, color: "1a56db" }),
            new TextRun({ text: `  |  Hotspot: ${obs.thermalHotspot}  |  Coldspot: ${obs.thermalColdspot}  |  Delta: ${obs.thermalDelta}` }),
          ],
          spacing: { after: 80 },
        })
      )
    }
    if (obs.thermalFinding && obs.thermalFinding !== "Not Available") {
      children.push(labelValue("Thermal Interpretation", obs.thermalFinding))
    }

    children.push(labelValue("Root Cause", obs.rootCause))

    // Severity
    const color = SEVERITY_COLORS[obs.severity] || "808080"
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: "Severity: ", bold: true }),
          new TextRun({ text: obs.severity, bold: true, color }),
          new TextRun({ text: `  —  ${obs.severityReasoning}` }),
        ],
        spacing: { after: 100 },
      })
    )

    // Structural warning inline
    if (obs.hasStructuralIssue) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: "⚠️ Structural cracks detected — engage a licensed Structural Engineer immediately.",
              bold: true,
              color: "FF0000",
            }),
          ],
          spacing: { after: 100 },
        })
      )
    }

    // Recommended Actions
    children.push(
      new Paragraph({ children: [bold("Recommended Actions:")], spacing: { before: 100 } })
    )
    for (const action of obs.recommendedActions) {
      children.push(new Paragraph({ text: action, bullet: { level: 0 } }))
    }

    // Images
    if (obs.images && obs.images.length > 0) {
      for (const img of obs.images) {
        try {
          const buf = Buffer.from(img.base64, "base64")
          children.push(
            new Paragraph({
              children: [
                new ImageRun({
                  data: buf,
                  transformation: { width: 400, height: 300 },
                }),
              ],
              spacing: { before: 100 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `📷 ${img.sourceDoc === "thermal" ? "Thermal" : "Inspection"} Photo — ${img.id}`,
                  italics: true,
                  color: "666666",
                  size: 18,
                }),
              ],
              spacing: { after: 150 },
            })
          )
        } catch {
          children.push(new Paragraph({ text: "📷 Image could not be embedded" }))
        }
      }
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: "📷 Image Not Available", italics: true, color: "999999" })],
          spacing: { after: 150 },
        })
      )
    }
  })

  // ── Section 3: Severity Summary Table ─────────────────────────────────────
  children.push(
    new Paragraph({ text: "3. Severity Assessment Summary", heading: HeadingLevel.HEADING_1 })
  )

  const tableRows = [
    new TableRow({
      children: ["Area", "Severity", "Primary Issue", "Immediate Action"].map(
        (h) =>
          new TableCell({
            children: [new Paragraph({ children: [bold(h)] })],
            width: { size: 25, type: WidthType.PERCENTAGE },
          })
      ),
    }),
    ...report.areaWiseObservations.map(
      (obs) =>
        new TableRow({
          children: [
            obs.area,
            obs.severity,
            obs.rootCause.slice(0, 80) + (obs.rootCause.length > 80 ? "…" : ""),
            obs.severity === "Critical" || obs.severity === "High" ? "Yes" : "No",
          ].map(
            (text) =>
              new TableCell({
                children: [new Paragraph({ text })],
                width: { size: 25, type: WidthType.PERCENTAGE },
              })
          ),
        })
    ),
  ]

  children.push(new Table({ rows: tableRows, width: { size: 100, type: WidthType.PERCENTAGE } }))

  // ── Section 4: Overall Root Cause ─────────────────────────────────────────
  children.push(
    new Paragraph({ text: "4. Probable Root Cause", heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: report.overallRootCause || "Not Available" })
  )

  // ── Section 5: Prioritized Actions ────────────────────────────────────────
  children.push(
    new Paragraph({ text: "5. Recommended Actions (Priority Order)", heading: HeadingLevel.HEADING_1 })
  )
  const sorted = [...(report.prioritizedActions || [])].sort((a, b) => {
    const order = ["Critical", "High", "Medium", "Low"]
    return order.indexOf(a.priority) - order.indexOf(b.priority)
  })
  sorted.forEach((item, i) => {
    const color = SEVERITY_COLORS[item.priority] || "808080"
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${i + 1}. ` }),                              // plain number
          new TextRun({ text: `[${item.priority}]`, bold: true, color }),   // colored label
          new TextRun({ text: ` ${item.areaName}: `, bold: true }),          // bold area name
          new TextRun({ text: item.action }),                                // plain action text
        ],
        spacing: { after: 80 },
      })
    )
  })

  // ── Section 6: Additional Notes ───────────────────────────────────────────
  children.push(
    new Paragraph({ text: "6. Additional Notes", heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: report.additionalNotes || "Not Available" })
  )

  // ── Section 7: Missing Information ────────────────────────────────────────
  children.push(
    new Paragraph({ text: "7. Missing or Unclear Information", heading: HeadingLevel.HEADING_1 })
  )
  if (!report.missingInformation?.length) {
    children.push(new Paragraph({ text: "No missing information identified." }))
  } else {
    for (const item of report.missingInformation) {
      children.push(new Paragraph({ text: item, bullet: { level: 0 } }))
    }
  }

  // ── Section 8: Conflicts ──────────────────────────────────────────────────
  children.push(
    new Paragraph({ text: "8. Conflicts Detected", heading: HeadingLevel.HEADING_1 })
  )
  if (!report.conflictsDetected?.length) {
    children.push(new Paragraph({ text: "No conflicting information detected." }))
  } else {
    for (const c of report.conflictsDetected) {
      children.push(new Paragraph({ text: c, bullet: { level: 0 } }))
    }
  }

  const doc = new Document({ sections: [{ children }] })
  return await Packer.toBuffer(doc)
}