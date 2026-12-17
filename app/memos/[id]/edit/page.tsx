import type { Metadata } from "next";
import { StoredMemoDetail } from "../../../components/StoredMemoDetail";
import { getMemo, sampleMemos } from "../../../lib/memos";

export const instant = false;

export const metadata: Metadata = { title: "메모 수정" };

export async function generateStaticParams() {
  return sampleMemos.map((m) => ({ id: m.id }));
}

export default async function EditMemoPage({ params }: PageProps<"/memos/[id]/edit">) {
  const { id } = await params;
  // 이 브라우저에 저장한(고친) 메모를 먼저 찾고, 없으면 예시 메모를 고친다
  return <StoredMemoDetail id={id} fallback={getMemo(id)} edit />;
}
