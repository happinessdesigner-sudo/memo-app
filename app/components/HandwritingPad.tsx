"use client";

import { useRef, useState } from "react";
import { DRAWING_HEIGHT, DRAWING_WIDTH } from "../lib/memos";
import { FormatButton } from "./FormatButton";

type HandwritingPadProps = {
  /** 다 쓴 손글씨의 선들을 넘긴다 */
  onInsert: (paths: string[]) => void;
  onCancel: () => void;
};

type Point = { x: number; y: number };

const round = (n: number) => Math.round(n * 10) / 10;

/** 점들을 SVG 선 모양(d)으로. 점 하나만 찍었으면 아주 짧은 선으로 남긴다. */
function toPath(points: Point[]): string {
  const [first, ...rest] = points;
  const start = `M${round(first.x)} ${round(first.y)}`;
  if (rest.length === 0) return `${start}l0.1 0`;
  return `${start}L${rest.map((p) => `${round(p.x)} ${round(p.y)}`).join(" ")}`;
}

// 손글씨 판. 손가락·펜·마우스로 쓴다. 선은 글자색을 따른다.
export function HandwritingPad({ onInsert, onCancel }: HandwritingPadProps) {
  const [paths, setPaths] = useState<string[]>([]);
  const [current, setCurrent] = useState<Point[]>([]);
  // 지금 긋고 있는 선의 점들 (그리는 중이 아니면 null)
  const pointsRef = useRef<Point[] | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const pointOf = (e: React.PointerEvent): Point => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * DRAWING_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * DRAWING_HEIGHT,
    };
  };

  const finishStroke = () => {
    const points = pointsRef.current;
    if (!points) return;
    pointsRef.current = null;
    setPaths((prev) => [...prev, toPath(points)]);
    setCurrent([]);
  };

  const isEmpty = paths.length === 0 && current.length === 0;

  return (
    <div className="flex flex-col gap-8 px-12 py-12">
      <div className="relative overflow-clip rounded-md bg-surface-page text-text-primary">
        {isEmpty && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-caption-sm text-text-muted"
          >
            여기에 손글씨를 써 주세요
          </p>
        )}
        <svg
          ref={svgRef}
          viewBox={`0 0 ${DRAWING_WIDTH} ${DRAWING_HEIGHT}`}
          role="img"
          aria-label="손글씨 판"
          className="block w-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            pointsRef.current = [pointOf(e)];
            setCurrent(pointsRef.current);
          }}
          onPointerMove={(e) => {
            if (!pointsRef.current) return;
            pointsRef.current = [...pointsRef.current, pointOf(e)];
            setCurrent(pointsRef.current);
          }}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        >
          {[...paths, ...(current.length ? [toPath(current)] : [])].map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>

      <div className="flex items-center gap-4">
        <FormatButton
          label="되돌리기"
          active={false}
          toggle={false}
          onApply={() => setPaths((prev) => prev.slice(0, -1))}
        />
        <FormatButton label="지우기" active={false} toggle={false} onApply={() => setPaths([])} />
        <div className="ml-auto flex items-center gap-4">
          <FormatButton label="취소" active={false} toggle={false} onApply={onCancel} />
          <FormatButton
            label="넣기"
            active
            toggle={false}
            onApply={() => (paths.length ? onInsert(paths) : onCancel())}
          />
        </div>
      </div>
    </div>
  );
}
