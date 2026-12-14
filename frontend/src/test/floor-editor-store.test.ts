import { describe, it, expect, beforeEach } from "vitest";
import { useFloorEditorStore } from "../store/floor-editor-store";

describe("useFloorEditorStore", () => {
  beforeEach(() => {
    useFloorEditorStore.setState({
      elements: [],
      selectedIds: [],
      gridSize: 20,
      snapToGrid: true,
      zoom: 1,
      history: [],
      future: [],
    });
  });

  it("supports resizing, rotating, nudging, aligning, and auto-numbering", () => {
    const store = useFloorEditorStore.getState();
    store.addElement({ id: "1", type: "DESK", label: "S-1", x: 40, y: 80, width: 56, height: 48, rotation: 0 });
    store.addElement({ id: "2", type: "DESK", label: "S-2", x: 120, y: 140, width: 56, height: 48, rotation: 0 });

    useFloorEditorStore.getState().selectAll();
    useFloorEditorStore.getState().resizeSelected(8, 12);
    useFloorEditorStore.getState().rotateSelected(90);
    useFloorEditorStore.getState().nudgeSelected(10, 20);
    useFloorEditorStore.getState().alignSelected("top");
    useFloorEditorStore.getState().autoNumberSelected("A", 1);

    const els = useFloorEditorStore.getState().elements;
    expect(els[0].width).toBe(64);
    expect(els[0].height).toBe(60);
    expect(els[0].rotation).toBe(90);
    expect(els[0].x).toBe(50);
    expect(els[0].y).toBe(100);
    expect(els[1].y).toBe(100);
    expect(els[0].label).toBe("A-01");
    expect(els[1].label).toBe("A-02");
  });
});
