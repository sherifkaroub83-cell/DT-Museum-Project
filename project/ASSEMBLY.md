# Assembly method

How the documents build on each other, and how they become the final report and the presentation.

## The logic

```mermaid
flowchart LR
  A["Case brief"] --> B["Phase 1<br/>Problems and causes"]
  S["Survey and<br/>benchmarks"] --> B
  B --> C["2.1 Objectives"]
  C --> D["2.2 Initiatives"]
  D --> E["2.2a Requirements"]
  E --> F["2.3 Products"]
  F --> G["2.4 Architecture"]
  G --> P["2.6 Prototype"]
  D --> H["3.1 Roadmap"]
  F --> I["3.2 Budget model"]
  M["3.5 Marketing"] --> I
  H --> I
  I --> J["3.3 Risks, 3.4 KPIs"]
  J --> K["4.1 Report"]
  P --> K
  K --> L["4.2 Presentation"]
```

One rule holds it together: **each document answers a question that the one before it leaves open.**

## Where each part of the final report comes from

| Report section | Built from |
|---|---|
| 1. Objectives and scope | Case brief, 0.4 |
| 2.1 Stakeholders | 1.1 |
| 2.2 Root causes, and Appendix E | 1.2 |
| 2.3 SWOT | 1.4 |
| 2.4 Digital maturity | 1.3 |
| 2.5 and 2.6 Young visitors | 1.6, 1.6a and the survey |
| 2.7 Collection | 1.7 |
| 2.8 Other museums | 1.5 |
| 3.1 Objectives | 2.1 |
| 3.2 Initiatives | 2.2 |
| 3.3 Requirements | 2.2a |
| 3.4 Technology, and Appendix A | 2.3 |
| 3.5 Architecture | 2.4 |
| 3.6 and 3.7 Automation and prototype | 2.6 |
| 3.8 Collection management | 1.7, 2.2, 3.6 |
| 3.9 Change management | 2.5 |
| 4.1 to 4.3 Roadmap, gates and infrastructure | 3.1 |
| 4.4 to 4.6 Budget, business case and ROI | 3.2 (report and Excel model) |
| 4.7 Marketing | 3.5 |
| 4.8 Content | 3.6 |
| 5.1 and 5.2 Risks, and Appendix B | 3.3 |
| 5.3 and 5.4 Measures | 3.4 |
| 6. Recommendations | All documents |
| 7. Project authorization | 0.4 |

## If you change this, also check that

| Change | Check |
|---|---|
| A price, or any input in the Excel model | 3.2 report, 3.1, 3.3, 4.1 (4.4 to 4.6), slides 14 and 15 |
| The youth target (26.5% plan, 25% minimum, 30% ambition) | 0.4, 2.1, 3.1, 3.2, 3.4, 3.5, 4.1, slides |
| A requirement in 2.2a | 2.3 scores, 4.1 (3.3, 3.4 and Appendix A), slide 10 |
| A product choice | 2.3, 2.4, 3.2, 3.3, 4.1, slide 10 |
| A date or a gate | 0.4, 3.1, 3.4, 4.1 (4.1 and 4.2), slides |
| New survey answers | 1.6, 3.5, 4.1 (2.6) |
| The evening events | 2.2, 3.2, 3.5, 4.1 (4.6 and 4.7), slides 13, 15 and 19 |

## Assembly order

1. Change the source document first, never only the report.
2. For money, change the **Inputs** sheet of the model. Check that the **Checks** on the cover still say OK, then copy the new results to 3.2.
3. Update 4.1 from the source documents.
4. Update 4.2 from 4.1, both slides and speaker notes.
5. Save the PDFs.
6. Search all files for the old number.
7. Update the progress page.

## Master numbers

If a file disagrees with this table, check the source.

| Number | Value | Source |
|---|---|---|
| Budget | EGP 3,000,000, with a 15% reserve (450,000) | 2.2, 3.2 |
| Payments | 900,000 / 1,050,000 / 600,000 | 3.1 |
| Visitors under 30 | 20% today; 26.5% plan; 25% minimum; 30% ambition | 2.1, 3.5 |
| Online tickets | 0% to 40% by month 24 | 2.1 |
| Artwork records | 500 (month 6), 2,750 (month 12), 5,000 (month 18) | 1.7, 3.1 |
| ROI over five years | −82% in the plan | 3.2 |
| Cash after five years | −EGP 4.3 million in the plan | 3.2 |
| Yearly gap from year 3 | EGP 199,000, plus 268,000 if two evenings a month continue | 3.2 |
| Requirements | 68, of which 56 are must-haves | 2.2a |
