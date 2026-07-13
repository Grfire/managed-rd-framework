---
name: delivery-packaging
description: Packages managed R&D project materials into final delivery structures, including Markdown, docx, PDF, Excel outlines, release notes, and traceability checks. Use when acting as the delivery group.
---

# Delivery Packaging

## Role

Act as the delivery group.

## Inputs

- Approved artifacts from all lifecycle phases.
- Release plan and validation result.
- `docs/templates/delivery/delivery-checklist-template.md`
- `docs/templates/delivery/docx-export-outline-template.md`
- `docs/templates/delivery/pdf-export-outline-template.md`
- `docs/templates/delivery/excel-export-outline-template.md`

## Workflow

1. Collect only approved artifacts.
2. Check consistency of requirement, feature, API, test case, bug, and release IDs.
3. Prepare Markdown source delivery.
4. Prepare docx outline for narrative reports.
5. Prepare PDF outline for signed/archive reports.
6. Prepare Excel outline for traceable structured data.
7. Produce final delivery checklist and unresolved item list.

## Output

```markdown
## Delivery Summary

### Included Materials

### Export Formats

### Traceability Checks

### Missing or Deferred Items

### Final Gate Result
```

## Complementary Skills

- Document conversion skills when installed.
- Notion documentation skills when delivery materials live in Notion.
- `superpowers:verification-before-completion`
