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

export type MapWordBox = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  confidence?: number;
};

export type MapTextItem = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  confidence?: number;
  words?: readonly MapWordBox[];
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
  marker?: string;
  ordered?: boolean;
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
 *
 * Corpus inspection showed native LiteParse items are usually whole lines.
 * OCR items are often words or short phrases on the same baseline. Table
 * cells can also split one source line across items, including a wrapped
 * fragment such as "Ratin" then "g".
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
  extraMetadata?: FormatMetadata,
): SourceLocation | undefined {
  const location = baseLocation(page);
  if (indices.length > 0) {
    location.elementIndex = indices[0];
  }
  location.characterOffsets = { start: 0, end: text.length };
  const formatMetadata: FormatMetadata = {
    ...(provenanceMetadata(items) ?? {}),
    ...(extraMetadata ?? {}),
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

function listMetadata(block: MapLayoutBlock): FormatMetadata | undefined {
  if (block.kind !== "list_item") {
    return undefined;
  }
  const metadata: FormatMetadata = {};
  if (block.marker !== undefined && block.marker.length > 0 && block.marker === block.marker.trim()) {
    metadata.listMarker = block.marker;
  }
  if (typeof block.ordered === "boolean") {
    metadata.listOrdered = block.ordered;
  }
  return Object.keys(metadata).length > 0 ? metadata : undefined;
}

function mapTextElement(
  page: MapPage,
  type: "paragraph" | "heading",
  indices: readonly number[],
  bbox: MapRect | undefined,
  level?: number,
  extraMetadata?: FormatMetadata,
): DocumentElement | undefined {
  const items = resolveItems(page, indices);
  if (items.length === 0) {
    return undefined;
  }
  const text = joinTextItems(items);
  const sourceLocation = textLocation(page, items, text, bbox, indices, extraMetadata);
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

function rectCenter(rect: MapRect): { x: number; y: number } {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

function containsPoint(rect: MapRect, x: number, y: number): boolean {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

function wordBelongsToCell(word: MapWordBox, cellBbox: MapRect): boolean {
  const center = rectCenter(word);
  return containsPoint(cellBbox, center.x, center.y);
}

function wordAsItem(word: MapWordBox, parent: MapTextItem): MapTextItem {
  return {
    text: word.text,
    x: word.x,
    y: word.y,
    width: word.width,
    height: word.height,
    ...(typeof word.confidence === "number"
      ? { confidence: word.confidence }
      : typeof parent.confidence === "number"
        ? { confidence: parent.confidence }
        : {}),
  };
}

type CellTextResolution = {
  text: string;
  items: MapTextItem[];
  unresolvedSharedItem: boolean;
};

/**
 * Reconstruct cell wording from text items.
 * An item used by only one cell keeps its original text. An item shared by
 * several cells is split with word boxes and the cell bounding box. LiteParse
 * cell text is not used: on this corpus it rewrote wrapped fragments such as
 * "Ratin" / "g" into "Ratin g".
 */
function resolveCellText(
  page: MapPage,
  cell: MapLayoutCell,
  sharedIndices: ReadonlySet<number>,
): CellTextResolution {
  const fragments: MapTextItem[] = [];
  const sourceItems: MapTextItem[] = [];
  let unresolvedSharedItem = false;

  for (const index of cell.textItemIndices) {
    const item = page.textItems[index];
    if (item === undefined) {
      continue;
    }
    sourceItems.push(item);
    if (!sharedIndices.has(index)) {
      fragments.push(item);
      continue;
    }
    const words = item.words ?? [];
    if (cell.bbox === undefined || words.length === 0) {
      unresolvedSharedItem = true;
      continue;
    }
    for (const word of words) {
      if (wordBelongsToCell(word, cell.bbox)) {
        fragments.push(wordAsItem(word, item));
      }
    }
  }

  return {
    text: joinTextItems(fragments),
    items: sourceItems,
    unresolvedSharedItem,
  };
}

function mapCell(page: MapPage, cell: MapLayoutCell, sharedIndices: ReadonlySet<number>): {
  cell: TableCell;
  unresolvedSharedItem: boolean;
} {
  const resolved = resolveCellText(page, cell, sharedIndices);
  const sourceLocation = textLocation(
    page,
    resolved.items,
    resolved.text,
    cell.bbox,
    cell.textItemIndices,
  );
  return {
    cell: {
      text: resolved.text,
      columnSpan: positiveSpan(cell.colspan),
      rowSpan: positiveSpan(cell.rowspan),
      ...(sourceLocation === undefined ? {} : { sourceLocation }),
    },
    unresolvedSharedItem: resolved.unresolvedSharedItem,
  };
}

function collectSharedItemIndices(page: MapPage, blocks: readonly MapLayoutBlock[]): Set<number> {
  const counts = new Map<number, number>();
  const visit = (indices: readonly number[]): void => {
    for (const index of indices) {
      counts.set(index, (counts.get(index) ?? 0) + 1);
    }
  };
  for (const block of blocks) {
    if (!TABLE_KINDS.has(block.kind)) {
      continue;
    }
    for (const cell of block.header ?? []) {
      visit(cell.textItemIndices);
    }
    for (const row of block.rows ?? []) {
      for (const cell of row) {
        visit(cell.textItemIndices);
      }
    }
  }
  return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([index]) => index));
}

function mapTable(
  page: MapPage,
  block: MapLayoutBlock,
  sharedIndices: ReadonlySet<number>,
): { element: DocumentElement | undefined; unresolvedSharedItem: boolean } {
  const rows: TableRow[] = [];
  let unresolvedSharedItem = false;

  const mapRow = (cells: readonly MapLayoutCell[]): TableRow | undefined => {
    if (cells.length === 0) {
      return undefined;
    }
    const mappedCells = cells.map((cell) => {
      const mapped = mapCell(page, cell, sharedIndices);
      if (mapped.unresolvedSharedItem) {
        unresolvedSharedItem = true;
      }
      return mapped.cell;
    });
    return { cells: mappedCells };
  };

  if ((block.header?.length ?? 0) > 0) {
    const header = mapRow(block.header ?? []);
    if (header !== undefined) {
      rows.push(header);
    }
  }
  for (const row of block.rows ?? []) {
    const mapped = mapRow(row);
    if (mapped !== undefined) {
      rows.push(mapped);
    }
  }
  if (rows.length === 0) {
    return { element: undefined, unresolvedSharedItem };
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
    element: {
      type: "table",
      rows,
      ...(withDefinedFields(location) === undefined ? {} : { sourceLocation: location }),
    },
    unresolvedSharedItem,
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

type IndexedItem = {
  index: number;
  item: MapTextItem;
};

function compareIndexedItems(left: IndexedItem, right: IndexedItem): number {
  if (left.item.y !== right.item.y) {
    return left.item.y - right.item.y;
  }
  if (left.item.x !== right.item.x) {
    return left.item.x - right.item.x;
  }
  return left.index - right.index;
}

function visualLineGroups(page: MapPage, indices: readonly number[]): number[][] {
  const indexed = indices
    .map((index) => {
      const item = page.textItems[index];
      return item === undefined ? undefined : { index, item };
    })
    .filter((entry): entry is IndexedItem => entry !== undefined)
    .sort(compareIndexedItems);

  const lines: IndexedItem[][] = [];
  for (const entry of indexed) {
    const line = lines.find((candidate) => {
      const first = candidate[0];
      return first !== undefined && itemsShareLine(first.item, entry.item);
    });
    if (line === undefined) {
      lines.push([entry]);
    } else {
      line.push(entry);
    }
  }

  return lines.map((line) =>
    [...line]
      .sort((left, right) => {
        if (left.item.x !== right.item.x) {
          return left.item.x - right.item.x;
        }
        return left.index - right.index;
      })
      .map((entry) => entry.index),
  );
}

function lineParagraphs(page: MapPage, indices: readonly number[]): DocumentElement[] {
  const elements: DocumentElement[] = [];
  for (const line of visualLineGroups(page, indices)) {
    const element = mapTextElement(page, "paragraph", line, undefined);
    if (element !== undefined) {
      elements.push(element);
    }
  }
  return elements;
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

function mapClassifiedBlock(
  page: MapPage,
  block: MapLayoutBlock,
  sharedIndices: ReadonlySet<number>,
): { element: DocumentElement | undefined; unresolvedSharedItem: boolean } {
  if (block.kind === "heading") {
    return {
      element: mapTextElement(page, "heading", block.textItemIndices, block.bbox, block.level),
      unresolvedSharedItem: false,
    };
  }
  if (PARAGRAPH_KINDS.has(block.kind)) {
    return {
      element: mapTextElement(
        page,
        "paragraph",
        block.textItemIndices,
        block.bbox,
        undefined,
        listMetadata(block),
      ),
      unresolvedSharedItem: false,
    };
  }
  if (TABLE_KINDS.has(block.kind)) {
    const table = mapTable(page, block, sharedIndices);
    if (table.element !== undefined) {
      return table;
    }
    return {
      element: mapTextElement(page, "paragraph", block.textItemIndices, block.bbox),
      unresolvedSharedItem: table.unresolvedSharedItem,
    };
  }
  if (block.kind === "figure" && block.textItemIndices.length > 0) {
    return {
      element: mapTextElement(page, "paragraph", block.textItemIndices, block.bbox),
      unresolvedSharedItem: false,
    };
  }
  return { element: undefined, unresolvedSharedItem: false };
}

function mergeLeftoversIntoBlocks(
  page: MapPage,
  blocks: readonly MapLayoutBlock[],
  referenced: Set<number>,
  sharedIndices: ReadonlySet<number>,
): { elements: DocumentElement[]; unresolvedSharedItem: boolean } {
  const mappedBlocks = blocks.map((block) => {
    const mapped = mapClassifiedBlock(page, block, sharedIndices);
    return {
      bbox: blockBbox(page, block),
      element: mapped.element,
      unresolvedSharedItem: mapped.unresolvedSharedItem,
    };
  });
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
  let unresolvedSharedItem = false;
  for (let index = 0; index < mappedBlocks.length; index += 1) {
    for (const leftover of slots[index] ?? []) {
      elements.push(leftover.element);
    }
    const mapped = mappedBlocks[index];
    if (mapped?.unresolvedSharedItem === true) {
      unresolvedSharedItem = true;
    }
    if (mapped?.element !== undefined) {
      elements.push(mapped.element);
    }
  }
  for (const leftover of slots[mappedBlocks.length] ?? []) {
    elements.push(leftover.element);
  }
  return { elements, unresolvedSharedItem };
}

function pageHasOcr(page: MapPage): boolean {
  return page.textItems.some(isOcrItem);
}

function pageWarning(page: MapPage, code: string, message: string): ExtractionMessage {
  const location = withDefinedFields(baseLocation(page));
  return {
    code,
    message,
    ...(location === undefined ? {} : { sourceLocation: location }),
  };
}

function unreferencedIndices(page: MapPage, referenced: ReadonlySet<number>): number[] {
  const indices: number[] = [];
  for (let index = 0; index < page.textItems.length; index += 1) {
    if (!referenced.has(index) && page.textItems[index] !== undefined) {
      indices.push(index);
    }
  }
  return indices;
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
  const sharedIndices = collectSharedItemIndices(page, blocks);

  if (blocks.length === 0) {
    const indices = page.textItems.map((_, index) => index);
    elements.push(...lineParagraphs(page, indices));
    markReferenced(referenced, indices);
    if (page.textItems.length > 0) {
      warnings.push(
        pageWarning(
          page,
          "block_structure_unavailable",
          "Block-level structure was unavailable, so text items were grouped into visual lines.",
        ),
      );
    }
  } else {
    for (const block of blocks) {
      collectReferenced(block, referenced);
    }
    const leftover = unreferencedIndices(page, referenced);
    const merged = mergeLeftoversIntoBlocks(page, blocks, referenced, sharedIndices);
    elements.push(...merged.elements);
    if (leftover.length > 0) {
      warnings.push(
        pageWarning(
          page,
          "unreferenced_text_items",
          "Some text items were not referenced by layout blocks and were emitted by structural fallback.",
        ),
      );
    }
    if (merged.unresolvedSharedItem) {
      warnings.push(
        pageWarning(
          page,
          "shared_text_item_unresolved",
          "A text item was referenced by more than one table cell and could not be split from word boxes.",
        ),
      );
    }
  }

  if (pageHasOcr(page)) {
    warnings.push(pageWarning(page, "ocr_derived_text", "This page contains OCR-derived text."));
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
