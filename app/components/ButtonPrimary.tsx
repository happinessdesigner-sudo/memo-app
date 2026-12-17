import Link from "next/link";
import { Icon } from "./Icon";

type ButtonPrimaryProps = {
  label: string;
  /** 앞에 + 아이콘 */
  icon?: boolean;
  /** 주면 링크, 없으면 버튼 */
  href?: string;
  onClick?: () => void;
};

const className =
  "flex w-full items-center justify-center gap-8 rounded-md bg-primary px-24 py-16 text-button-md text-text-on-primary";

// 화면의 주 버튼. 화면마다 하나만 두고 아래쪽에 가로로 꽉 차게 둔다.
// 화면 아래에 붙이는 일은 쓰는 곳에서 감싸서 정한다.
export function ButtonPrimary({ label, icon = false, href, onClick }: ButtonPrimaryProps) {
  const content = (
    <>
      {icon && <Icon name="plus" size={20} />}
      {label}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}
