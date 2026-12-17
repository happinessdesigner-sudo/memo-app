import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

const variantClass = {
  // 목록 카드: 줄마다 자기 안쪽 여백을 가진다 (홈의 고정한 메모, 최근 메모)
  list: "py-8",
  // 글 카드: 카드가 안쪽 여백과 줄 간격을 가진다 (메모 상세)
  content: "gap-12 px-20 py-24",
};

// 흰 배경 카드. 모든 카드는 이 컴포넌트를 쓴다.
export function Card({
  children,
  variant = "list",
}: {
  children: ReactNode;
  variant?: keyof typeof variantClass;
}) {
  return (
    <section
      className={`flex w-full flex-col overflow-clip rounded-xl bg-surface-card ${variantClass[variant]}`}
    >
      {children}
    </section>
  );
}

type CardHeaderProps = {
  title: string;
  /** 고정한 메모 표시 */
  pin?: boolean;
  /** 오른쪽 "전체 보기"가 이동할 주소 */
  actionHref?: string;
};

// 카드 머리글. pin을 켜면 고정 표시가, actionHref를 주면 오른쪽에 전체 보기가 붙는다.
export function CardHeader({ title, pin = false, actionHref }: CardHeaderProps) {
  return (
    <div className="flex h-size-40 w-full items-center gap-4 pt-12 pb-4 pl-20 pr-16">
      {pin && <Icon name="pin" size={16} className="text-primary" />}
      <h2 className="min-w-0 flex-1 text-label-md text-text-primary">{title}</h2>
      {actionHref && (
        <Link
          href={actionHref}
          className="flex shrink-0 items-center gap-4 text-caption-md whitespace-nowrap text-text-muted"
        >
          전체 보기
          <Icon name="chevron-right" size={16} />
        </Link>
      )}
    </div>
  );
}
