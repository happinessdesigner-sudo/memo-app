import Link from "next/link";
import type { Memo } from "../lib/memos";
import { DrawingSvg } from "./Drawing";
import { Icon } from "./Icon";
import { labelClass } from "./labelClass";

// 메모 목록의 한 줄. 미리보기는 1줄까지 보이고 넘치면 말줄임. 누르면 메모 상세로 이동한다.
// 손글씨가 있으면 왼쪽 칸에 메모 아이콘 대신 첫 손글씨를 작게 보인다.
export function MemoItem({ memo }: { memo: Memo }) {
  const drawing = memo.body.find((b) => b.type === "drawing");
  return (
    <Link href={`/memos/${memo.id}`} className="flex w-full items-center gap-16 px-20 py-12">
      <span
        className={`flex box-size-44 shrink-0 items-center justify-center overflow-clip rounded-sm ${labelClass[memo.label]}`}
      >
        {drawing ? (
          <DrawingSvg paths={drawing.paths} className="box-size-44" />
        ) : (
          <Icon name="note" size={22} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-4">
        <span className="text-title-md text-text-primary">{memo.title}</span>
        <span className="truncate text-body-sm text-text-secondary">{memo.preview}</span>
      </span>
      <span className="shrink-0 text-caption-sm whitespace-nowrap text-text-muted">{memo.date}</span>
    </Link>
  );
}
