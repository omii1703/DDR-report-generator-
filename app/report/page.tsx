"use client"
import { useDDRStore } from "@/store/ddrStore"
import { useRouter } from "next/navigation"
import SeverityBadge from "@/components/SeverityBadge"
import { Download, ArrowLeft, AlertTriangle } from "lucide-react"

export default function ReportPage() {
  const { ddrReport } = useDDRStore()
  const router = useRouter()

  if (!ddrReport) {
    router.push("/")
    return null
  }

  const handleDownload = async () => {
    const res = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ddrReport),
    })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "DDR_Report.docx"
    a.click()
  }

  const pd = ddrReport.propertyDetails || ({} as any)

  return (
    <main className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-gray-400 hover:text-white"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-500 px-6 py-3 rounded-lg font-semibold transition-all"
          >
            <Download size={18} /> Download DDR (.docx)
          </button>
        </div>

        <h1 className="text-2xl font-bold mb-1">Detailed Diagnostic Report</h1>
        <p className="text-gray-400 mb-8 text-sm">
          Generated {new Date(ddrReport.generatedAt).toLocaleString()}
        </p>

        {/* Structural Warning Banner */}
        {ddrReport.structuralWarningRequired && (
          <div className="bg-red-950 border border-red-700 rounded-xl p-5 mb-6 flex gap-3">
            <AlertTriangle className="text-red-400 mt-0.5 shrink-0" size={20} />
            <p className="text-red-300 text-sm font-medium">
              ⚠️ Structural cracks detected in this property. Immediate assessment by a licensed
              Structural Engineer is required. Do not delay.
            </p>
          </div>
        )}

        {/* Property Details Block */}
        <div className="bg-gray-900 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Property Details</h2>
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
            {[
              ["Property / Unit", pd.unitNumber],
              ["Address", pd.address],
              ["Property Type", pd.propertyType],
              ["Total Floors", pd.totalFloors],
              ["Property Age", pd.propertyAge],
              ["Previous Audit", pd.previousAudit],
              ["Previous Repairs", pd.previousRepairs],
              ["Inspection Date", pd.inspectionDate],
              ["Inspected By", pd.inspectedBy],
              ["Inspection Score", pd.inspectionScore],
            ].map(([label, value]) => (
              <div key={label} className="flex gap-2">
                <span className="text-gray-400 shrink-0">{label}:</span>
                <span className={value && value !== "Not Available" ? "text-white" : "text-gray-600"}>
                  {value || "Not Available"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Property Issue Summary */}
        <div className="bg-gray-900 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-2">1. Property Issue Summary</h2>
          <p className="text-gray-300">{ddrReport.propertyIssueSummary}</p>
        </div>

        {/* Area-wise Observations */}
        <h2 className="text-lg font-semibold mb-4">2. Area-wise Observations</h2>
        <div className="space-y-4 mb-6">
          {ddrReport.areaWiseObservations.map((obs, i) => (
            <div key={i} className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-lg">
                  {i + 1}. {obs.area}
                </h3>
                <SeverityBadge severity={obs.severity} />
              </div>

              <div className="space-y-2 text-sm mb-4">
                <p className="text-gray-300">
                  <span className="text-gray-400 font-medium">Visual: </span>
                  {obs.observation}
                </p>
                <p className="text-gray-300">
                  <span className="text-gray-400 font-medium">Source: </span>
                  {obs.sourceOfIssue}
                </p>
              </div>

              {/* Thermal block */}
              {obs.thermalImageFilename && obs.thermalImageFilename !== "Not Available" && (
                <div className="bg-orange-950 border border-orange-800 rounded-lg p-3 mb-3 text-sm">
                  <p className="text-orange-300 font-medium mb-1">
                    🌡️ Thermal: {obs.thermalImageFilename} &nbsp;|&nbsp;
                    Hotspot: {obs.thermalHotspot} &nbsp;|&nbsp;
                    Coldspot: {obs.thermalColdspot} &nbsp;|&nbsp;
                    Delta: {obs.thermalDelta}
                  </p>
                  {obs.thermalFinding && obs.thermalFinding !== "Not Available" && (
                    <p className="text-orange-200">{obs.thermalFinding}</p>
                  )}
                </div>
              )}

              <p className="text-sm text-gray-400 mb-3">
                <span className="text-gray-200 font-medium">Root Cause: </span>
                {obs.rootCause}
              </p>

              {obs.hasStructuralIssue && (
                <p className="text-red-400 text-sm font-semibold mb-3">
                  ⚠️ Structural issue — engage a licensed Structural Engineer immediately
                </p>
              )}

              <div className="mb-3">
                <p className="text-sm text-gray-200 font-medium mb-1">Recommended Actions:</p>
                <ul className="space-y-1">
                  {obs.recommendedActions.map((a, j) => (
                    <li key={j} className="text-sm text-gray-400 flex gap-2">
                      <span className="text-blue-400 shrink-0">→</span> {a}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Images */}
              {obs.images && obs.images.length > 0 ? (
                <div className="flex gap-3 mt-4 flex-wrap">
                  {obs.images.map((img, k) => (
                    <div key={k} className="text-center">
                      <img
                        src={`data:${img.mimeType};base64,${img.base64}`}
                        alt={`${obs.area} - ${img.sourceDoc}`}
                        className="h-40 rounded-lg object-cover border border-gray-700"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {img.sourceDoc === "thermal" ? "🌡️ Thermal" : "📷 Inspection"} — {img.id}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 text-sm mt-3">📷 Image Not Available</p>
              )}
            </div>
          ))}
        </div>

        {/* Overall Root Cause */}
        {ddrReport.overallRootCause && (
          <div className="bg-gray-900 rounded-xl p-6 mb-6">
            <h2 className="font-semibold mb-2">4. Probable Root Cause</h2>
            <p className="text-gray-300 text-sm">{ddrReport.overallRootCause}</p>
          </div>
        )}

        {/* Conflicts */}
        {ddrReport.conflictsDetected?.length > 0 && (
          <div className="bg-yellow-950 border border-yellow-700 rounded-xl p-6 mb-4">
            <h2 className="font-semibold text-yellow-400 mb-2">⚠️ Conflicts Detected</h2>
            {ddrReport.conflictsDetected.map((c, i) => (
              <p key={i} className="text-sm text-yellow-300">• {c}</p>
            ))}
          </div>
        )}

        {/* Missing Info */}
        {ddrReport.missingInformation?.length > 0 && (
          <div className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="font-semibold mb-2">7. Missing or Unclear Information</h2>
            {ddrReport.missingInformation.map((m, i) => (
              <p key={i} className="text-sm text-gray-400">• {m}</p>
            ))}
          </div>
        )}

        {/* Additional Notes */}
        {ddrReport.additionalNotes && (
          <div className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="font-semibold mb-2">6. Additional Notes</h2>
            <p className="text-sm text-gray-300 whitespace-pre-line">{ddrReport.additionalNotes}</p>
          </div>
        )}

      </div>
    </main>
  )
}
