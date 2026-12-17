// Figma 선 아이콘(원본 24px). 색은 글자색(currentColor)을 따른다.
// 쓰는 곳의 text-* 클래스로 색을 정하고, size로 크기 토큰을 고른다.

const paths = {
  plus: <path d="M12 5V19M5 12H19" />,
  note: (
    <>
      <path d="M7 4H14L18 8V20H7V4Z" />
      <path d="M14 4V8H18M10 12H15M10 16H15" />
    </>
  ),
  pin: (
    <>
      <path d="M9 3.5H15L14.1 8.7L17 12H7L9.9 8.7L9 3.5Z" />
      <path d="M12 12V20" />
    </>
  ),
  share: (
    <path d="M12 4V15M16 8L12 4L8 8M5 14V18C5 18.5304 5.21071 19.0391 5.58579 19.4142C5.96086 19.7893 6.46957 20 7 20H17C17.5304 20 18.0391 19.7893 18.4142 19.4142C18.7893 19.0391 19 18.5304 19 18V14" />
  ),
  // 점 세 개는 선이 아니라 채운 모양
  more: (
    <g fill="currentColor" stroke="none">
      <circle cx="5.5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="18.5" cy="12" r="1.6" />
    </g>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11C5 14.866 8.134 18 12 18C15.866 18 19 14.866 19 11M12 18V21" />
    </>
  ),
  pen: (
    <>
      <path d="M4 20L8.5 19L19 8.5L15.5 5L5 15.5L4 20Z" />
      <path d="M13.5 7L17 10.5" />
    </>
  ),
  "chevron-left": <path d="M15 18L9 12L15 6" />,
  "chevron-right": <path d="M9 6L15 12L9 18" />,
};

const sizeClass = {
  16: "box-size-16",
  20: "box-size-20",
  22: "box-size-22",
  24: "box-size-24",
};

export type IconName = keyof typeof paths;

type IconProps = {
  name: IconName;
  size: keyof typeof sizeClass;
  className?: string;
};

export function Icon({ name, size, className = "" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${sizeClass[size]} ${className}`}
    >
      {paths[name]}
    </svg>
  );
}
