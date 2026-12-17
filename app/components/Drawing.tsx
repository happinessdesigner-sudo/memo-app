import { DRAWING_HEIGHT, DRAWING_WIDTH } from "../lib/memos";

type DrawingSvgProps = {
  paths: string[];
  /** 읽어 줄 이름. 없으면 꾸밈으로 보고 읽지 않는다. */
  label?: string;
  className?: string;
};

// 손글씨 그림만. 선은 글자색을 따르고, 칸에 맞춰 비율을 지키며 줄어든다.
export function DrawingSvg({ paths, label, className = "" }: DrawingSvgProps) {
  return (
    <svg
      viewBox={`0 0 ${DRAWING_WIDTH} ${DRAWING_HEIGHT}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

// 메모 본문의 손글씨 한 장.
export function Drawing({ paths }: { paths: string[] }) {
  return (
    <figure className="m-0 overflow-clip rounded-md bg-surface-page text-text-primary">
      <DrawingSvg paths={paths} label="손글씨" className="block w-full" />
    </figure>
  );
}
