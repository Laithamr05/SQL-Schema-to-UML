# Schema UML Builder

Paste SQL DDL (CREATE TABLE / ALTER TABLE) and get a UML-style relationship diagram.

## Getting started

```bash
npm install
npm run dev
```

## Current MVP features
- Parses CREATE TABLE statements with column constraints.
- Detects primary keys, unique constraints, and foreign keys.
- Renders a draggable diagram with multiplicity labels.

## Next ideas
- Better SQL parsing via a real grammar.
- Auto layout (Dagre / ELK).
- Export to SVG/PNG.
- Save and load layout JSON.
