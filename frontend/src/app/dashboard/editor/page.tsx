"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type Konva from "konva";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { useFloorEditorStore, type ElementType, type FloorElement } from "@/store/floor-editor-store";
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Grid,
  Save,
  Upload,
  Trash2,
  Plus,
  Copy,
  Maximize2,
  Minimize2,
  RotateCw,
  AlignLeft,
  AlignCenterHorizontal,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  Download,
} from "lucide-react";

const FloorPlanEditorCanvas = dynamic(() => import("@/components/floor-plan-editor-canvas"), {
  ssr: false,
  loading: () => <div className="h-[520px] border border-border rounded-md bg-surface animate-pulse" />,
});

interface RoomOption {
  id: string;
  name: string;
  widthPx: number;
  heightPx: number;
}

const PRESET_ELEMENTS: { type: ElementType; label: string; w: number; h: number; title: string }[] = [
  { type: "DESK", label: "S", w: 56, h: 48, title: "Desk" },
  { type: "CABIN", label: "C", w: 68, h: 56, title: "Private Cabin" },
  { type: "GROUP_POD", label: "GP", w: 96, h: 72, title: "Group Pod" },
  { type: "COMPUTER_LAB", label: "PC", w: 64, h: 52, title: "Computer Lab" },
  { type: "SHARED_TABLE", label: "ST", w: 120, h: 56, title: "Shared Table" },
  { type: "ACCESSIBLE_DESK", label: "AD", w: 64, h: 54, title: "Accessible Desk" },
  { type: "CHAIR", label: "CH", w: 32, h: 32, title: "Chair" },
  { type: "RECEPTION", label: "RECEPTION", w: 120, h: 48, title: "Reception Desk" },
  { type: "LOCKER", label: "LOCKER", w: 80, h: 32, title: "Lockers" },
  { type: "CHARGING_STATION", label: "POWER", w: 48, h: 32, title: "Charging Socket" },
  { type: "WALL", label: "WALL", w: 160, h: 14, title: "Wall" },
  { type: "PARTITION", label: "PART", w: 100, h: 12, title: "Partition" },
  { type: "DOOR", label: "DOOR", w: 48, h: 16, title: "Door" },
  { type: "WINDOW", label: "WIN", w: 80, h: 12, title: "Window" },
  { type: "AC_UNIT", label: "AC", w: 60, h: 24, title: "AC Unit" },
  { type: "FAN", label: "FAN", w: 36, h: 36, title: "Fan" },
  { type: "AISLE", label: "AISLE", w: 140, h: 40, title: "Aisle" },
  { type: "EXIT", label: "EXIT", w: 56, h: 28, title: "Emergency Exit" },
];

export default function FloorEditorPage() {
  const store = useFloorEditorStore();
  const stageRef = useRef<Konva.Stage | null>(null);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [branchId, setBranchId] = useState<string>("");
  const [creatingRoom, setCreatingRoom] = useState<boolean>(false);
  const [roomId, setRoomId] = useState<string>("");
  const [floorPlanId, setFloorPlanId] = useState<string | null>(null);
  const [version, setVersion] = useState<number>(0);
  const [canvasW, setCanvasW] = useState<number>(1000);
  const [canvasH, setCanvasH] = useState<number>(620);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"canvas" | "list">("canvas");
  const [bulkPrefix, setBulkPrefix] = useState("A");
  const [bulkRows, setBulkRows] = useState(3);
  const [bulkCols, setBulkCols] = useState(5);
  const [renumberPrefix, setRenumberPrefix] = useState("S");

  const selectedEl = store.selectedIds.length === 1
    ? store.elements.find((e) => e.id === store.selectedIds[0]) || null
    : null;

  // Keyboard shortcuts for editor (Delete, Ctrl+D, Ctrl+Z, Ctrl+Y, Arrow nudge)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        store.removeSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        store.duplicateSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        store.selectAll();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        store.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        store.redo();
      } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? store.gridSize : 4;
        if (e.key === "ArrowUp") store.nudgeSelected(0, -step);
        if (e.key === "ArrowDown") store.nudgeSelected(0, step);
        if (e.key === "ArrowLeft") store.nudgeSelected(-step, 0);
        if (e.key === "ArrowRight") store.nudgeSelected(step, 0);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.gridSize]);

  useEffect(() => {
    async function loadWorkspace() {
      try {
        const branches = await apiFetch<{ id: string }[]>("/branches");
        if (branches.length === 0) return;
        setBranchId(branches[0].id);
        const tree = await apiFetch<{ floors: { rooms: RoomOption[] }[] }[]>(
          `/workspace/tree?branchId=${branches[0].id}`
        );
        const flatRooms = tree.flatMap((b) => b.floors.flatMap((f) => f.rooms));
        setRooms(flatRooms);
        if (flatRooms.length > 0) {
          setRoomId(flatRooms[0].id);
        }
      } catch {
        // ignore
      }
    }
    loadWorkspace();
  }, []);

  useEffect(() => {
    if (!roomId) return;
    apiFetch<{ id: string | null; elementsJson: string; version: number }>(`/floor-plans/room/${roomId}`)
      .then((fp) => {
        setFloorPlanId(fp.id);
        setVersion(fp.version);
        const parsed = JSON.parse(fp.elementsJson || "[]") as FloorElement[];
        store.setElements(parsed, false);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  async function createQuickRoom() {
    if (!branchId || creatingRoom) return;
    setCreatingRoom(true);
    setStatusMsg(null);
    try {
      const nextNum = rooms.length + 1;
      const roomName = `Reading Hall ${String.fromCharCode(64 + Math.min(26, nextNum))}`;
      const bld = await apiFetch<{ id: string }>("/workspace/buildings", {
        method: "POST",
        body: JSON.stringify({ branchId, name: "Main Building" }),
      });
      const flr = await apiFetch<{ id: string }>("/workspace/floors", {
        method: "POST",
        body: JSON.stringify({ buildingId: bld.id, name: "Ground Floor", levelNumber: 1 }),
      });
      const rm = await apiFetch<RoomOption>("/workspace/rooms", {
        method: "POST",
        body: JSON.stringify({ floorId: flr.id, name: roomName, hasAc: true }),
      });
      setRooms((prev) => [...prev, rm]);
      setRoomId(rm.id);
      setStatusMsg(`Created ${roomName}.`);
    } catch (err) {
      setStatusMsg(err instanceof ApiError ? err.detail : "Failed to create room");
    } finally {
      setCreatingRoom(false);
    }
  }

  function addPreset(p: (typeof PRESET_ELEMENTS)[number]) {
    const isSeat = ["DESK", "CABIN", "ACCESSIBLE_DESK", "GROUP_POD", "COMPUTER_LAB", "CHAIR"].includes(p.type);
    const label = isSeat ? `${p.label}-${store.elements.length + 1}` : p.label;
    store.addElement({
      id: crypto.randomUUID(),
      type: p.type,
      label,
      zone: "Silent Wing",
      x: 40,
      y: 40,
      width: p.w,
      height: p.h,
      rotation: 0,
      hasPower: true,
    });
  }

  function exportPng() {
    if (!stageRef.current) return;
    const url = stageRef.current.toDataURL({ pixelRatio: 2 });
    const a = document.createElement("a");
    a.href = url;
    a.download = `studyzone-floor-plan.png`;
    a.click();
  }

  async function handleSaveDraft() {
    if (!roomId) return;
    try {
      const res = await apiFetch<{ id: string; version: number }>("/floor-plans/draft", {
        method: "POST",
        body: JSON.stringify({
          roomId,
          elementsJson: JSON.stringify(store.elements),
          expectedVersion: floorPlanId ? version : null,
        }),
      });
      setFloorPlanId(res.id);
      setVersion(res.version);
      setStatusMsg("Draft saved.");
    } catch (err) {
      setStatusMsg(err instanceof ApiError ? err.detail : "Save failed");
    }
  }

  async function handlePublish() {
    try {
      const latest = await apiFetch<{ id: string }>("/floor-plans/draft", {
        method: "POST",
        body: JSON.stringify({ roomId, elementsJson: JSON.stringify(store.elements) }),
      });
      const pub = await apiFetch<{ id: string; version: number }>(`/floor-plans/${latest.id}/publish`, {
        method: "POST",
      });
      setFloorPlanId(pub.id);
      setVersion(pub.version);
      setStatusMsg("Floor plan published and seats synced.");
    } catch (err) {
      setStatusMsg(err instanceof ApiError ? err.detail : "Publish failed");
    }
  }

  return (
    <AppShell title="Floor Plan Editor">
      <div className="space-y-3">
        {/* Primary Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-border rounded-md p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="h-8 px-2.5 rounded-sm border border-border bg-surface text-xs"
            >
              {rooms.length === 0 && <option value="">No rooms yet</option>}
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <button
              onClick={createQuickRoom}
              disabled={!branchId || creatingRoom}
              className="h-8 px-2.5 rounded-sm border border-border text-xs hover:bg-subtle disabled:opacity-40 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> {creatingRoom ? "Creating..." : "New Room"}
            </button>
            <select
              value={`${canvasW}x${canvasH}`}
              onChange={(e) => {
                const [w, h] = e.target.value.split("x").map(Number);
                setCanvasW(w);
                setCanvasH(h);
              }}
              className="h-8 px-2 rounded-sm border border-border bg-surface text-xs font-mono"
              title="Canvas Dimensions"
            >
              <option value="1000x620">1000×620</option>
              <option value="1400x860">1400×860</option>
              <option value="1800x1100">1800×1100</option>
            </select>
            <select
              value={store.gridSize}
              onChange={(e) => store.setGridSize(Number(e.target.value))}
              className="h-8 px-2 rounded-sm border border-border bg-surface text-xs font-mono"
              title="Grid Size"
            >
              <option value={10}>Grid 10px</option>
              <option value={20}>Grid 20px</option>
              <option value={40}>Grid 40px</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button onClick={store.undo} title="Undo (Ctrl+Z)" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={store.redo} title="Redo (Ctrl+Y)" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => store.setZoom(store.zoom - 0.15)} title="Zoom Out" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono px-1">{Math.round(store.zoom * 100)}%</span>
            <button onClick={() => store.setZoom(store.zoom + 0.15)} title="Zoom In" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={store.toggleSnap}
              className={`h-8 px-2 rounded-sm border text-xs inline-flex items-center gap-1 ${
                store.snapToGrid ? "border-accent text-accent bg-subtle" : "border-border"
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Snap
            </button>
            <button onClick={exportPng} title="Export PNG" className="h-8 px-2 rounded-sm border border-border text-xs inline-flex items-center gap-1 hover:bg-subtle">
              <Download className="w-3.5 h-3.5" /> PNG
            </button>
            <button
              onClick={() => setViewMode(viewMode === "canvas" ? "list" : "canvas")}
              className="h-8 px-2.5 rounded-sm border border-border text-xs hover:bg-subtle"
            >
              {viewMode === "canvas" ? "List" : "Canvas"}
            </button>
            <button
              onClick={handleSaveDraft}
              disabled={!roomId}
              className="h-8 px-2.5 rounded-sm border border-border text-xs font-medium hover:bg-subtle inline-flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" /> Save
            </button>
            <button
              onClick={handlePublish}
              disabled={!roomId}
              className="h-8 px-3 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover inline-flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" /> Publish
            </button>
          </div>
        </div>

        {/* Selection & Alignment Sub-toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-border rounded-md px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-muted mr-1">Selected ({store.selectedIds.length}):</span>
            <button onClick={() => store.resizeSelected(8, 8)} disabled={store.selectedIds.length === 0} className="h-7 px-2 rounded-sm border border-border disabled:opacity-40 inline-flex items-center gap-1 hover:bg-subtle">
              <Maximize2 className="w-3 h-3" /> +Size
            </button>
            <button onClick={() => store.resizeSelected(-8, -8)} disabled={store.selectedIds.length === 0} className="h-7 px-2 rounded-sm border border-border disabled:opacity-40 inline-flex items-center gap-1 hover:bg-subtle">
              <Minimize2 className="w-3 h-3" /> -Size
            </button>
            <button onClick={() => store.rotateSelected(90)} disabled={store.selectedIds.length === 0} className="h-7 px-2 rounded-sm border border-border disabled:opacity-40 inline-flex items-center gap-1 hover:bg-subtle">
              <RotateCw className="w-3 h-3" /> 90°
            </button>
            <button onClick={store.duplicateSelected} disabled={store.selectedIds.length === 0} className="h-7 px-2 rounded-sm border border-border disabled:opacity-40 inline-flex items-center gap-1 hover:bg-subtle">
              <Copy className="w-3 h-3" /> Duplicate
            </button>
            <button onClick={store.removeSelected} disabled={store.selectedIds.length === 0} className="h-7 px-2 rounded-sm border border-border text-error disabled:opacity-40 inline-flex items-center gap-1 hover:bg-red-500/10">
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[11px] text-muted mr-1">Align (2+):</span>
            <button onClick={() => store.alignSelected("left")} disabled={store.selectedIds.length < 2} title="Align Left" className="h-7 w-7 rounded-sm border border-border disabled:opacity-40 flex items-center justify-center hover:bg-subtle"><AlignLeft className="w-3.5 h-3.5" /></button>
            <button onClick={() => store.alignSelected("center")} disabled={store.selectedIds.length < 2} title="Align Center" className="h-7 w-7 rounded-sm border border-border disabled:opacity-40 flex items-center justify-center hover:bg-subtle"><AlignCenterHorizontal className="w-3.5 h-3.5" /></button>
            <button onClick={() => store.alignSelected("right")} disabled={store.selectedIds.length < 2} title="Align Right" className="h-7 w-7 rounded-sm border border-border disabled:opacity-40 flex items-center justify-center hover:bg-subtle"><AlignRight className="w-3.5 h-3.5" /></button>
            <button onClick={() => store.alignSelected("top")} disabled={store.selectedIds.length < 2} title="Align Top" className="h-7 w-7 rounded-sm border border-border disabled:opacity-40 flex items-center justify-center hover:bg-subtle"><AlignStartVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => store.alignSelected("middle")} disabled={store.selectedIds.length < 2} title="Align Middle" className="h-7 w-7 rounded-sm border border-border disabled:opacity-40 flex items-center justify-center hover:bg-subtle"><AlignCenterVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => store.alignSelected("bottom")} disabled={store.selectedIds.length < 2} title="Align Bottom" className="h-7 w-7 rounded-sm border border-border disabled:opacity-40 flex items-center justify-center hover:bg-subtle"><AlignEndVertical className="w-3.5 h-3.5" /></button>
          </div>
        </div>

        {statusMsg && (
          <div className="px-3 py-2 rounded-sm bg-surface border border-border text-xs text-ink">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="bg-surface border border-border rounded-md p-3 space-y-4">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Elements (18 Types)</h2>
              <div className="grid grid-cols-2 gap-1.5 text-xs max-h-56 overflow-y-auto pr-1">
                {PRESET_ELEMENTS.map((p) => (
                  <button
                    key={p.type}
                    onClick={() => addPreset(p)}
                    className="p-2 border border-border rounded-sm hover:bg-subtle text-left truncate"
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>

            {selectedEl && (
              <div className="border-t border-border pt-3 space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Element Inspector</h2>
                <div>
                  <label className="text-[11px] text-muted block mb-0.5">Label / Seat Code</label>
                  <input
                    value={selectedEl.label}
                    onChange={(e) => store.updateElement(selectedEl.id, { label: e.target.value })}
                    className="w-full h-7 px-2 border border-border rounded-sm text-xs font-mono bg-surface"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted block mb-0.5">Zone</label>
                  <input
                    value={selectedEl.zone || ""}
                    onChange={(e) => store.updateElement(selectedEl.id, { zone: e.target.value })}
                    placeholder="e.g. Silent Wing"
                    className="w-full h-7 px-2 border border-border rounded-sm text-xs bg-surface"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="text-[10px] text-muted block">Width</label>
                    <input
                      type="number"
                      min={12}
                      value={selectedEl.width}
                      onChange={(e) => store.updateElement(selectedEl.id, { width: Math.max(12, Number(e.target.value)) })}
                      className="w-full h-7 px-1.5 border border-border rounded-sm text-xs font-mono bg-surface"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted block">Height</label>
                    <input
                      type="number"
                      min={12}
                      value={selectedEl.height}
                      onChange={(e) => store.updateElement(selectedEl.id, { height: Math.max(12, Number(e.target.value)) })}
                      className="w-full h-7 px-1.5 border border-border rounded-sm text-xs font-mono bg-surface"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted block">Angle°</label>
                    <input
                      type="number"
                      value={selectedEl.rotation}
                      onChange={(e) => store.updateElement(selectedEl.id, { rotation: Number(e.target.value) })}
                      className="w-full h-7 px-1.5 border border-border rounded-sm text-xs font-mono bg-surface"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4 pt-1 text-xs">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={selectedEl.hasPower ?? true}
                      onChange={(e) => store.updateElement(selectedEl.id, { hasPower: e.target.checked })}
                    />
                    Power
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={selectedEl.hasAc ?? false}
                      onChange={(e) => store.updateElement(selectedEl.id, { hasAc: e.target.checked })}
                    />
                    AC
                  </label>
                </div>
              </div>
            )}

            {store.selectedIds.length > 1 && (
              <div className="border-t border-border pt-3 space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Auto-Number Selected</h2>
                <div className="flex gap-1.5">
                  <input
                    value={renumberPrefix}
                    onChange={(e) => setRenumberPrefix(e.target.value)}
                    className="w-20 h-7 px-2 border border-border rounded-sm text-xs bg-surface"
                    placeholder="Prefix"
                  />
                  <button
                    onClick={() => store.autoNumberSelected(renumberPrefix || "S", 1)}
                    className="flex-1 h-7 rounded-sm border border-border text-xs hover:bg-subtle"
                  >
                    Renumber {store.selectedIds.length}
                  </button>
                </div>
              </div>
            )}

            <div className="border-t border-border pt-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Bulk Seat Generator</h2>
              <div className="grid grid-cols-3 gap-1.5 mb-2">
                <input value={bulkPrefix} onChange={(e) => setBulkPrefix(e.target.value)} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface" placeholder="Prefix" />
                <input type="number" min={1} max={20} value={bulkRows} onChange={(e) => setBulkRows(Number(e.target.value))} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface" placeholder="Rows" />
                <input type="number" min={1} max={20} value={bulkCols} onChange={(e) => setBulkCols(Number(e.target.value))} className="h-8 px-2 border border-border rounded-sm text-xs bg-surface" placeholder="Cols" />
              </div>
              <button
                onClick={() => store.bulkGenerateSeats(bulkPrefix, bulkRows, bulkCols, 60, 60)}
                className="w-full h-8 rounded-sm border border-border text-xs font-medium hover:bg-subtle"
              >
                Generate {bulkRows * bulkCols} Seats
              </button>
            </div>
          </div>

          <div className="lg:col-span-3">
            {viewMode === "canvas" ? (
              <FloorPlanEditorCanvas
                width={canvasW}
                height={canvasH}
                onStageReady={(s) => {
                  stageRef.current = s;
                }}
              />
            ) : (
              <div className="bg-surface border border-border rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-subtle border-b border-border text-left">
                    <tr>
                      <th className="p-2.5">Label</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5">Size</th>
                      <th className="p-2.5">Pos</th>
                      <th className="p-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.elements.map((el) => (
                      <tr key={el.id} className="border-b border-border">
                        <td className="p-2.5 font-mono">{el.label}</td>
                        <td className="p-2.5">{el.type}</td>
                        <td className="p-2.5 font-mono">{el.width}×{el.height}</td>
                        <td className="p-2.5 font-mono">{el.x}, {el.y}</td>
                        <td className="p-2.5">
                          <button
                            onClick={() => {
                              store.selectElement(el.id);
                              store.removeSelected();
                            }}
                            className="text-error hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
