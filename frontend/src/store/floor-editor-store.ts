import { create } from "zustand";

export type ElementType =
  | "DESK"
  | "CABIN"
  | "ACCESSIBLE_DESK"
  | "SHARED_TABLE"
  | "GROUP_POD"
  | "COMPUTER_LAB"
  | "CHAIR"
  | "WALL"
  | "DOOR"
  | "WINDOW"
  | "PARTITION"
  | "LOCKER"
  | "CHARGING_STATION"
  | "AC_UNIT"
  | "FAN"
  | "RECEPTION"
  | "AISLE"
  | "EXIT";

export type AlignMode = "left" | "center" | "right" | "top" | "middle" | "bottom";

export interface FloorElement {
  id: string;
  type: ElementType;
  label: string;
  zone?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  hasPower?: boolean;
  hasAc?: boolean;
}

interface EditorState {
  elements: FloorElement[];
  selectedIds: string[];
  gridSize: number;
  snapToGrid: boolean;
  zoom: number;
  history: FloorElement[][];
  future: FloorElement[][];
  setElements: (els: FloorElement[], pushHistory?: boolean) => void;
  addElement: (el: FloorElement) => void;
  updateElement: (id: string, patch: Partial<FloorElement>) => void;
  resizeSelected: (dw: number, dh: number) => void;
  rotateSelected: (deltaDeg: number) => void;
  nudgeSelected: (dx: number, dy: number) => void;
  alignSelected: (mode: AlignMode) => void;
  autoNumberSelected: (prefix: string, startNum: number) => void;
  duplicateSelected: () => void;
  removeSelected: () => void;
  selectElement: (id: string, multi?: boolean) => void;
  selectAll: () => void;
  clearSelection: () => void;
  bulkGenerateSeats: (prefix: string, rows: number, cols: number, startX: number, startY: number) => void;
  setGridSize: (size: number) => void;
  setZoom: (z: number) => void;
  toggleSnap: () => void;
  undo: () => void;
  redo: () => void;
}

export const useFloorEditorStore = create<EditorState>((set, get) => ({
  elements: [],
  selectedIds: [],
  gridSize: 20,
  snapToGrid: true,
  zoom: 1,
  history: [],
  future: [],

  setElements: (els, pushHistory = true) =>
    set((s) => ({
      elements: els,
      history: pushHistory ? [...s.history.slice(-30), s.elements] : s.history,
      future: pushHistory ? [] : s.future,
    })),

  addElement: (el) =>
    set((s) => ({
      history: [...s.history.slice(-30), s.elements],
      future: [],
      elements: [...s.elements, el],
      selectedIds: [el.id],
    })),

  updateElement: (id, patch) =>
    set((s) => ({
      history: [...s.history.slice(-30), s.elements],
      future: [],
      elements: s.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    })),

  resizeSelected: (dw, dh) =>
    set((s) => ({
      history: [...s.history.slice(-30), s.elements],
      future: [],
      elements: s.elements.map((e) =>
        s.selectedIds.includes(e.id)
          ? { ...e, width: Math.max(12, e.width + dw), height: Math.max(12, e.height + dh) }
          : e
      ),
    })),

  rotateSelected: (deltaDeg) =>
    set((s) => ({
      history: [...s.history.slice(-30), s.elements],
      future: [],
      elements: s.elements.map((e) =>
        s.selectedIds.includes(e.id) ? { ...e, rotation: (e.rotation + deltaDeg) % 360 } : e
      ),
    })),

  nudgeSelected: (dx, dy) =>
    set((s) => {
      if (s.selectedIds.length === 0) return s;
      return {
        history: [...s.history.slice(-30), s.elements],
        future: [],
        elements: s.elements.map((e) =>
          s.selectedIds.includes(e.id)
            ? { ...e, x: Math.max(0, e.x + dx), y: Math.max(0, e.y + dy) }
            : e
        ),
      };
    }),

  alignSelected: (mode) =>
    set((s) => {
      const sel = s.elements.filter((e) => s.selectedIds.includes(e.id));
      if (sel.length < 2) return s;
      const minX = Math.min(...sel.map((e) => e.x));
      const maxX = Math.max(...sel.map((e) => e.x + e.width));
      const minY = Math.min(...sel.map((e) => e.y));
      const maxY = Math.max(...sel.map((e) => e.y + e.height));
      const centerX = (minX + maxX) / 2;
      const middleY = (minY + maxY) / 2;

      return {
        history: [...s.history.slice(-30), s.elements],
        future: [],
        elements: s.elements.map((e) => {
          if (!s.selectedIds.includes(e.id)) return e;
          return switchAlign(e, mode, minX, maxX, minY, maxY, centerX, middleY);
        }),
      };
    }),

  autoNumberSelected: (prefix, startNum) =>
    set((s) => {
      if (s.selectedIds.length === 0) return s;
      let n = startNum;
      return {
        history: [...s.history.slice(-30), s.elements],
        future: [],
        elements: s.elements.map((e) =>
          s.selectedIds.includes(e.id)
            ? { ...e, label: `${prefix}-${String(n++).padStart(2, "0")}` }
            : e
        ),
      };
    }),

  duplicateSelected: () =>
    set((s) => {
      const copies = s.elements
        .filter((e) => s.selectedIds.includes(e.id))
        .map((e) => ({
          ...e,
          id: crypto.randomUUID(),
          label: `${e.label}-COPY`,
          x: e.x + 20,
          y: e.y + 20,
        }));
      if (copies.length === 0) return s;
      return {
        history: [...s.history.slice(-30), s.elements],
        future: [],
        elements: [...s.elements, ...copies],
        selectedIds: copies.map((c) => c.id),
      };
    }),

  removeSelected: () =>
    set((s) => ({
      history: [...s.history.slice(-30), s.elements],
      future: [],
      elements: s.elements.filter((e) => !s.selectedIds.includes(e.id)),
      selectedIds: [],
    })),

  selectElement: (id, multi = false) =>
    set((s) => ({
      selectedIds: multi
        ? s.selectedIds.includes(id)
          ? s.selectedIds.filter((x) => x !== id)
          : [...s.selectedIds, id]
        : [id],
    })),

  selectAll: () => set((s) => ({ selectedIds: s.elements.map((e) => e.id) })),
  clearSelection: () => set({ selectedIds: [] }),

  bulkGenerateSeats: (prefix, rows, cols, startX, startY) => {
    const { elements, history } = get();
    const generated: FloorElement[] = [];
    let num = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const code = `${prefix}-${String(num++).padStart(2, "0")}`;
        generated.push({
          id: crypto.randomUUID(),
          type: "DESK",
          label: code,
          zone: "Main Wing",
          x: startX + c * 80,
          y: startY + r * 80,
          width: 56,
          height: 48,
          rotation: 0,
          hasPower: true,
          hasAc: false,
        });
      }
    }
    set({
      history: [...history.slice(-30), elements],
      future: [],
      elements: [...elements, ...generated],
    });
  },

  setGridSize: (gridSize) => set({ gridSize: Math.max(10, Math.min(80, gridSize)) }),
  setZoom: (zoom) => set({ zoom: Math.max(0.4, Math.min(2.5, zoom)) }),
  toggleSnap: () => set((s) => ({ snapToGrid: !s.snapToGrid })),

  undo: () =>
    set((s) => {
      if (s.history.length === 0) return s;
      const prev = s.history[s.history.length - 1];
      return {
        elements: prev,
        history: s.history.slice(0, -1),
        future: [s.elements, ...s.future],
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      return {
        elements: next,
        history: [...s.history, s.elements],
        future: s.future.slice(1),
      };
    }),
}));

function switchAlign(
  e: FloorElement,
  mode: AlignMode,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  centerX: number,
  middleY: number
): FloorElement {
  switch (mode) {
    case "left":
      return { ...e, x: minX };
    case "center":
      return { ...e, x: Math.round(centerX - e.width / 2) };
    case "right":
      return { ...e, x: maxX - e.width };
    case "top":
      return { ...e, y: minY };
    case "middle":
      return { ...e, y: Math.round(middleY - e.height / 2) };
    case "bottom":
      return { ...e, y: maxY - e.height };
  }
}
