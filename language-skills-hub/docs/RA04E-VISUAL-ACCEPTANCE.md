# RA04E independent render acceptance

Exact CI run 46366210016: all three jobs PASS. Certified source head fdb4aca18f06ea914c23b12a4ae87ef15f8f0161; generated assets head e9aeeec712d26793af6fbd70285b6228e2dee5e2. Artifact 15352218135 inspected directly.

- 96 PDFs, 258 A4 pages; no new page. 48 text-only PDFs identical to RA04D; 48 worksheets corrected.
- Geometry report: 44 worksheets with three vector rules, four ES/FR C1 worksheets with five rules; 20pt handwriting pitch, no split reflection area. All 48 final pages visually inspected in Poppler render. All 24 pages of the four extended C1 worksheets independently re-rendered with PyMuPDF and visually checked: no clipping, no out-of-page text bounding boxes, rules visible and distinct. These four each have six pages, unchanged. Existing first/last page balance remains imperfect (short A1/A2 final pages) but no introduced extra page or readability loss. Physical printer not tested.
- Targeted browser matrix passed for 16 gap variants in Chromium and WebKit and the print preview of all 24 variants/modes. No outstanding RA04E defect. This does not certify later C2 edits or production integration.
