import { DRAWING_HEIGHT, DRAWING_WIDTH } from "../lib/memos";

// 손글씨 한 장. 선은 글자색을 따른다.
export function Drawing({ paths }: { paths: string[] }) {
  return (
    <figure className="m-0 overflow-clip rounded-md bg-surface-page text-text-primary">
      <svg viewBox={`0 0 ${DRAWING_WIDTH} ${DRAWING_HEIGHT}`} role="img" aria-label="손글씨" className="block w-full">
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
    </figure>
  );
}
