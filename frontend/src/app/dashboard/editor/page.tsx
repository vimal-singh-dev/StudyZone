"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { apiFetch, ApiError } from "@/lib/api";
import { useFloorEditorStore, type ElementType, type FloorElement } from "@/store/floor-editor-store";
import { Undo2, Redo2, ZoomIn, ZoomOut, Grid, Save, Upload, Trash2, Plus } from "lucide-react";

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

export default function FloorEditorPage() {
  const store = useFloorEditorStore();
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [roomId, setRoomId] = useState<string>("");
  const [floorPlanId, setFloorPlanId] = useState<string | null>(null);
  const [version, setVersion] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"canvas" | "list">("canvas");
  const [bulkPrefix, setBulkPrefix] = useState("A");
  const [bulkRows, setBulkRows] = useState(3);
  const [bulkCols, setBulkCols] = useState(5);

  useEffect(() => {
    async function loadWorkspace() {
      try {
        const branches = await apiFetch<{ id: string }[]>("/branches");
        if (branches.length === 0) return;
        const tree = await apiFetch<{ floors: { rooms: RoomOption[] }[] }[]>(
          `/workspace/tree?branchId=${branches[0].id}`
        );
        const flatRooms = tree.flatMap((b) => b.floors.flatMap((f) => f.rooms));
        setRooms(flatRooms);
        if (flatRooms.length > 0) {
          setRoomId(flatRooms[0].id);
        }
      } catch {
        // ignore until workspace created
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
    try {
      const branches = await apiFetch<{ id: string }[]>("/branches");
      if (branches.length === 0) return;
      const bld = await apiFetch<{ id: string }>("/workspace/buildings", {
        method: "POST",
        body: JSON.stringify({ branchId: branches[0].id, name: "Main Building" }),
      });
      const flr = await apiFetch<{ id: string }>("/workspace/floors", {
        method: "POST",
        body: JSON.stringify({ buildingId: bld.id, name: "Ground Floor", levelNumber: 1 }),
      });
      const rm = await apiFetch<RoomOption>("/workspace/rooms", {
        method: "POST",
        body: JSON.stringify({ floorId: flr.id, name: "Reading Hall A", hasAc: true }),
      });
      setRooms((prev) => [...prev, rm]);
      setRoomId(rm.id);
      setStatusMsg("Created Reading Hall A.");
    } catch (err) {
      setStatusMsg(err instanceof ApiError ? err.detail : "Failed to create room");
    }
  }

  function addPreset(type: ElementType, label: string, w = 56, h = 48) {
    store.addElement({
      id: crypto.randomUUID(),
      type,
      label,
      x: 40,
      y: 40,
      width: w,
      height: h,
      rotation: 0,
      hasPower: true,
    });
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
    if (!floorPlanId) {
      await handleSaveDraft();
    }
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
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border rounded-md p-3">
          <div className="flex items-center gap-2">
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
              className="h-8 px-2.5 rounded-sm border border-border text-xs hover:bg-subtle inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Room
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={store.undo} title="Undo" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={store.redo} title="Redo" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => store.setZoom(store.zoom - 0.15)} title="Zoom Out" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono px-1.5">{Math.round(store.zoom * 100)}%</span>
            <button onClick={() => store.setZoom(store.zoom + 0.15)} title="Zoom In" className="h-8 w-8 rounded-sm border border-border flex items-center justify-center hover:bg-subtle">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={store.toggleSnap}
              className={`h-8 px-2.5 rounded-sm border text-xs inline-flex items-center gap-1 ${
                store.snapToGrid ? "border-accent text-accent bg-subtle" : "border-border"
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Snap
            </button>
            <button
              onClick={store.removeSelected}
              disabled={store.selectedIds.length === 0}
              className="h-8 px-2.5 rounded-sm border border-border text-xs text-error disabled:opacity-40 inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
            <button
              onClick={() => setViewMode(viewMode === "canvas" ? "list" : "canvas")}
              className="h-8 px-2.5 rounded-sm border border-border text-xs hover:bg-subtle"
            >
              {viewMode === "canvas" ? "Accessible List View" : "Canvas View"}
            </button>
            <button
              onClick={handleSaveDraft}
              disabled={!roomId}
              className="h-8 px-3 rounded-sm border border-border text-xs font-medium hover:bg-subtle inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Draft
            </button>
            <button
              onClick={handlePublish}
              disabled={!roomId}
              className="h-8 px-3 rounded-sm bg-accent text-white text-xs font-medium hover:bg-accent-hover inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> Publish
            </button>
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
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Elements</h2>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <button onClick={() => addPreset("DESK", `S-${store.elements.length + 1}`)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">Desk</button>
                <button onClick={() => addPreset("CABIN", `C-${store.elements.length + 1}`, 68, 56)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">Cabin</button>
                <button onClick={() => addPreset("ACCESSIBLE_DESK", `AD-${store.elements.length + 1}`, 64, 54)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">Accessible</button>
                <button onClick={() => addPreset("RECEPTION", "RECEPTION", 120, 48)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">Reception</button>
                <button onClick={() => addPreset("WALL", "WALL", 160, 14)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">Wall</button>
                <button onClick={() => addPreset("DOOR", "DOOR", 48, 16)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">Door</button>
                <button onClick={() => addPreset("AC_UNIT", "AC", 60, 24)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">AC Unit</button>
                <button onClick={() => addPreset("EXIT", "EXIT", 56, 28)} className="p-2 border border-border rounded-sm hover:bg-subtle text-left">Exit</button>
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Bulk Seat Generator</h2>
              <div className="grid grid-cols-3 gap-1.5 mb-2">
                <input value={bulkPrefix} onChange={(e) => setBulkPrefix(e.target.value)} className="h-8 px-2 border border-border rounded-sm text-xs" placeholder="Prefix" />
                <input type="number" min={1} max={20} value={bulkRows} onChange={(e) => setBulkRows(Number(e.target.value))} className="h-8 px-2 border border-border rounded-sm text-xs" placeholder="Rows" />
                <input type="number" min={1} max={20} value={bulkCols} onChange={(e) => setBulkCols(Number(e.target.value))} className="h-8 px-2 border border-border rounded-sm text-xs" placeholder="Cols" />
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
              <FloorPlanEditorCanvas width={1000} height={620} />
            ) : (
              <div className="bg-surface border border-border rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-subtle border-b border-border text-left">
                    <tr>
                      <th className="p-2.5">Label</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5">X</th>
                      <th className="p-2.5">Y</th>
                      <th className="p-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.elements.map((el) => (
                      <tr key={el.id} className="border-b border-border">
                        <td className="p-2.5 font-mono">{el.label}</td>
                        <td className="p-2.5">{el.type}</td>
                        <td className="p-2.5 font-mono">{el.x}</td>
                        <td className="p-2.5 font-mono">{el.y}</td>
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
