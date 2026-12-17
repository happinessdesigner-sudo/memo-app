// 시안의 예시 메모. 저장 기능을 만들 때 실제 데이터로 바꾼다.

export type MemoLabel = "blue" | "green" | "orange" | "pink";
export type MemoCategory = "업무" | "개인" | "아이디어";

/** 문단 안의 글. { strong }은 굵게 강조한 부분이다. */
export type Inline = string | { strong: string };

/** 본문 덩어리 */
export type Block =
  | { type: "heading"; text: string }
  | { type: "subheading"; text: string }
  | { type: "paragraph"; content: Inline[] }
  | { type: "list"; items: Inline[][] }
  /** 손글씨. paths는 DRAWING_WIDTH × DRAWING_HEIGHT 판 위의 SVG 선 모양(d)들이다. */
  | { type: "drawing"; paths: string[] };

/** 손글씨 판의 좌표 크기 (가로:세로 = 4:3) */
export const DRAWING_WIDTH = 400;
export const DRAWING_HEIGHT = 300;

export type Memo = {
  id: string;
  title: string;
  preview: string;
  /** 목록에 보이는 짧은 날짜 */
  date: string;
  /** 상세에 보이는 작성 시각 */
  createdAt: string;
  /** 상세 아래에 보이는 수정 시각 */
  updatedAt: string;
  label: MemoLabel;
  category: MemoCategory;
  pinned: boolean;
  body: Block[];
};

export const categories: MemoCategory[] = ["업무", "개인", "아이디어"];
export const labels: MemoLabel[] = ["blue", "green", "orange", "pink"];

/** 서식 없는 목록 줄들 */
function plainItems(...items: string[]): Inline[][] {
  return items.map((text) => [text]);
}

/** 서식을 뺀 글자만 */
export function inlineText(content: Inline[]): string {
  return content.map((c) => (typeof c === "string" ? c : c.strong)).join("");
}

/** 목록에 보일 미리보기 한 줄: 제목이 아닌 첫 덩어리의 글 */
export function previewOf(body: Block[]): string {
  const block = body.find((b) => b.type === "paragraph" || b.type === "list") ?? body[0];
  if (!block) return "";
  const text =
    block.type === "paragraph"
      ? inlineText(block.content)
      : block.type === "list"
        ? block.items.map(inlineText).join(", ")
        : block.type === "drawing"
          ? "손글씨 메모"
          : block.text;
  return text.split("\n")[0];
}

export const sampleMemos: Memo[] = [
  {
    id: "design-review",
    title: "디자인 리뷰 회의록",
    preview: "검수 기준과 다음 할 일 정리",
    date: "오늘",
    createdAt: "10월 30일 오전 9:12",
    updatedAt: "오늘 오전 9:12",
    label: "blue",
    category: "업무",
    pinned: true,
    body: [
      { type: "heading", text: "회의 요약" },
      {
        type: "paragraph",
        content: [
          "홈 화면 시안을 함께 보며 ",
          { strong: "검수 기준을 세 가지로" },
          " 정리했다. 다음 시안부터 바로 적용한다.",
        ],
      },
      { type: "subheading", text: "정한 기준" },
      {
        type: "list",
        items: plainItems(
          "색과 간격은 모두 변수로 연결",
          "같은 모양은 컴포넌트로 재사용",
          "한글은 Noto Sans KR로 통일",
        ),
      },
      { type: "subheading", text: "다음 할 일" },
      {
        type: "paragraph",
        content: [
          { strong: "금요일까지" },
          " 상세 화면과 작성 화면을\n같은 기준으로 점검해 온다.",
        ],
      },
    ],
  },
  {
    id: "hiking",
    title: "주말 등산 준비",
    preview: "물 두 병, 간식, 바람막이 챙기기",
    date: "어제",
    createdAt: "10월 29일 오후 8:40",
    updatedAt: "어제 오후 8:40",
    label: "green",
    category: "개인",
    pinned: true,
    body: [
      { type: "subheading", text: "챙길 것" },
      { type: "list", items: plainItems("물 두 병", "간식", "바람막이") },
      { type: "paragraph", content: [{ strong: "토요일 아침 7시" }, " 출발."] },
    ],
  },
  {
    id: "groceries",
    title: "장보기 목록",
    preview: "우유, 계란, 사과, 커피 원두",
    date: "오늘",
    createdAt: "10월 30일 오전 8:05",
    updatedAt: "오늘 오전 8:05",
    label: "pink",
    category: "개인",
    pinned: false,
    body: [{ type: "list", items: plainItems("우유", "계란", "사과", "커피 원두") }],
  },
  {
    id: "app-icon",
    title: "앱 아이콘 아이디어",
    preview: "메모지 모서리가 접힌 모양",
    date: "오늘",
    createdAt: "10월 30일 오전 7:30",
    updatedAt: "오늘 오전 7:30",
    label: "orange",
    category: "아이디어",
    pinned: false,
    body: [
      {
        type: "paragraph",
        content: [{ strong: "메모지 모서리가 접힌 모양" }, "으로 그려 본다."],
      },
    ],
  },
  {
    id: "books",
    title: "읽을 책",
    preview: "디자인 시스템 책 두 권",
    date: "어제",
    createdAt: "10월 29일 오후 10:15",
    updatedAt: "어제 오후 10:15",
    label: "green",
    category: "개인",
    pinned: false,
    body: [{ type: "paragraph", content: ["디자인 시스템 책 두 권 사서 읽기."] }],
  },
];

export function getMemo(id: string): Memo | undefined {
  return sampleMemos.find((m) => m.id === id);
}

/** 본문 글자 수 (공백 포함) */
export function countChars(body: Block[]): number {
  return body
    .map((b) => {
      if (b.type === "paragraph") {
        return inlineText(b.content);
      }
      if (b.type === "list") return b.items.map(inlineText).join("");
      if (b.type === "drawing") return "";
      return b.text;
    })
    .join("")
    .replace(/\n/g, "").length;
}

// 시안의 머리글 문구
export const sampleSummary = {
  dateLine: "10월 30일 금요일 My Birthday",
  totalCount: 128,
};
