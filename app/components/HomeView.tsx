"use client";

import { useState } from "react";
import { useStoredMemos } from "../lib/memoStore";
import { categories, type Memo, type MemoCategory } from "../lib/memos";
import { ButtonPrimary } from "./ButtonPrimary";
import { Card, CardHeader } from "./Card";
import { Chip } from "./Chip";
import { MemoItem } from "./MemoItem";

type HomeViewProps = {
  memos: Memo[];
  dateLine: string;
  totalCount: number;
};

type Filter = "전체" | MemoCategory;

export function HomeView({ memos, dateLine, totalCount }: HomeViewProps) {
  const [filter, setFilter] = useState<Filter>("전체");
  // 이 브라우저에 저장한 메모를 앞에 붙인다
  // 예시 메모를 고친 경우에는 고친 것만 보인다
  const stored = useStoredMemos();
  const storedIds = new Set(stored.map((m) => m.id));
  const sampleIds = new Set(memos.map((m) => m.id));
  const all = [...stored, ...memos.filter((m) => !storedIds.has(m.id))];
  const newCount = stored.filter((m) => !sampleIds.has(m.id)).length;

  const visible = filter === "전체" ? all : all.filter((m) => m.category === filter);
  const pinned = visible.filter((m) => m.pinned);
  const recent = visible.filter((m) => !m.pinned);

  return (
    <div className="flex flex-1 flex-col gap-16 px-16 pt-64 pb-34">
      <main className="flex flex-1 flex-col gap-16">
        <header className="flex flex-col gap-8 px-8">
          <p className="text-caption-md text-text-muted">{dateLine}</p>
          <h1 className="text-heading-xl text-text-primary">
            오늘까지 메모를
            <br />
            <span className="text-primary">{totalCount + newCount}개</span> 남겼어요
          </h1>
        </header>

        <nav aria-label="분류" className="flex gap-8 overflow-x-auto px-4">
          {(["전체", ...categories] as Filter[]).map((c) => (
            <Chip key={c} label={c} selected={filter === c} onClick={() => setFilter(c)} />
          ))}
        </nav>

        {pinned.length > 0 && (
          <Card>
            <CardHeader title="고정한 메모" pin />
            {pinned.map((m) => (
              <MemoItem key={m.id} memo={m} />
            ))}
          </Card>
        )}

        {recent.length > 0 && (
          <Card>
            <CardHeader title="최근 메모" actionHref="/memos" />
            {recent.map((m) => (
              <MemoItem key={m.id} memo={m} />
            ))}
          </Card>
        )}
      </main>

      <div className="sticky bottom-34">
        <ButtonPrimary label="새 메모 쓰기" icon href="/memos/new" />
      </div>
    </div>
  );
}
