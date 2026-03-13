import { create } from "zustand"
import type { DDRState } from "../lib/types"

export const useDDRStore = create<DDRState & {
  setFiles: (i: File, t: File) => void
  setStatus: (s: DDRState["status"]) => void
  setReport: (r: any) => void
  setExtracted: (d: any) => void
  setError: (e: string) => void
}>((set) => ({
  inspectionFile: null, thermalFile: null,
  extractedData: null, ddrReport: null,
  status: "idle", error: null,
  setFiles: (i, t) => set({ inspectionFile: i, thermalFile: t }),
  setStatus: (status) => set({ status }),
  setReport: (ddrReport) => set({ ddrReport }),
  setExtracted: (extractedData) => set({ extractedData }),
  setError: (error) => set({ error, status: "error" }),
}))