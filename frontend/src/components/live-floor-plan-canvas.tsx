"use client";

import { Stage, Layer, Rect, Text, Group, Circle } from "react-konva";
import type { FloorElement } from "@/store/floor-editor-store";

export interface LiveSeatNode {
  seatId: string;
  roomId: string;
  seatCode: string;
  seatType: string;
  physicalStatus: string;
  status: string;
  xPos: number;
  yPos: number;
  width: number;
  height: number;
  rotation: number;
  allocations: { memberName: string }[];
}

interface Props {
  elements: FloorElement[];
  seats: LiveSeatNode[];
  selectedSeatId: string | null;
  zoom: number;
  onSelectSeat: (seatId: string) => void;
}

const ARCH_COLORS: Record<string, string> = {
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

const SEAT_TYPES = new Set([
  "DESK",
  "CABIN",
  "ACCESSIBLE_DESK",
  "SHARED_TABLE",
  "GROUP_POD",
  "COMPUTER_LAB",
  "CHAIR",
]);

export default function LiveFloorPlanCanvas({
  elements,
  seats,
  selectedSeatId,
  zoom,
  onSelectSeat,
}: Props) {
  const seatByCode = new Map<string, LiveSeatNode>();
  for (const s of seats) {
    seatByCode.set(s.seatCode.toUpperCase(), s);
  }

  const width = 1040;
  const height = 640;

  return (
    <div className="border border-border rounded-md bg-surface overflow-auto">
      <Stage width={width * zoom} height={height * zoom} scaleX={zoom} scaleY={zoom}>
        <Layer>
          <Rect x={0} y={0} width={width} height={height} fill="#FAFAF8" />

          {/* Architectural non-seat elements from manager's floor plan */}
          {elements
            .filter((el) => !SEAT_TYPES.has(el.type))
            .map((el) => {
              const fill = ARCH_COLORS[el.type] || "#E4E4E7";
              const isDark = ["WALL", "RECEPTION", "EXIT", "PARTITION"].includes(el.type);
              return (
                <Group key={el.id} x={el.x} y={el.y} rotation={el.rotation} listening={false}>
                  <Rect
                    width={el.width}
                    height={el.height}
                    fill={fill}
                    stroke="#A1A1AA"
                    strokeWidth={1}
                    dash={el.type === "AISLE" ? [4, 4] : undefined}
                    cornerRadius={3}
                  />
                  <Text
                    text={el.label}
                    width={el.width}
                    height={el.height}
                    align="center"
                    verticalAlign="middle"
                    fontSize={9}
                    fontFamily="monospace"
                    fill={isDark ? "#FFFFFF" : "#3F3F46"}
                  />
                </Group>
              );
            })}

          {/* Actual seat positions synced from published floor plan */}
          {seats.map((seat) => {
            const isSelected = seat.seatId === selectedSeatId;
            const isMaint = seat.status === "MAINTENANCE";
            const isAssigned = seat.status === "ASSIGNED";

            const fill = isMaint ? "#FEE2E2" : isAssigned ? "#ECFDF5" : "#FFFFFF";
            const stroke = isSelected
              ? "#00D4FF"
              : isMaint
              ? "#B91C1C"
              : isAssigned
              ? "#365C49"
              : "#15803D";
            const dotColor = isMaint ? "#B91C1C" : isAssigned ? "#365C49" : "#22C55E";
            const subLabel = isMaint
              ? "MAINT"
              : isAssigned
              ? seat.allocations[0]?.memberName?.split(" ")[0] || "OCC"
              : "OPEN";

            return (
              <Group
                key={seat.seatId}
                x={seat.xPos}
                y={seat.yPos}
                rotation={seat.rotation}
                onClick={() => onSelectSeat(seat.seatId)}
                onTap={() => onSelectSeat(seat.seatId)}
              >
                <Rect
                  width={seat.width || 56}
                  height={seat.height || 48}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 3 : 1.5}
                  cornerRadius={5}
                />
                <Circle x={(seat.width || 56) - 8} y={8} radius={3.5} fill={dotColor} listening={false} />
                <Text
                  text={seat.seatCode}
                  y={8}
                  width={seat.width || 56}
                  align="center"
                  fontSize={10}
                  fontStyle="bold"
                  fontFamily="monospace"
                  fill="#18181B"
                  listening={false}
                />
                <Text
                  text={subLabel}
                  y={(seat.height || 48) - 16}
                  width={seat.width || 56}
                  align="center"
                  fontSize={8}
                  fontFamily="sans-serif"
                  fill="#52525B"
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
