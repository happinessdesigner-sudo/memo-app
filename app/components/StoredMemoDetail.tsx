"use client";

import { useIsClient, useStoredMemos } from "../lib/memoStore";
import { Card } from "./Card";
import { IconButton } from "./IconButton";
import type { Memo } from "../lib/memos";
import { MemoDetail } from "./MemoDetail";
import { MemoEditor } from "./MemoEditor";

type StoredMemoProps = {
  id: string;
  /** 예시 메모. 이 브라우저에서 고친 적이 없으면 이것을 보인다. */
  fallback?: Memo;
  /** true면 수정 화면 */
  edit?: boolean;
};

// 이 브라우저에 저장한(또는 고친) 메모의 상세·수정 화면.
export function StoredMemoDetail({ id, fallback, edit = false }: StoredMemoProps) {
  const isClient = useIsClient();
  const memo = useStoredMemos().find((m) => m.id === id) ?? fallback;

  if (!isClient) return <div className="flex flex-1" />;
  if (memo) return edit ? <MemoEditor memo={memo} /> : <MemoDetail memo={memo} />;

  return (
    <div className="flex flex-1 flex-col gap-16 px-16 pt-48 pb-34">
      <nav className="flex items-center">
        <IconButton icon="chevron-left" label="뒤로 가기" href="/" />
      </nav>
      <Card variant="content">
        <h1 className="text-title-md text-text-primary">메모를 찾을 수 없어요</h1>
        <p className="text-body-md text-text-secondary">
          이 브라우저에 저장된 메모가 아니거나 지워진 메모예요.
        </p>
      </Card>
    </div>
  );
}
