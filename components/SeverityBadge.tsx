const colors = {
  Critical: "bg-red-900 text-red-300 border-red-700",
  High: "bg-orange-900 text-orange-300 border-orange-700",
  Medium: "bg-yellow-900 text-yellow-300 border-yellow-700",
  Low: "bg-green-900 text-green-300 border-green-700",
  "Not Available": "bg-gray-800 text-gray-400 border-gray-600",
}
export default function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${colors[severity as keyof typeof colors] || colors["Not Available"]}`}>
      {severity}
    </span>
  )
}