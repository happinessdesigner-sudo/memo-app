import { countChars, type Block, type Inline, type Memo } from "../lib/memos";
import { Badge } from "./Badge";
import { ButtonPrimary } from "./ButtonPrimary";
import { Card } from "./Card";
import { Drawing } from "./Drawing";
import { IconButton } from "./IconButton";

function InlineText({ content }: { content: Inline[] }) {
  return content.map((c, i) =>
    typeof c === "string" ? (
      c
    ) : (
      <strong key={i} className="text-text-primary">
        {c.strong}
      </strong>
    ),
  );
}

function BodyBlock({ block }: { block: Block }) {
  switch (block.type) {
    case "heading":
      return <h2 className="text-title-lg text-text-primary">{block.text}</h2>;
    case "subheading":
      return <h3 className="text-title-md text-text-primary">{block.text}</h3>;
    case "paragraph":
      return (
        <p className="text-body-md whitespace-pre-line text-text-secondary">
          <InlineText content={block.content} />
        </p>
      );
    case "list":
      // 본문의 목록 한 줄. 앞에 점이 붙고 글이 길면 다음 줄로 이어진다.
      return (
        <ul className="flex flex-col gap-4">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-8 text-body-md text-text-secondary">
              <span aria-hidden="true">•</span>
              <span className="min-w-0 flex-1 whitespace-pre-line">
                <InlineText content={item} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "drawing":
      return <Drawing paths={block.paths} />;
  }
}

export function MemoDetail({ memo }: { memo: Memo }) {
  return (
    <div className="flex flex-1 flex-col gap-16 px-16 pt-48 pb-34">
      <nav className="flex items-center justify-between">
        <IconButton icon="chevron-left" label="뒤로 가기" href="/" />
        <div className="flex">
          <IconButton icon="pin" label={memo.pinned ? "고정 풀기" : "고정하기"} />
          <IconButton icon="share" label="공유하기" />
          <IconButton icon="more" label="더보기" />
        </div>
      </nav>

      <main className="flex flex-1 flex-col">
        <Card variant="content">
          <div className="flex items-center gap-8">
            <Badge label={memo.category} color={memo.label} />
            <p className="text-caption-sm whitespace-nowrap text-text-muted">{memo.createdAt}</p>
          </div>
          <h1 className="text-heading-lg text-text-primary">{memo.title}</h1>
          <hr className="border-border-default" />
          <article className="flex flex-col gap-12">
            {memo.body.map((block, i) => (
              <BodyBlock key={i} block={block} />
            ))}
          </article>
          <p className="text-caption-sm text-text-muted">
            {countChars(memo.body)}자 · {memo.updatedAt} 수정
          </p>
        </Card>
      </main>

      <div className="sticky bottom-34">
        <ButtonPrimary label="수정하기" href={`/memos/${memo.id}/edit`} />
      </div>
    </div>
  );
}
