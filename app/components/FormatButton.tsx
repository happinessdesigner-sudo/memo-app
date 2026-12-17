import { Icon, type IconName } from "./Icon";

type FormatButtonProps = {
  label: string;
  /** 화면에 읽어 줄 이름 (label이 "B"처럼 짧을 때) */
  ariaLabel?: string;
  /** 주면 글자 대신 아이콘을 보인다 (label은 읽어 줄 이름이 된다) */
  icon?: IconName;
  active: boolean;
  /** 켜고 끄는 버튼이 아니면 false (예: "넣기") */
  toggle?: boolean;
  onApply: () => void;
};

// 서식 버튼. 커서가 있는 글자의 서식이면 active로 보인다.
export function FormatButton({
  label,
  ariaLabel,
  icon,
  active,
  toggle = true,
  onApply,
}: FormatButtonProps) {
  return (
    <button
      type="button"
      aria-label={icon ? label : ariaLabel}
      aria-pressed={toggle ? active : undefined}
      // 누르는 순간 편집 칸의 선택 영역이 풀리지 않게 한다
      onMouseDown={(e) => {
        e.preventDefault();
        onApply();
      }}
      // 키보드(Enter·Space)로 누른 경우. 마우스로 누르면 detail이 1 이상이다.
      onClick={(e) => {
        if (e.detail === 0) onApply();
      }}
      className={`flex shrink-0 items-center justify-center rounded-sm text-label-md whitespace-nowrap ${
        icon ? "box-size-36" : "h-size-36 px-12"
      } ${active ? "bg-label-blue-soft text-primary" : "text-text-secondary"}`}
    >
      {icon ? <Icon name={icon} size={20} /> : label}
    </button>
  );
}
