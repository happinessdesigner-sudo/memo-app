import type { Metadata } from "next";
import { MemoEditor } from "../../components/MemoEditor";

export const metadata: Metadata = { title: "새 메모" };

export default function NewMemoPage() {
  return <MemoEditor />;
}
