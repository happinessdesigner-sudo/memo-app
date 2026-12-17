import type { Metadata } from "next";
import { StoredMemoDetail } from "../../components/StoredMemoDetail";
import { getMemo, sampleMemos } from "../../lib/memos";

// 어떤 메모인지(id)에 따라 화면 전체가 정해지고, 시안에 로딩 화면이 없어서
// 공유 껍데기를 먼저 보여 주지 않고 메모를 찾은 뒤 한 번에 그린다.
export const instant = false;

export async function generateStaticParams() {
  return sampleMemos.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/memos/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getMemo(id)?.title ?? "메모" };
}

export default async function MemoPage({ params }: PageProps<"/memos/[id]">) {
  const { id } = await params;
  const memo = getMemo(id);

  // 이 브라우저에 저장한(고친) 메모를 먼저 찾고, 없으면 예시 메모를 보인다
  return <StoredMemoDetail id={id} fallback={memo} />;
}
