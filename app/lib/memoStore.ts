// 저장한 메모와 작성 중인 초안.
// 메모는 Supabase(memos 테이블)에 저장하고, 이 브라우저에도 사본을 둔다.
// 사본 덕분에 화면이 바로 뜨고, 인터넷이 끊겨도 쓸 수 있다. 다시 연결되면 맞춘다.
// 초안은 이 브라우저에만 둔다.
// 브라우저에서만 쓴다 (클라이언트 컴포넌트에서 부른다).

import { useMemo, useSyncExternalStore } from "react";
import { supabase } from "./supabase";
import {
  previewOf,
  type Block,
  type Memo,
  type MemoCategory,
  type MemoLabel,
} from "./memos";

const MEMOS_KEY = "memomemo:memos";
const DRAFT_KEY = "memomemo:draft";
const CHANGE_EVENT = "memomemo:change";

/** 저장 형태. 날짜는 ISO 문자열로 두고 보여 줄 때 "오늘", "어제"로 바꾼다. */
export type StoredMemo = {
  id: string;
  title: string;
  label: MemoLabel;
  category: MemoCategory;
  body: Block[];
  /** 마지막으로 저장한 시각 */
  savedAt: string;
  /** 처음 쓴 시각 (ISO). 없으면 savedAt과 같다. */
  createdAt?: string;
  /** 예시 메모를 고친 경우 원래 작성 시각 문구 */
  createdLabel?: string;
  pinned?: boolean;
};

export type Draft = {
  title: string;
  label: MemoLabel;
  category: MemoCategory;
  body: Block[];
};

// ── 읽기 (useSyncExternalStore용, 같은 값이면 같은 배열을 돌려준다) ──

const EMPTY: StoredMemo[] = [];
let cachedRaw: string | null = null;
let cachedMemos: StoredMemo[] = EMPTY;

function readMemos(): StoredMemo[] {
  const raw = localStorage.getItem(MEMOS_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedMemos = raw ? (JSON.parse(raw) as StoredMemo[]) : EMPTY;
    } catch {
      cachedMemos = EMPTY;
    }
  }
  return cachedMemos;
}

function writeMemos(memos: StoredMemo[]) {
  localStorage.setItem(MEMOS_KEY, JSON.stringify(memos));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  startSync();
  window.addEventListener("storage", onChange); // 다른 탭에서 바뀐 경우
  window.addEventListener(CHANGE_EVENT, onChange); // 이 탭에서 바뀐 경우
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** 저장한 메모들 (최근 것이 앞). 서버에서 그릴 때와 첫 화면에서는 빈 목록이다. */
export function useStoredMemos(): Memo[] {
  const stored = useSyncExternalStore(subscribe, readMemos, () => EMPTY);
  return useMemo(() => stored.map(toMemo), [stored]);
}

/** 브라우저에서 그리는 중인지. 서버와 첫 화면에서는 false다. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

// ── 쓰기 ──

export function saveMemo(draft: Draft): StoredMemo {
  const memo: StoredMemo = {
    id: crypto.randomUUID(),
    ...draft,
    savedAt: new Date().toISOString(),
  };
  writeMemos([memo, ...readMemos()]);
  void pushMemos([memo]);
  return memo;
}

/**
 * 메모를 고쳐 저장한다. 맨 앞(최근)으로 옮긴다.
 * 예시 메모를 고치면 같은 id로 이 브라우저에 저장해서 예시 대신 보인다.
 */
export function updateMemo(memo: Memo, draft: Draft): StoredMemo {
  const memos = readMemos();
  const existing = memos.find((m) => m.id === memo.id);
  const updated: StoredMemo = {
    ...(existing
      ? { ...existing, createdAt: existing.createdAt ?? existing.savedAt }
      : { id: memo.id, createdLabel: memo.createdAt, pinned: memo.pinned }),
    ...draft,
    id: memo.id,
    savedAt: new Date().toISOString(),
  };
  writeMemos([updated, ...memos.filter((m) => m.id !== memo.id)]);
  void pushMemos([updated]);
  return updated;
}

// ── Supabase와 맞추기 ──

type MemoRow = {
  id: string;
  title: string;
  label: MemoLabel;
  category: MemoCategory;
  body: Block[];
  saved_at: string;
  created_at: string | null;
  created_label: string | null;
  pinned: boolean;
};

function toRow(m: StoredMemo): MemoRow {
  return {
    id: m.id,
    title: m.title,
    label: m.label,
    category: m.category,
    body: m.body,
    saved_at: m.savedAt,
    created_at: m.createdAt ?? null,
    created_label: m.createdLabel ?? null,
    pinned: m.pinned ?? false,
  };
}

function fromRow(r: MemoRow): StoredMemo {
  return {
    id: r.id,
    title: r.title,
    label: r.label,
    category: r.category,
    body: r.body,
    savedAt: r.saved_at,
    ...(r.created_at ? { createdAt: r.created_at } : {}),
    ...(r.created_label ? { createdLabel: r.created_label } : {}),
    pinned: r.pinned,
  };
}

const time = (iso: string) => new Date(iso).getTime();

/** 로그인이 없으면 익명으로 로그인한다. 이 브라우저가 한 사용자가 된다. */
// 동시에 불려도 로그인은 한 번만 한다 (익명 사용자가 둘 생기지 않게)
let sessionPromise: Promise<boolean> | null = null;

function ensureSession(): Promise<boolean> {
  sessionPromise ??= signIn().then((ok) => {
    if (!ok) sessionPromise = null; // 실패하면 다음에 다시 해 본다
    return ok;
  });
  return sessionPromise;
}

async function signIn(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return true;
  const { error } = await supabase.auth.signInAnonymously();
  if (error) {
    console.warn("Supabase 익명 로그인 실패: 메모는 이 브라우저에만 저장돼요.", error.message);
    return false;
  }
  return true;
}

/** 메모를 Supabase에 올린다. 실패해도 브라우저 사본은 남고, 다음에 열 때 다시 올린다. */
async function pushMemos(memos: StoredMemo[]) {
  if (memos.length === 0 || !(await ensureSession())) return;
  const { error } = await supabase
    .from("memos")
    .upsert(memos.map(toRow), { onConflict: "user_id,id" });
  if (error) console.warn("Supabase에 메모를 저장하지 못했어요.", error.message);
}

let syncStarted = false;

/**
 * 처음 한 번 Supabase와 맞춘다.
 * 같은 메모는 더 늦게 저장한 쪽을 남기고, 브라우저 쪽이 새것이면 Supabase에 올린다.
 * (전에 브라우저에만 저장한 메모도 이때 Supabase로 옮겨진다.)
 */
function startSync() {
  if (syncStarted) return;
  syncStarted = true;
  void (async () => {
    if (!(await ensureSession())) return;
    const { data, error } = await supabase.from("memos").select("*");
    if (error) {
      console.warn("Supabase에서 메모를 읽지 못했어요.", error.message);
      return;
    }
    const remote = new Map((data as MemoRow[]).map((r) => [r.id, fromRow(r)]));
    const local = readMemos();
    const toPush = local.filter((m) => {
      const r = remote.get(m.id);
      return !r || time(m.savedAt) > time(r.savedAt);
    });
    const merged = new Map(remote);
    for (const m of toPush) merged.set(m.id, m);
    // 맞추는 동안 새로 저장한 메모도 잃지 않게 지금 사본을 다시 읽는다
    for (const m of readMemos()) {
      const cur = merged.get(m.id);
      if (!cur || time(m.savedAt) > time(cur.savedAt)) merged.set(m.id, m);
    }
    writeMemos([...merged.values()].sort((a, b) => time(b.savedAt) - time(a.savedAt)));
    await pushMemos(toPush);
  })();
}

// 초안은 새 메모와 고치는 메모마다 따로 둔다
const draftKey = (memoId?: string) => (memoId ? `${DRAFT_KEY}:${memoId}` : DRAFT_KEY);

export function loadDraft(memoId?: string): Draft | null {
  try {
    const raw = localStorage.getItem(draftKey(memoId));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft, memoId?: string) {
  localStorage.setItem(draftKey(memoId), JSON.stringify(draft));
}

export function clearDraft(memoId?: string) {
  localStorage.removeItem(draftKey(memoId));
}

// ── 보여 줄 형태로 바꾸기 ──

function dayLabel(date: Date, now: Date): string {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(date)) / 86_400_000);
  if (days === 0) return "오늘";
  if (days === 1) return "어제";
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

function timeLabel(date: Date): string {
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${m}`;
}

export function toMemo(stored: StoredMemo): Memo {
  const saved = new Date(stored.savedAt);
  const created = new Date(stored.createdAt ?? stored.savedAt);
  const now = new Date();
  return {
    id: stored.id,
    title: stored.title,
    preview: previewOf(stored.body),
    date: dayLabel(saved, now),
    createdAt:
      stored.createdLabel ??
      `${created.getMonth() + 1}월 ${created.getDate()}일 ${timeLabel(created)}`,
    updatedAt: `${dayLabel(saved, now)} ${timeLabel(saved)}`,
    label: stored.label,
    category: stored.category,
    pinned: stored.pinned ?? false,
    body: stored.body,
  };
}
