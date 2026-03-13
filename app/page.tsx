"use client"
import { useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { useRouter } from "next/navigation"
import { useDDRStore } from "@/store/ddrStore"
import ProgressStepper from "@/components/ProgressStepper"
import { FileText, Thermometer, Zap } from "lucide-react"

export default function Home() {
  const router = useRouter()
  const { setFiles, setStatus, setReport, setExtracted, setError, status } = useDDRStore()

  const onInspectionDrop = useCallback((files: File[]) => {
    useDDRStore.setState({ inspectionFile: files[0] })
  }, [])
  const onThermalDrop = useCallback((files: File[]) => {
    useDDRStore.setState({ thermalFile: files[0] })
  }, [])

  const { inspectionFile, thermalFile } = useDDRStore()

  const handleGenerate = async () => {
    if (!inspectionFile || !thermalFile) return

    try {
      // Step 1: Extract
      setStatus("extracting")
      const formData = new FormData()
      formData.append("inspection", inspectionFile)
      formData.append("thermal", thermalFile)

      const extractRes = await fetch("/api/extract", { method: "POST", body: formData })
      const extracted = await extractRes.json()
      setExtracted(extracted)

      // Step 2: Analyze
      setStatus("analyzing")
      const generateRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(extracted)
      })
      const report = await generateRes.json()
      if (report.error) throw new Error(report.error)

      setReport(report)
      setStatus("done")
      router.push("/report")
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">🏗️ DDR Generator</h1>
        <p className="text-gray-400 mb-8">AI-powered Detailed Diagnostic Report from inspection data</p>

        <ProgressStepper status={status} />

        <div className="grid grid-cols-2 gap-6 mt-8">
          <DropZone label="Inspection Report" icon={<FileText />}
            onDrop={onInspectionDrop} file={inspectionFile} />
          <DropZone label="Thermal Report" icon={<Thermometer />}
            onDrop={onThermalDrop} file={thermalFile} />
        </div>

        <button
          onClick={handleGenerate}
          disabled={!inspectionFile || !thermalFile || status === "extracting" || status === "analyzing"}
          className="mt-8 w-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 
                     disabled:cursor-not-allowed text-white font-semibold py-4 px-8 
                     rounded-xl flex items-center justify-center gap-2 transition-all"
        >
          <Zap size={20} />
          {status === "extracting" ? "Extracting documents..." :
           status === "analyzing" ? "AI is analyzing..." :
           "Generate DDR Report"}
        </button>

        {status === "error" && (
          <p className="mt-4 text-red-400 text-center">{useDDRStore.getState().error}</p>
        )}
      </div>
    </main>
  )
}

// DropZone sub-component inline
function DropZone({ label, icon, onDrop, file }: any) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "application/pdf": [".pdf"] }, maxFiles: 1
  })
  return (
    <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-8 cursor-pointer 
      text-center transition-all ${isDragActive ? "border-blue-400 bg-blue-950" : 
      "border-gray-700 hover:border-gray-500"}`}>
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-3 text-gray-400">
        {icon}
        <p className="font-medium">{file ? `✅ ${file.name}` : `Drop ${label} PDF`}</p>
      </div>
    </div>
  )
}