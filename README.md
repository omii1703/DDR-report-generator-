# DDR Generator

## Setup
1. Clone repo
2. `npm install`
3. Copy `.env.local.example` to `.env.local` and add your `GEMINI_API_KEY`
4. `npm run dev` → open http://localhost:3000

## Usage
1. Upload Inspection PDF (left)
2. Upload Thermal PDF (right)
3. Click "Generate DDR Report"
4. Download .docx report

## Architecture
Upload → /api/extract (PyMuPDF-style extraction) → /api/generate (Gemini 1.5 Pro vision) 
→ /api/export (docx npm) → Preview + Download