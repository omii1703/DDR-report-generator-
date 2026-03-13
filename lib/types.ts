export interface ExtractedImage {
  id: string
  sourceDoc: "inspection" | "thermal"
  page: number
  base64: string
  mimeType: string
  width?: number
  height?: number
}

export interface RawExtracted {
  text: { page: number; content: string }[]
  images: ExtractedImage[]
}

export interface PropertyDetails {
  unitNumber: string
  address: string
  propertyType: string
  totalFloors: string
  propertyAge: string
  previousAudit: string
  previousRepairs: string
  inspectionDate: string
  inspectedBy: string
  inspectionScore: string
}

export interface AreaObservation {
  area: string
  observation: string
  sourceOfIssue: string
  // Thermal — explicit filenames, never generic indexes
  thermalImageFilename: string
  thermalHotspot: string
  thermalColdspot: string
  thermalDelta: string
  thermalFinding: string | null
  rootCause: string
  severity: "Critical" | "High" | "Medium" | "Low" | "Not Available"
  severityReasoning: string
  recommendedActions: string[]
  inspectionPhotoRefs: string[]
  imageIds: string[]
  hasStructuralIssue: boolean
  images?: ExtractedImage[]
}

export interface PrioritizedAction {
  priority: "Critical" | "High" | "Medium" | "Low"
  areaName: string
  action: string
}

export interface DDRReport {
  propertyDetails: PropertyDetails
  propertyIssueSummary: string
  areaWiseObservations: AreaObservation[]
  overallRootCause: string
  prioritizedActions: PrioritizedAction[]
  additionalNotes: string
  missingInformation: string[]
  conflictsDetected: string[]
  structuralWarningRequired: boolean
  generatedAt: string
}

export interface DDRState {
  inspectionFile: File | null
  thermalFile: File | null
  extractedData: { inspection: RawExtracted; thermal: RawExtracted } | null
  ddrReport: DDRReport | null
  status: "idle" | "extracting" | "analyzing" | "done" | "error"
  error: string | null
}