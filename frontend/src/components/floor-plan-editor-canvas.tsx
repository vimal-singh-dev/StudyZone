"use client";

import { Stage, Layer, Rect, Text, Group, Line } from "react-konva";
import { useFloorEditorStore } from "@/store/floor-editor-store";

interface CanvasProps {
  width: number;
  height: number;
}

const TYPE_COLORS: Record<string, string> = {
  DESK: "#FFFFFF",
  CABIN: "#F1F5F9",
  ACCESSIBLE_DESK: "#ECFDF5",
  SHARED_TABLE: "#FEFCE8",
  WALL: "#27272A",
  DOOR: "#D97706",
  WINDOW: "#38BDF8",
  PARTITION: "#71717A",
  LOCKER: "#E4E4E7",
  AC_UNIT: "#DBEAFE",
  RECEPTION: "#365C49",
  EXIT: "#B91C1C",
};

export default function FloorPlanEditorCanvas({ width, height }: CanvasProps) {
  const { elements, selectedIds, gridSize, snapToGrid, zoom, selectElement, updateElement, clearSelection } =
    useFloorEditorStore();

  const gridLines: number[][] = [];
  for (let x = 0; x <= width; x += gridSize) {
    gridLines.push([x, 0, x, height]);
  }
  for (let y = 0; y <= height; y += gridSize) {
    gridLines.push([0, y, width, y]);
  }

  return (
    <div className="border border-border rounded-md bg-surface overflow-auto">
      <Stage
        width={width * zoom}
        height={height * zoom}
        scaleX={zoom}
        scaleY={zoom}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage()) {
            clearSelection();
          }
        }}
      >
        <Layer>
          <Rect x={0} y={0} width={width} height={height} fill="#FAFAF8" />
          {gridLines.map((pts, i) => (
            <Line key={i} points={pts} stroke="#EBEBE6" strokeWidth={1} listening={false} />
          ))}

          {elements.map((el) => {
            const selected = selectedIds.includes(el.id);
            const fill = TYPE_COLORS[el.type] || "#FFFFFF";
            const isDarkFill = el.type === "WALL" || el.type === "RECEPTION" || el.type === "EXIT";

            return (
              <Group
                key={el.id}
                x={el.x}
                y={el.y}
                rotation={el.rotation}
                draggable
                onClick={(e) => {
                  e.cancelBubble = true;
                  selectElement(el.id, e.evt.shiftKey);
                }}
                onDragEnd={(e) => {
                  let nx = e.target.x();
                  let ny = e.target.y();
                  if (snapToGrid) {
                    nx = Math.round(nx / gridSize) * gridSize;
                    ny = Math.round(ny / gridSize) * gridSize;
                  }
                  updateElement(el.id, { x: Math.max(0, nx), y: Math.max(0, ny) });
                }}
              >
                <Rect
                  width={el.width}
                  height={el.height}
                  fill={fill}
                  stroke={selected ? "#365C49" : "#A1A1AA"}
                  strokeWidth={selected ? 2.5 : 1}
                  cornerRadius={4}
                />
                <Text
                  text={el.label}
                  width={el.width}
                  height={el.height}
                  align="center"
                  verticalAlign="middle"
                  fontSize={11}
                  fontFamily="monospace"
                  fill={isDarkFill ? "#FFFFFF" : "#18181B"}
                  listening={false}
                />
              </Group>
            );
          })}
        </Layer>
      </Stage>
    </div>
  );
}
