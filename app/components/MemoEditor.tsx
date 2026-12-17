"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { blocksToHtml, drawingToHtml, htmlToBlocks } from "../lib/editorHtml";
import {
  clearDraft,
  loadDraft,
  saveDraft,
  saveMemo,
  updateMemo,
  useIsClient,
  type Draft,
} from "../lib/memoStore";
import { categories, labels, type Memo, type MemoCategory, type MemoLabel } from "../lib/memos";
import { useSpeechInput } from "../lib/useSpeechInput";
import { ButtonPrimary } from "./ButtonPrimary";
import { Chip } from "./Chip";
import { FormatButton } from "./FormatButton";
import { HandwritingPad } from "./HandwritingPad";
import { IconButton } from "./IconButton";
import { LabelDot } from "./LabelDot";

const NEW_DRAFT: Draft = { title: "", category: "업무", label: "blue", body: [] };
const AUTOSAVE_DELAY = 600;

type BlockFormat = "p" | "h2" | "h3" | "ul";

// 이 페이지에서 처음 한 번만 확인하는 값 (화면 이동으로 다시 열면 false)
let checkedFirstLoad = false;

/**
 * 작성 화면에서 새로고침한 경우에만 true.
 * "새 메모 쓰기"로 열거나 주소로 처음 들어오면 빈 화면에서 시작한다.
 */
function isReloadOfThisPage(): boolean {
  if (checkedFirstLoad) return false;
  checkedFirstLoad = true;
  const nav = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  return nav?.type === "reload" && new URL(nav.name).pathname === location.pathname;
}

type MemoEditorProps = {
  /** 주면 이 메모를 고치는 화면, 없으면 새 메모 쓰는 화면 */
  memo?: Memo;
};

// 작성·수정 화면. 초안은 이 브라우저에 저장하므로 브라우저에서만 그린다.
export function MemoEditor({ memo }: MemoEditorProps) {
  const isClient = useIsClient();
  if (!isClient) return <div className="flex flex-1" />;
  return <EditorForm memo={memo} />;
}

function EditorForm({ memo }: MemoEditorProps) {
  const router = useRouter();
  const memoId = memo?.id;
  const [initial] = useState(() => (isReloadOfThisPage() ? loadDraft(memoId) : null));
  const start: Draft =
    initial ??
    (memo
      ? { title: memo.title, category: memo.category, label: memo.label, body: memo.body }
      : NEW_DRAFT);
  // 저장하거나 뒤로 갈 곳
  const backHref = memo ? `/memos/${memo.id}` : "/";

  // 새로 연 경우에는 지난 초안을 지워서 나중에 섞이지 않게 한다
  useEffect(() => {
    if (initial === null) clearDraft(memoId);
  }, [initial, memoId]);

  const [title, setTitle] = useState(start.title);
  const [category, setCategory] = useState<MemoCategory>(start.category);
  const [label, setLabel] = useState<MemoLabel>(start.label);
  const [isEmpty, setIsEmpty] = useState(start.body.length === 0);
  const [saved, setSaved] = useState(initial !== null);
  const [format, setFormat] = useState<{ bold: boolean; block: BlockFormat }>({
    bold: false,
    block: "p",
  });

  const editorRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  // 자동 저장 타이머에서 읽을 최신 값
  const draftRef = useRef<Draft>({ ...start });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── 자동 저장 ──
  const scheduleSave = (patch: Partial<Draft> = {}) => {
    draftRef.current = { ...draftRef.current, ...patch };
    setSaved(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      saveDraft(draftRef.current, memoId);
      setSaved(true);
    }, AUTOSAVE_DELAY);
  };

  // 화면을 떠날 때 저장 못 한 초안이 있으면 바로 저장
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        saveDraft(draftRef.current, memoId);
      }
    };
  }, [memoId]);

  // 편집 칸 첫 내용 (초안이 있으면 이어서 쓴다)
  useEffect(() => {
    const el = editorRef.current;
    if (el) el.innerHTML = blocksToHtml(draftRef.current.body);
  }, []);

  // ── 커서 위치의 서식 표시 ──
  useEffect(() => {
    const update = () => {
      const el = editorRef.current;
      const node = document.getSelection()?.anchorNode;
      if (!el || !node || !el.contains(node)) return;
      const element = node instanceof Element ? node : node.parentElement;
      const block: BlockFormat = element?.closest("li")
        ? "ul"
        : element?.closest("h1, h2")
          ? "h2"
          : element?.closest("h3, h4")
            ? "h3"
            : "p";
      setFormat({ bold: document.queryCommandState("bold"), block });
    };
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  const handleBodyInput = () => {
    const el = editorRef.current;
    if (!el) return;
    const body = htmlToBlocks(el);
    setIsEmpty(body.length === 0 && !el.querySelector("li, h2, h3"));
    scheduleSave({ body });
  };

  // ── 커서 ──
  // 편집 칸 밖에 커서가 있으면 본문 끝으로 옮긴다
  const ensureCaret = () => {
    const el = editorRef.current;
    if (!el) return;
    const selection = document.getSelection();
    el.focus();
    if (selection && selection.anchorNode && el.contains(selection.anchorNode)) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  // ── 음성 입력: 확정된 말을 커서 자리에 넣는다 ──
  const speech = useSpeechInput((text) => {
    ensureCaret();
    const node = document.getSelection()?.anchorNode;
    const offset = document.getSelection()?.anchorOffset ?? 0;
    const before = node?.nodeType === Node.TEXT_NODE ? (node.textContent ?? "").slice(0, offset) : "";
    // 앞 글자와 붙지 않게 띄어 쓴다
    document.execCommand("insertText", false, before && !/\s$/.test(before) ? ` ${text}` : text);
    handleBodyInput();
  });

  // ── 손글씨: 판을 열 때 커서 자리를 기억했다가 그 문단 다음에 넣는다 ──
  const [drawing, setDrawing] = useState(false);
  const drawAfterRef = useRef<Node | null>(null);

  const openDrawing = () => {
    const el = editorRef.current;
    const node = document.getSelection()?.anchorNode ?? null;
    let block: Node | null = el && node && el.contains(node) && node !== el ? node : null;
    while (block && block.parentNode !== el) block = block.parentNode;
    drawAfterRef.current = block;
    speech.stop();
    setDrawing(true);
  };

  const insertDrawing = (paths: string[]) => {
    const el = editorRef.current;
    setDrawing(false);
    if (!el) return;
    const holder = document.createElement("div");
    holder.innerHTML = drawingToHtml(paths);
    const figure = holder.firstElementChild!;
    const after = drawAfterRef.current;
    // 빈 첫 문단 하나뿐이면 그 자리를 손글씨로 바꾼다
    const onlyEmpty =
      el.childNodes.length === 1 && el.firstElementChild?.tagName === "P" && !el.textContent?.trim();
    if (onlyEmpty) el.replaceChildren(figure);
    else if (after && after.parentNode === el) el.insertBefore(figure, after.nextSibling);
    else el.appendChild(figure);
    // 손글씨 다음에 이어 쓸 빈 문단
    const next = figure.nextElementSibling;
    if (!next || next.tagName !== "P") {
      const p = document.createElement("p");
      p.appendChild(document.createElement("br"));
      el.insertBefore(p, figure.nextSibling);
    }
    const range = document.createRange();
    range.setStart(figure.nextElementSibling!, 0);
    range.collapse(true);
    el.focus();
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);
    handleBodyInput();
  };

  const run = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    handleBodyInput();
  };

  const toggleBlock = (tag: "h2" | "h3") => {
    if (format.block === tag) return run("formatBlock", "<p>");
    if (format.block === "ul") run("insertUnorderedList"); // 목록에서 먼저 빼낸다
    run("formatBlock", `<${tag}>`);
  };

  // ── 저장 ──
  const handleSave = () => {
    const el = editorRef.current;
    if (!title.trim()) {
      titleRef.current?.focus();
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    const draft: Draft = {
      title: title.trim(),
      category,
      label,
      body: el ? htmlToBlocks(el) : draftRef.current.body,
    };
    if (memo) updateMemo(memo, draft);
    else saveMemo(draft);
    clearDraft(memoId);
    // 고친 경우에는 수정 화면을 기록에서 빼고 메모 화면으로 돌아간다
    if (memo) router.replace(backHref);
    else router.push(backHref);
  };

  return (
    <div className="flex flex-1 flex-col gap-16 px-16 pt-48 pb-34">
      <nav className="flex items-center justify-between">
        <IconButton icon="chevron-left" label="뒤로 가기" href={backHref} />
        <p className="text-caption-sm whitespace-nowrap text-text-muted" aria-live="polite">
          {saved ? "자동 저장됨" : ""}
        </p>
      </nav>

      <main className="flex flex-1 flex-col gap-12">
        {/* 제목 입력 칸. 입력 중에는 파란 테두리를 보인다. */}
        <div className="flex flex-col gap-4 rounded-lg bg-surface-card px-20 py-16 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary">
          <label htmlFor="memo-title" className="text-caption-sm text-text-muted">
            제목
          </label>
          <input
            id="memo-title"
            ref={titleRef}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              scheduleSave({ title: e.target.value });
            }}
            placeholder="제목을 입력하세요"
            autoComplete="off"
            className="w-full bg-surface-card text-title-md text-text-primary outline-none placeholder:text-text-muted"
          />
        </div>

        <div className="flex flex-col gap-12 px-8 py-4">
          <div className="flex items-center gap-8" role="group" aria-labelledby="category-label">
            <span id="category-label" className="text-caption-sm whitespace-nowrap text-text-muted">
              분류
            </span>
            {categories.map((c) => (
              <Chip
                key={c}
                label={c}
                selected={category === c}
                onClick={() => {
                  setCategory(c);
                  scheduleSave({ category: c });
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-8" role="group" aria-labelledby="color-label">
            <span id="color-label" className="text-caption-sm whitespace-nowrap text-text-muted">
              색
            </span>
            {labels.map((l) => (
              <LabelDot
                key={l}
                color={l}
                selected={label === l}
                onClick={() => {
                  setLabel(l);
                  scheduleSave({ label: l });
                }}
              />
            ))}
          </div>
        </div>

        {/* 본문 편집 칸 */}
        <div className="flex flex-col overflow-clip rounded-lg bg-surface-card focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary">
          <div className="flex items-center gap-4 px-12 py-8" role="toolbar" aria-label="서식">
            <FormatButton
              label="B"
              ariaLabel="굵게"
              active={format.bold}
              onApply={() => run("bold")}
            />
            <FormatButton label="제목" active={format.block === "h2"} onApply={() => toggleBlock("h2")} />
            <FormatButton
              label="소제목"
              active={format.block === "h3"}
              onApply={() => toggleBlock("h3")}
            />
            <FormatButton
              label="목록"
              active={format.block === "ul"}
              onApply={() => run("insertUnorderedList")}
            />
            <div className="ml-auto flex items-center gap-4">
              {speech.supported && (
                <FormatButton
                  label={speech.listening ? "음성 입력 끄기" : "음성 입력"}
                  icon="mic"
                  active={speech.listening}
                  onApply={() => {
                    if (!speech.listening) ensureCaret();
                    speech.toggle();
                  }}
                />
              )}
              <FormatButton
                label="손글씨"
                icon="pen"
                active={drawing}
                onApply={() => (drawing ? setDrawing(false) : openDrawing())}
              />
            </div>
          </div>
          {(speech.listening || speech.error) && (
            <p className="px-20 pb-8 text-caption-sm text-text-muted" aria-live="polite">
              {speech.error || speech.interim || "듣고 있어요. 말을 마치면 마이크를 다시 눌러 주세요."}
            </p>
          )}
          {drawing && (
            <>
              <hr className="border-border-default" />
              <HandwritingPad onInsert={insertDrawing} onCancel={() => setDrawing(false)} />
            </>
          )}
          <hr className="border-border-default" />
          <div className="relative">
            {isEmpty && (
              <p
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 px-20 py-16 text-body-md text-text-muted"
              >
                내용을 입력하세요
              </p>
            )}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label="본문"
              onFocus={() => document.execCommand("defaultParagraphSeparator", false, "p")}
              onInput={handleBodyInput}
              onPaste={(e) => {
                // 다른 곳의 서식은 버리고 글자만 붙인다
                e.preventDefault();
                document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
              }}
              // 브라우저가 목록 등을 p/div로 한 번 더 감싸도 줄 간격이 같도록 감싼 칸은 없는 셈 친다.
              // 목록 줄은 점을 왼쪽에 고정하고 글을 space/12만큼 들여서, 글이 길어도 점 오른쪽에서 줄을 바꾼다.
              className="flex flex-col gap-8 px-20 py-16 text-body-md text-text-secondary outline-none [&_:is(p,div):has(ul,ol,h2,h3,p,div)]:contents [&_b]:text-text-primary [&_figure]:m-0 [&_figure]:overflow-clip [&_figure]:rounded-md [&_figure]:bg-surface-page [&_figure]:text-text-primary [&_svg]:block [&_svg]:w-full [&_h2]:text-title-lg [&_h2]:text-text-primary [&_h3]:text-title-md [&_h3]:text-text-primary [&_li]:relative [&_li]:pl-12 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:content-['•'] [&_strong]:text-text-primary [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-4"
            />
          </div>
        </div>
      </main>

      <div className="sticky bottom-34">
        <ButtonPrimary label="저장하기" onClick={handleSave} />
      </div>
    </div>
  );
}
