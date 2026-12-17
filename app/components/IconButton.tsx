import Link from "next/link";
import { Icon, type IconName } from "./Icon";

type IconButtonProps = {
  icon: IconName;
  label: string;
  /** 주면 링크, 없으면 버튼 */
  href?: string;
  onClick?: () => void;
};

const className =
  "flex box-size-40 shrink-0 items-center justify-center rounded-sm text-text-primary";

// 아이콘 버튼. 40×40 누르는 영역 가운데에 아이콘을 둔다.
export function IconButton({ icon, label, href, onClick }: IconButtonProps) {
  if (href) {
    return (
      <Link href={href} aria-label={label} className={className}>
        <Icon name={icon} size={24} />
      </Link>
    );
  }
  return (
    <button type="button" aria-label={label} onClick={onClick} className={className}>
      <Icon name={icon} size={24} />
    </button>
  );
}
