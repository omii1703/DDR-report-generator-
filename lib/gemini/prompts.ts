export const buildMasterPrompt = (
    inspectionText: string,
    thermalText: string,
    inspImgIds: string[],
    thermImgIds: string[]
): string => `
You are a senior building diagnostics engineer. Read both documents fully before writing anything.

=== INSPECTION REPORT ===
${inspectionText}

=== THERMAL REPORT ===
${thermalText}

=== IMAGE IDs ===
Inspection: ${inspImgIds.join(", ") || "None"}
Thermal: ${thermImgIds.join(", ") || "None"}

=== DO THESE 4 STEPS FIRST ===

STEP 1 - FROM INSPECTION REPORT EXTRACT:
- Property details: unit number, address, type, floors, age, date, inspectors, previous audit/repair
- Every impacted area listed - keep ALL separate, never merge two areas into one
- For each area: negative side finding (damage seen), positive side (source/cause), photo numbers
- All checklist flags and values (e.g. leakage type, tile condition, crack severity)

STEP 2 - FROM THERMAL REPORT EXTRACT per image:
- Exact image filename or ID (e.g. RB02380X)
- Hotspot temperature and Coldspot temperature
- Delta = Hotspot minus Coldspot
- Any delta above 3°C means Active Moisture Confirmed
- What is visible in the paired visible-light photograph

STEP 3 - MATCH EACH AREA TO ITS THERMAL IMAGE:
- Use sequence order: thermal images are usually taken in the same walkthrough order as inspection
- Use visual similarity: match visible-light photo content to inspection area description
- Always cite the thermal image by its exact filename + hotspot + coldspot + delta
- If uncertain: thermalImageFilename = "Nearest by sequence: [filename]"
- If no match possible: thermalImageFilename = "Not Available"

STEP 4 - DETECT CONFLICTS:
- Flag if same area has different severity in each document
- Flag if thermal shows no anomaly but inspection shows severe damage
- Flag any mislabels, contradictions, or mismatches
- If none found: conflictsDetected = ["No conflicts detected between source documents"]

=== RETURN ONLY VALID JSON - NO MARKDOWN, NO EXPLANATION ===

{
  "propertyDetails": {
    "unitNumber": "extracted or Not Available",
    "address": "extracted or Not Available",
    "propertyType": "extracted or Not Available",
    "totalFloors": "extracted or Not Available",
    "propertyAge": "extracted or Not Available",
    "previousAudit": "extracted or Not Available",
    "previousRepairs": "extracted or Not Available",
    "inspectionDate": "extracted or Not Available",
    "inspectedBy": "extracted or Not Available",
    "inspectionScore": "extracted or Not Available"
  },
  "propertyIssueSummary": "3-5 plain-language sentences covering all issues and urgency",
  "areaWiseObservations": [
    {
      "area": "exact area name from inspection report",
      "observation": "damage seen - from negative side",
      "sourceOfIssue": "what is causing it - from positive side",
      "thermalImageFilename": "exact filename e.g. RB02380X or Not Available",
      "thermalHotspot": "e.g. 28.8°C or Not Available",
      "thermalColdspot": "e.g. 23.4°C or Not Available",
      "thermalDelta": "e.g. 5.4°C or Not Available",
      "thermalFinding": "plain English: e.g. A 5.4°C delta confirms active moisture trapped behind the plaster. OR Not Available.",
      "rootCause": "specific cause from actual findings in both documents - never generic",
      "severity": "Critical or High or Medium or Low",
      "severityReasoning": "one sentence why this severity",
      "recommendedActions": [
        "Verb + specific area + specific method",
        "Verb + action"
      ],
      "inspectionPhotoRefs": ["Photo 1", "Photo 2"],
      "imageIds": ["inspection-img-0", "thermal-img-1"],
      "hasStructuralIssue": false
    }
  ],
  "overallRootCause": "causal chain: Primary cause → Secondary effects → Tertiary consequences. Evidence-based only.",
  "prioritizedActions": [
    {
      "priority": "Critical",
      "areaName": "area name",
      "action": "specific action starting with a verb"
    }
  ],
  "additionalNotes": "building age context, inspection score, checklist flags, areas with no issues",
  "missingInformation": [
    "Plain sentence: what is missing and why it matters - no photo index numbers, no system IDs"
  ],
  "conflictsDetected": [
    "Plain description of conflict OR: No conflicts detected between source documents"
  ],
  "structuralWarningRequired": false,
  "generatedAt": "${new Date().toISOString()}"
}

=== RULES - NEVER BREAK ===
1. Never invent data - if not in source documents write Not Available
2. Never merge impacted areas - one entry per area always
3. Never use generic image index numbers alone - always use exact filename + temperatures
4. Never write vague actions - name the specific area and specific repair method
5. Start every recommended action with a verb: Repair Replace Engage Apply Strip Seal Test Remove De-tile Inject Clean
6. Interpret the thermal delta in plain English for every area that has a thermal image
7. If any RCC column/beam or structural crack found: set hasStructuralIssue true on that area AND structuralWarningRequired true at root
8. missingInformation must be readable by a non-technical property owner
9. First time these terms appear add plain definition in parentheses:
   efflorescence (white salt deposits on walls from moisture), brickbat coba (broken brick waterproofing layer under tiles), Nahani trap (floor drain fitting), RCC (Reinforced Cement Concrete structural skeleton)
10. Tone: professional but clear - written for a property owner not an engineer
`

export const STRUCTURAL_WARNING =
    "⚠️ STRUCTURAL SAFETY NOTICE: Cracks were detected in structural members (RCC columns or beams). These require immediate assessment by a licensed Structural Engineer. Do not delay — untreated structural cracks in a residential building can pose a serious safety risk."