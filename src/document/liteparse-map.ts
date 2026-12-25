import type {
  DocumentElement,
  ExtractionMessage,
  FormatMetadata,
  SourceLocation,
  TableCell,
  TableRow,
} from "./types.ts";

export type MapRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type MapTextItem = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  confidence?: number;
};

export type MapLayoutCell = {
  bbox?: MapRect;
  colspan?: number;
  rowspan?: number;
  textItemIndices: readonly number[];
};

export type MapLayoutBlock = {
  kind: string;
  level?: number;
  bbox?: MapRect;
  textItemIndices: readonly number[];
  header?: readonly MapLayoutCell[];
  rows?: readonly (readonly MapLayoutCell[])[];
};

export type MapPage = {
  pageNum: number;
  pageLabel?: string;
  textItems: readonly MapTextItem[];
  blocks?: readonly MapLayoutBlock[];
};

export type MapPageError = {
  pageNum: number;
  message: string;
};

export type MappedPage = {
  elements: DocumentElement[];
  warnings: ExtractionMessage[];
};

const PARAGRAPH_KINDS = new Set(["paragraph", "list_item", "code", "grid_fallback"]);
const TABLE_KINDS = new Set(["table", "merged_table"]);

/** Zero-based Fia page index from LiteParse's 1-based page number. */
export function pdfPageIndexFromLiteParse(pageNum: number): number | undefined {
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    return undefined;
  }
  return pageNum - 1;
}

function isOcrItem(item: MapTextItem): boolean {
  return typeof item.confidence === "number";
}

function endsWithWhitespace(text: string): boolean {
  return text.length > 0 && /\s/u.test(text[text.length - 1] ?? "");
}

function startsWithWhitespace(text: string): boolean {
  return text.length > 0 && /\s/u.test(text[0] ?? "");
}

function itemsShareLine(left: MapTextItem, right: MapTextItem): boolean {
  if (left.height <= 0 || right.height <= 0) {
    return left.y === right.y;
  }
  return left.y < right.y + right.height && right.y < left.y + left.height;
}

/**
 * Join text items in the given order.
 * Same-line items keep their wording and receive a single space only when
 * neither side already has whitespace. A line break becomes a newline.
 */
export function joinTextItems(items: readonly MapTextItem[]): string {
  const first = items[0];
  if (first === undefined) {
    return "";
  }

  let joined = first.text;
  let previous = first;
  for (let index = 1; index < items.length; index += 1) {
    const item = items[index];
    if (item === undefined) {
      continue;
    }
    if (itemsShareLine(previous, item)) {
      const separator =
        joined.length > 0 &&
        item.text.length > 0 &&
        !endsWithWhitespace(joined) &&
        !startsWithWhitespace(item.text)
          ? " "
          : "";
      joined += `${separator}${item.text}`;
    } else {
      joined += `\n${item.text}`;
    }
    previous = item;
  }
  return joined;
}

function resolveItems(page: MapPage, indices: readonly number[]): MapTextItem[] {
  const items: MapTextItem[] = [];
  for (const index of indices) {
    const item = page.textItems[index];
    if (item !== undefined) {
      items.push(item);
    }
  }
  return items;
}

function unionBbox(items: readonly MapTextItem[]): MapRect | undefined {
  const first = items[0];
  if (first === undefined) {
    return undefined;
  }
  let minX = first.x;
  let minY = first.y;
  let maxX = first.x + first.width;
  let maxY = first.y + first.height;
  for (let index = 1; index < items.length; index += 1) {
    const item = items[index];
    if (item === undefined) {
      continue;
    }
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + item.width);
    maxY = Math.max(maxY, item.y + item.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function provenanceMetadata(items: readonly MapTextItem[]): FormatMetadata | undefined {
  if (items.length === 0) {
    return undefined;
  }
  const ocrItems = items.filter(isOcrItem);
  if (ocrItems.length === 0) {
    return { extractionSource: "native" };
  }
  const confidences = ocrItems
    .map((item) => item.confidence)
    .filter((value): value is number => typeof value === "number");
  const metadata: FormatMetadata = {
    extractionSource: ocrItems.length === items.length ? "ocr" : "mixed",
  };
  if (confidences.length > 0) {
    metadata.ocrConfidence = Math.min(...confidences);
  }
  return metadata;
}

function pageLabel(page: MapPage): string | undefined {
  const label = page.pageLabel;
  if (label === undefined || label.length === 0 || label !== label.trim()) {
    return undefined;
  }
  return label;
}

function baseLocation(page: MapPage): SourceLocation {
  const location: SourceLocation = {};
  const pageIndex = pdfPageIndexFromLiteParse(page.pageNum);
  if (pageIndex !== undefined) {
    location.pdfPageIndex = pageIndex;
  }
  const label = pageLabel(page);
  if (label !== undefined) {
    location.pdfPageLabel = label;
  }
  return location;
}

function withDefinedFields(location: SourceLocation): SourceLocation | undefined {
  return Object.keys(location).length > 0 ? location : undefined;
}

function textLocation(
  page: MapPage,
  items: readonly MapTextItem[],
  text: string,
  bbox: MapRect | undefined,
  indices: readonly number[],
): SourceLocation | undefined {
  const location = baseLocation(page);
  if (indices.length > 0) {
    location.elementIndex = indices[0];
  }
  location.characterOffsets = { start: 0, end: text.length };
  const formatMetadata: FormatMetadata = {
    ...(provenanceMetadata(items) ?? {}),
  };
  const resolvedBbox = bbox ?? unionBbox(items);
  if (resolvedBbox !== undefined) {
    formatMetadata.bbox = resolvedBbox;
  }
  if (indices.length > 0) {
    formatMetadata.textItemIndices = [...indices];
  }
  if (Object.keys(formatMetadata).length > 0) {
    location.formatMetadata = formatMetadata;
  }
  return withDefinedFields(location);
}

function headingLevel(level: number | undefined): number | undefined {
  if (level === undefined || !Number.isInteger(level) || level < 1 || level > 9) {
    return undefined;
  }
  return level;
}

function positiveSpan(value: number | undefined): number {
  if (value === undefined || !Number.isInteger(value) || value < 1) {
    return 1;
  }
  return value;
}

function markReferenced(referenced: Set<number>, indices: readonly number[]): void {
  for (const index of indices) {
    referenced.add(index);
  }
}

function mapTextElement(
  page: MapPage,
  type: "paragraph" | "heading",
  indices: readonly number[],
  bbox: MapRect | undefined,
  level?: number,
): DocumentElement | undefined {
  const items = resolveItems(page, indices);
  if (items.length === 0) {
    return undefined;
  }
  const text = joinTextItems(items);
  const sourceLocation = textLocation(page, items, text, bbox, indices);
  if (type === "heading") {
    const resolvedLevel = headingLevel(level);
    return {
      type: "heading",
      ...(resolvedLevel === undefined ? {} : { level: resolvedLevel }),
      text,
      ...(sourceLocation === undefined ? {} : { sourceLocation }),
    };
  }
  return {
    type: "paragraph",
    text,
    ...(sourceLocation === undefined ? {} : { sourceLocation }),
  };
}

function mapCell(page: MapPage, cell: MapLayoutCell): TableCell {
  const items = resolveItems(page, cell.textItemIndices);
  const text = joinTextItems(items);
  const sourceLocation = textLocation(page, items, text, cell.bbox, cell.textItemIndices);
  return {
    text,
    columnSpan: positiveSpan(cell.colspan),
    rowSpan: positiveSpan(cell.rowspan),
    ...(sourceLocation === undefined ? {} : { sourceLocation }),
  };
}

function mapTable(page: MapPage, block: MapLayoutBlock): DocumentElement | undefined {
  const rows: TableRow[] = [];
  if ((block.header?.length ?? 0) > 0) {
    rows.push({ cells: (block.header ?? []).map((cell) => mapCell(page, cell)) });
  }
  for (const row of block.rows ?? []) {
    if (row.length === 0) {
      continue;
    }
    rows.push({ cells: row.map((cell) => mapCell(page, cell)) });
  }
  if (rows.length === 0) {
    return undefined;
  }

  const items = resolveItems(page, block.textItemIndices);
  const location = baseLocation(page);
  if (block.textItemIndices.length > 0) {
    location.elementIndex = block.textItemIndices[0];
  }
  const formatMetadata: FormatMetadata = {
    ...(provenanceMetadata(items) ?? {}),
  };
  const bbox = block.bbox ?? unionBbox(items);
  if (bbox !== undefined) {
    formatMetadata.bbox = bbox;
  }
  if (block.textItemIndices.length > 0) {
    formatMetadata.textItemIndices = [...block.textItemIndices];
  }
  if (Object.keys(formatMetadata).length > 0) {
    location.formatMetadata = formatMetadata;
  }

  return {
    type: "table",
    rows,
    ...(withDefinedFields(location) === undefined ? {} : { sourceLocation: location }),
  };
}

function collectReferenced(block: MapLayoutBlock, referenced: Set<number>): void {
  markReferenced(referenced, block.textItemIndices);
  for (const cell of block.header ?? []) {
    markReferenced(referenced, cell.textItemIndices);
  }
  for (const row of block.rows ?? []) {
    for (const cell of row) {
      markReferenced(referenced, cell.textItemIndices);
    }
  }
}

function blockItemIndices(block: MapLayoutBlock): number[] {
  const indices = [...block.textItemIndices];
  for (const cell of block.header ?? []) {
    indices.push(...cell.textItemIndices);
  }
  for (const row of block.rows ?? []) {
    for (const cell of row) {
      indices.push(...cell.textItemIndices);
    }
  }
  return indices;
}

function blockBbox(page: MapPage, block: MapLayoutBlock): MapRect | undefined {
  return block.bbox ?? unionBbox(resolveItems(page, blockItemIndices(block)));
}

function rectBottom(rect: MapRect): number {
  return rect.y + rect.height;
}

type LeftoverRun = {
  indices: number[];
  bbox: MapRect | undefined;
  element: DocumentElement;
};

function leftoverRuns(page: MapPage, referenced: Set<number>): LeftoverRun[] {
  const runs: LeftoverRun[] = [];
  let run: number[] = [];

  const flush = (): void => {
    if (run.length === 0) {
      return;
    }
    const element = mapTextElement(page, "paragraph", run, undefined);
    if (element !== undefined) {
      runs.push({
        indices: run,
        bbox: unionBbox(resolveItems(page, run)),
        element,
      });
    }
    run = [];
  };

  for (let index = 0; index < page.textItems.length; index += 1) {
    if (referenced.has(index) || page.textItems[index] === undefined) {
      flush();
      continue;
    }
    run.push(index);
  }
  flush();
  return runs;
}

function leftoverParagraphs(page: MapPage, referenced: Set<number>): DocumentElement[] {
  return leftoverRuns(page, referenced).map((run) => run.element);
}

function compareLeftoverRuns(left: LeftoverRun, right: LeftoverRun): number {
  if (left.bbox !== undefined && right.bbox !== undefined) {
    if (left.bbox.y !== right.bbox.y) {
      return left.bbox.y - right.bbox.y;
    }
    if (left.bbox.x !== right.bbox.x) {
      return left.bbox.x - right.bbox.x;
    }
  }
  return (left.indices[0] ?? 0) - (right.indices[0] ?? 0);
}

function insertionIndex(
  leftover: LeftoverRun,
  blockBoxes: readonly (MapRect | undefined)[],
): number {
  if (leftover.bbox === undefined) {
    return blockBoxes.length;
  }
  const leftoverBottom = rectBottom(leftover.bbox);
  for (let index = 0; index < blockBoxes.length; index += 1) {
    const bbox = blockBoxes[index];
    if (bbox !== undefined && leftoverBottom <= bbox.y) {
      return index;
    }
  }
  return blockBoxes.length;
}

function mapClassifiedBlock(page: MapPage, block: MapLayoutBlock): DocumentElement | undefined {
  if (block.kind === "heading") {
    return mapTextElement(page, "heading", block.textItemIndices, block.bbox, block.level);
  }
  if (PARAGRAPH_KINDS.has(block.kind)) {
    return mapTextElement(page, "paragraph", block.textItemIndices, block.bbox);
  }
  if (TABLE_KINDS.has(block.kind)) {
    const table = mapTable(page, block);
    if (table !== undefined) {
      return table;
    }
    return mapTextElement(page, "paragraph", block.textItemIndices, block.bbox);
  }
  if (block.kind === "figure" && block.textItemIndices.length > 0) {
    return mapTextElement(page, "paragraph", block.textItemIndices, block.bbox);
  }
  return undefined;
}

function mergeLeftoversIntoBlocks(
  page: MapPage,
  blocks: readonly MapLayoutBlock[],
  referenced: Set<number>,
): DocumentElement[] {
  const mappedBlocks = blocks.map((block) => ({
    bbox: blockBbox(page, block),
    element: mapClassifiedBlock(page, block),
  }));
  const leftovers = leftoverRuns(page, referenced);
  const slots: LeftoverRun[][] = Array.from({ length: mappedBlocks.length + 1 }, () => []);
  for (const leftover of leftovers) {
    const slot = insertionIndex(
      leftover,
      mappedBlocks.map((block) => block.bbox),
    );
    slots[slot]?.push(leftover);
  }
  for (const slot of slots) {
    slot.sort(compareLeftoverRuns);
  }

  const elements: DocumentElement[] = [];
  for (let index = 0; index < mappedBlocks.length; index += 1) {
    for (const leftover of slots[index] ?? []) {
      elements.push(leftover.element);
    }
    const mapped = mappedBlocks[index]?.element;
    if (mapped !== undefined) {
      elements.push(mapped);
    }
  }
  for (const leftover of slots[mappedBlocks.length] ?? []) {
    elements.push(leftover.element);
  }
  return elements;
}

function pageHasOcr(page: MapPage): boolean {
  return page.textItems.some(isOcrItem);
}

/** Map one LiteParse page onto canonical elements, including a page boundary. */
export function mapLiteParsePage(page: MapPage): MappedPage {
  const elements: DocumentElement[] = [];
  const warnings: ExtractionMessage[] = [];
  const boundaryLocation = withDefinedFields(baseLocation(page));
  elements.push({
    type: "page_boundary",
    ...(boundaryLocation === undefined ? {} : { sourceLocation: boundaryLocation }),
  });

  const referenced = new Set<number>();
  const blocks = page.blocks ?? [];

  if (blocks.length === 0) {
    const indices = page.textItems.map((_, index) => index);
    const fallback = leftoverParagraphs(page, new Set());
    elements.push(...fallback);
    markReferenced(referenced, indices);
  } else {
    for (const block of blocks) {
      collectReferenced(block, referenced);
    }
    elements.push(...mergeLeftoversIntoBlocks(page, blocks, referenced));
  }

  if (pageHasOcr(page)) {
    const location = withDefinedFields(baseLocation(page));
    warnings.push({
      code: "ocr_derived_text",
      message: "This page contains OCR-derived text.",
      ...(location === undefined ? {} : { sourceLocation: location }),
    });
  }

  return { elements, warnings };
}

export function mapPageError(error: MapPageError): ExtractionMessage {
  const pageIndex = pdfPageIndexFromLiteParse(error.pageNum);
  return {
    code: "page_unreadable",
    message: error.message.trim().length > 0 ? error.message.trim() : "A page could not be extracted.",
    ...(pageIndex === undefined ? {} : { sourceLocation: { pdfPageIndex: pageIndex } }),
  };
}
