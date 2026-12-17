// 작성 화면의 편집 칸(HTML) ↔ 메모 본문(Block[]) 바꾸기.
// 편집 칸에서 쓰는 태그: h2(제목) · h3(소제목) · p(문단) · ul/li(목록) · b/strong(굵게) · br(줄바꿈)
// · figure[data-drawing](손글씨, 안에 svg)

import { DRAWING_HEIGHT, DRAWING_WIDTH, type Block, type Inline } from "./memos";

// ── HTML → Block[] ──

function isBold(el: Element): boolean {
  if (el.tagName === "B" || el.tagName === "STRONG") return true;
  const weight = (el as HTMLElement).style?.fontWeight;
  return weight === "bold" || Number(weight) >= 600;
}

function collectInlines(node: Node, bold: boolean, out: Inline[]) {
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent ?? "";
      if (text) out.push(bold ? { strong: text } : text);
    } else if (child instanceof Element) {
      if (child.tagName === "BR") out.push("\n");
      else collectInlines(child, bold || isBold(child), out);
    }
  });
}

/** 이웃한 같은 종류 글을 합치고 끝의 줄바꿈을 지운다 */
function normalize(inlines: Inline[]): Inline[] {
  const merged: Inline[] = [];
  for (const item of inlines) {
    const last = merged[merged.length - 1];
    if (typeof item === "string" && typeof last === "string") {
      merged[merged.length - 1] = last + item;
    } else if (typeof item !== "string" && last !== undefined && typeof last !== "string") {
      merged[merged.length - 1] = { strong: last.strong + item.strong };
    } else {
      merged.push(item);
    }
  }
  const end = merged[merged.length - 1];
  if (typeof end === "string") {
    const trimmed = end.replace(/\n+$/, "");
    if (trimmed) merged[merged.length - 1] = trimmed;
    else merged.pop();
  }
  return merged;
}

function inlinesOf(node: Node): Inline[] {
  const out: Inline[] = [];
  collectInlines(node, false, out);
  return normalize(out);
}

const hasText = (inlines: Inline[]) =>
  inlines.some((c) => (typeof c === "string" ? c : c.strong).trim() !== "");

const BLOCK_TAGS = new Set(["H1", "H2", "H3", "H4", "P", "DIV", "UL", "OL", "FIGURE"]);

export function htmlToBlocks(root: HTMLElement): Block[] {
  const blocks: Block[] = [];
  let loose: Inline[] = []; // 블록 태그 밖에 놓인 글

  const flushLoose = () => {
    const content = normalize(loose);
    if (hasText(content)) blocks.push({ type: "paragraph", content });
    loose = [];
  };

  const walk = (parent: Node) => {
    parent.childNodes.forEach((node) => {
      if (!(node instanceof Element) || !BLOCK_TAGS.has(node.tagName)) {
        if (node instanceof Element && node.tagName === "BR") loose.push("\n");
        else if (node instanceof Element) collectInlines(node, isBold(node), loose);
        else if (node.nodeType === Node.TEXT_NODE && node.textContent)
          loose.push(node.textContent);
        return;
      }
      flushLoose();
      const text = node.textContent?.trim() ?? "";
      switch (node.tagName) {
        case "H1":
        case "H2":
          if (text) blocks.push({ type: "heading", text });
          break;
        case "H3":
        case "H4":
          if (text) blocks.push({ type: "subheading", text });
          break;
        case "UL":
        case "OL": {
          const items = Array.from(node.children)
            .filter((li) => li.tagName === "LI")
            .map(inlinesOf)
            .filter(hasText);
          if (items.length) blocks.push({ type: "list", items });
          break;
        }
        case "FIGURE": {
          const paths = Array.from(node.querySelectorAll("path"))
            .map((p) => p.getAttribute("d") ?? "")
            .filter(Boolean);
          if (node.hasAttribute("data-drawing") && paths.length)
            blocks.push({ type: "drawing", paths });
          break;
        }
        default: {
          // P, DIV: 안에 블록이 있으면 더 들어가고, 없으면 문단
          const nested = Array.from(node.children).some((c) => BLOCK_TAGS.has(c.tagName));
          if (nested) walk(node);
          else {
            const content = inlinesOf(node);
            if (hasText(content)) blocks.push({ type: "paragraph", content });
          }
        }
      }
    });
  };

  walk(root);
  flushLoose();
  return blocks;
}

// ── Block[] → HTML ──

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlinesToHtml(content: Inline[]): string {
  return content
    .map((c) =>
      typeof c === "string"
        ? escapeHtml(c).replace(/\n/g, "<br>")
        : `<b>${escapeHtml(c.strong).replace(/\n/g, "<br>")}</b>`,
    )
    .join("");
}

/** 손글씨 칸. 글자색(currentColor)으로 선을 그려서 밝은·어두운 화면 모두에서 보인다. */
export function drawingToHtml(paths: string[]): string {
  const lines = paths
    .map(
      (d) =>
        `<path d="${escapeHtml(d)}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>`,
    )
    .join("");
  return `<figure contenteditable="false" data-drawing=""><svg viewBox="0 0 ${DRAWING_WIDTH} ${DRAWING_HEIGHT}" role="img" aria-label="손글씨">${lines}</svg></figure>`;
}

export const EMPTY_EDITOR_HTML = "<p><br></p>";

export function blocksToHtml(blocks: Block[]): string {
  if (blocks.length === 0) return EMPTY_EDITOR_HTML;
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
          return `<h2>${escapeHtml(b.text)}</h2>`;
        case "subheading":
          return `<h3>${escapeHtml(b.text)}</h3>`;
        case "paragraph":
          return `<p>${inlinesToHtml(b.content)}</p>`;
        case "list":
          return `<ul>${b.items.map((i) => `<li>${inlinesToHtml(i)}</li>`).join("")}</ul>`;
        case "drawing":
          return drawingToHtml(b.paths);
      }
    })
    .join("");
}
