import type { MemoLabel } from "../lib/memos";

// 메모 색 라벨 → 연한 바탕 + 진한 글자. 메모 목록의 왼쪽 칸과 분류 배지가 함께 쓴다.
export const labelClass: Record<MemoLabel, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  orange: "bg-label-orange-soft text-label-orange",
  pink: "bg-label-pink-soft text-label-pink",
};
