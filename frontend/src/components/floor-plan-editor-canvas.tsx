"use client";

import { useEffect, useRef } from "react";
import { Stage, Layer, Rect, Text, Group, Line, Transformer } from "react-konva";
import type Konva from "konva";
import { useFloorEditorStore } from "@/store/floor-editor-store";

interface CanvasProps {
  width: number;
  height: number;
  onStageReady?: (stage: Konva.Stage | null) => void;
}

const TYPE_COLORS: Record<string, string> = {
  DESK: "#FFFFFF",
  CABIN: "#F1F5F9",
  ACCESSIBLE_DESK: "#ECFDF5",
  SHARED_TABLE: "#FEFCE8",
  GROUP_POD: "#EEF2FF",
  COMPUTER_LAB: "#E0F2FE",
  CHAIR: "#F4F4F5",
  WALL: "#27272A",
  DOOR: "#D97706",
  WINDOW: "#38BDF8",
  PARTITION: "#71717A",
  LOCKER: "#E4E4E7",
  CHARGING_STATION: "#FEF3C7",
  AC_UNIT: "#DBEAFE",
  FAN: "#E0E7FF",
  RECEPTION: "#365C49",
  AISLE: "#F4F4F0",
  EXIT: "#B91C1C",
};

export default function FloorPlanEditorCanvas({ width, height, onStageReady }: CanvasProps) {
  const { elements, selectedIds, gridSize, snapToGrid, zoom, selectElement, updateElement, clearSelection } =
    useFloorEditorStore();
  const stageRef = useRef<Konva.Stage | null>(null);
  const trRef = useRef<Konva.Transformer | null>(null);
  const layerRef = useRef<Konva.Layer | null>(null);

  useEffect(() => {
    onStageReady?.(stageRef.current);
  }, [onStageReady]);

  useEffect(() => {
    const tr = trRef.current;
    const layer = layerRef.current;
    if (!tr || !layer) return;
    const nodes = selectedIds
      .map((id) => layer.findOne(`#el-${id}`))
      .filter((n): n is Konva.Node => Boolean(n));
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, elements]);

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
        ref={stageRef}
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
        <Layer ref={layerRef}>
          <Rect x={0} y={0} width={width} height={height} fill="#FAFAF8" />
          {gridLines.map((pts, i) => (
            <Line key={i} points={pts} stroke="#EBEBE6" strokeWidth={1} listening={false} />
          ))}

          {elements.map((el) => {
            const selected = selectedIds.includes(el.id);
            const fill = TYPE_COLORS[el.type] || "#FFFFFF";
            const isDarkFill = el.type === "WALL" || el.type === "RECEPTION" || el.type === "EXIT" || el.type === "PARTITION";

            return (
              <Group
                key={el.id}
                id={`el-${el.id}`}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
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
                onTransformEnd={(e) => {
                  const node = e.target;
                  const scaleX = node.scaleX();
                  const scaleY = node.scaleY();
                  node.scaleX(1);
                  node.scaleY(1);
                  const newW = Math.max(12, Math.round(el.width * scaleX));
                  const newH = Math.max(12, Math.round(el.height * scaleY));
                  updateElement(el.id, {
                    x: Math.round(node.x()),
                    y: Math.round(node.y()),
                    width: newW,
                    height: newH,
                    rotation: Math.round(node.rotation()),
                  });
                }}
              >
                <Rect
                  width={el.width}
                  height={el.height}
                  fill={fill}
                  stroke={selected ? "#365C49" : "#A1A1AA"}
                  strokeWidth={selected ? 2 : 1}
                  dash={el.type === "AISLE" ? [4, 4] : undefined}
                  cornerRadius={4}
                />
                <Text
                  text={el.label}
                  width={el.width}
                  height={el.height}
                  align="center"
                  verticalAlign="middle"
                  fontSize={10}
                  fontFamily="monospace"
                  fill={isDarkFill ? "#FFFFFF" : "#18181B"}
                  listening={false}
                />
              </Group>
            );
          })}

          <Transformer
            ref={trRef}
            rotateEnabled
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 12 || newBox.height < 12) return oldBox;
              return newBox;
            }}
          />
        </Layer>
      </Stage>
    </div>
  );
}
