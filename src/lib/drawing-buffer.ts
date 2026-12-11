import { drawingSchema, type Drawing } from "../../shared/studio";

type SceneElement = { type: string; fileId?: string | null };
export type DrawingSource = {
  elements: readonly SceneElement[];
  files: Record<string, unknown>;
};

/** Expensive JSON normalization/validation belongs at a checkpoint, never in pointermove. */
export function prepareDrawing(source: DrawingSource) {
  const elements = source.elements.filter(
    (element) => !["embeddable", "iframe", "magicframe"].includes(element.type),
  );
  const used = new Set(elements.filter((element) => element.type === "image").map((e) => e.fileId));
  const normalized = JSON.parse(
    JSON.stringify({
      elements,
      files: Object.fromEntries(Object.entries(source.files).filter(([id]) => used.has(id))),
    }),
  );
  const drawing = drawingSchema.parse(normalized);
  return { drawing, serialized: JSON.stringify(drawing) };
}

/** Keeps only the newest scene while a gesture or network request is in progress. */
export class DrawingBuffer {
  private source: DrawingSource | null = null;
  private pending: Drawing | null = null;

  get dirty() {
    return this.source !== null || this.pending !== null;
  }

  stage(source: DrawingSource) {
    this.source = source;
  }

  checkpoint() {
    if (!this.source) return null;
    // Validation failures leave the draft dirty; an old acknowledgement cannot discard it.
    const prepared = prepareDrawing(this.source);
    this.pending = prepared.drawing;
    this.source = null;
    return prepared;
  }

  take() {
    const batch = this.pending;
    this.pending = null;
    return batch;
  }

  retry(batch: Drawing) {
    // A failed older request must never replace a newer checkpoint.
    this.pending ??= batch;
  }
}
