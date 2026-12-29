import { Platform } from "react-native";

// Web and desktop only; phones use native.ts. The SDK has no chat scroll API, so this finds the chat by the
// testIDs the Paseo app sets (packages/app/src/components/message.tsx and agent-stream-view).
const CHAT = '[data-testid="agent-chat-scroll"]';
const USER_MESSAGE = '[data-testid="user-message"]';
const TOLERANCE = 8;

type Rect = { top: number };
type El = {
  parentElement: El | null;
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  querySelector(selector: string): El | null;
  querySelectorAll(selector: string): ArrayLike<El>;
  getBoundingClientRect(): Rect;
  scrollTo(options: { top: number; behavior: "smooth" }): void;
};
type PointerEvt = { target: El | null };
declare const document: {
  addEventListener(type: "pointerdown", fn: (event: PointerEvt) => void, capture?: boolean): void;
  removeEventListener(type: "pointerdown", fn: (event: PointerEvt) => void, capture?: boolean): void;
};
declare function getComputedStyle(el: El): { overflowY: string };

let lastPress: El | null = null;

// Remember where a button was pressed: that locates the chat that owns it when several are open.
export function trackPress(): () => void {
  if (Platform.OS !== "web" || typeof document === "undefined") return () => {};
  const onDown = (event: PointerEvt) => {
    lastPress = event.target;
  };
  document.addEventListener("pointerdown", onDown, true);
  return () => document.removeEventListener("pointerdown", onDown, true);
}

function findChat(): El | null {
  for (let node = lastPress; node; node = node.parentElement) {
    const chat = node.querySelector(CHAT);
    if (chat) return chat;
  }
  return null;
}

// The element with the scrollbar: the chat itself, or the nearest scrollable ancestor of a message.
function findScroller(chat: El, message: El | undefined): El {
  for (let node = message ?? null; node && node !== chat.parentElement; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) return node;
  }
  return chat;
}

// "up" goes to the prompt above the viewport top, "down" to the one below it, or the very end.
export function jumpPrompt(direction: "up" | "down"): void {
  if (Platform.OS !== "web") return;
  const chat = findChat();
  if (!chat) return;
  const prompts = Array.from(chat.querySelectorAll(USER_MESSAGE));
  const scroller = findScroller(chat, prompts[0]);
  const viewTop = scroller.getBoundingClientRect().top;
  const offset = (el: El) => el.getBoundingClientRect().top - viewTop;
  let target: El | undefined;
  for (const el of prompts) {
    const y = offset(el);
    if (direction === "up" && y < -TOLERANCE && (!target || y > offset(target))) target = el;
    if (direction === "down" && y > TOLERANCE && (!target || y < offset(target))) target = el;
  }
  if (target) {
    scroller.scrollTo({ top: scroller.scrollTop + offset(target), behavior: "smooth" });
  } else if (direction === "down") {
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
  } else {
    // Older prompts are not rendered yet (the list is virtualized); one page up loads more.
    scroller.scrollTo({ top: Math.max(0, scroller.scrollTop - scroller.clientHeight), behavior: "smooth" });
  }
}
