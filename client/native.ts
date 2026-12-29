import { Component } from "react";
import { StyleSheet } from "react-native";

// iOS and Android have no DOM and the SDK has no chat scroll API, so this walks the React tree from
// the button to the chat's LegendList (packages/app/src/agent-stream/strategy-native.tsx in Paseo).
const CHAT_TEST_ID = "agent-chat-scroll";
const TOLERANCE = 8;

export type Direction = "up" | "down";
type Item = { id: string; kind: string; sender?: unknown };
type ListState = { data: readonly Item[]; scroll: number; scrollLength: number; contentLength: number };
type List = {
  getState(): ListState;
  anchorVisibleContent(options: { key: string; hold: false }): { offset: number } | undefined;
  scrollToKey(options: { key: string; animated: boolean; viewOffset: number }): Promise<void>;
  scrollToOffset(options: { offset: number; animated: boolean }): Promise<void>;
  scrollToEnd(options: { animated: boolean }): Promise<void>;
};
type Fiber = {
  return: Fiber | null;
  child: Fiber | null;
  sibling: Fiber | null;
  alternate: Fiber | null;
  ref: unknown;
  memoizedProps: Record<string, any> | null;
};
type Chat = { fiber: Fiber; list: List };

// Renders nothing; a class instance is the one public handle that leads to its fiber.
export class ChatLocator extends Component {
  render() {
    return null;
  }
}

function chatAt(fiber: Fiber): Chat | null {
  if (fiber.memoizedProps?.testID !== CHAT_TEST_ID) return null;
  const list = (fiber.ref as { current?: List } | null)?.current;
  return typeof list?.scrollToKey === "function" ? { fiber, list } : null;
}

function findBelow(root: Fiber, skip: Fiber | null): Chat | null {
  const stack: Fiber[] = root.child ? [root.child] : [];
  while (stack.length) {
    const fiber = stack.pop()!;
    if (fiber.sibling) stack.push(fiber.sibling);
    if (fiber === skip || fiber === skip?.alternate) continue;
    const chat = chatAt(fiber);
    if (chat) return chat;
    if (fiber.child) stack.push(fiber.child);
  }
  return null;
}

// The nearest ancestor holding a chat list is the chat that owns the button.
function findChat(locator: ChatLocator | null): Chat | null {
  let from: Fiber | null = null;
  let node = (locator as unknown as { _reactInternals?: Fiber } | null)?._reactInternals ?? null;
  for (; node; from = node, node = node.return) {
    // React keeps two copies of each fiber and either may be the stale one.
    const chat = findBelow(node, from) ?? (node.alternate && findBelow(node.alternate, from));
    if (chat) return chat;
  }
  return null;
}

function scrollEvent(list: List) {
  const { scroll, scrollLength, contentLength } = list.getState();
  return {
    nativeEvent: {
      contentOffset: { x: 0, y: scroll },
      contentSize: { width: 0, height: contentLength },
      layoutMeasurement: { width: 0, height: scrollLength },
      velocity: { x: 0, y: 0 },
    },
  };
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// While the chat follows its end it pulls any scroll back down. Reporting the jump as a finger drag
// stops that, and lets the chat load older history at its start.
async function asDrag({ fiber, list }: Chat, scroll: () => Promise<void>): Promise<void> {
  fiber.memoizedProps?.onScrollBeginDrag?.(scrollEvent(list));
  try {
    // Let the end pin unmount before scrolling.
    await wait(32);
    // A newer press can supersede a scroll, so never wait on its promise alone.
    await Promise.race([scroll(), wait(1000)]);
    await wait(50);
  } finally {
    fiber.memoizedProps?.onScrollEndDrag?.(scrollEvent(list));
  }
}

function scrollToEnd({ fiber, list }: Chat): void {
  for (let node: Fiber | null = fiber; node; node = node.return) {
    const viewport = node.memoizedProps?.viewportRef?.current;
    if (typeof viewport?.scrollToBottom === "function") {
      viewport.scrollToBottom("jump-to-bottom");
      return;
    }
  }
  void list.scrollToEnd({ animated: true });
}

export async function jumpPromptNative(locator: ChatLocator | null, direction: Direction): Promise<void> {
  const chat = findChat(locator);
  // Paseo shows a thrown error as a toast.
  if (!chat) throw new Error("Prompt jump: this Paseo version has a different chat list");
  const { list, fiber } = chat;
  // Space the chat keeps clear under a floating header.
  const inset = Number(StyleSheet.flatten(fiber.memoizedProps?.contentContainerStyle)?.paddingTop) || 0;
  const distance = (id: string) => {
    const anchor = list.anchorVisibleContent({ key: id, hold: false });
    return anchor ? -anchor.offset - inset : null;
  };

  let target: { id: string; y: number } | null = null;
  for (const item of list.getState().data) {
    // Messages from other agents share the kind and carry a sender.
    if (item.kind !== "user_message" || item.sender) continue;
    const y = distance(item.id);
    if (y === null) continue;
    if (direction === "up" && y < -TOLERANCE && (!target || y > target.y)) target = { id: item.id, y };
    if (direction === "down" && y > TOLERANCE && (!target || y < target.y)) target = { id: item.id, y };
  }

  if (!target) {
    if (direction === "down") return scrollToEnd(chat);
    // The start of the loaded history; reaching it makes the chat load older messages.
    return asDrag(chat, () => list.scrollToOffset({ offset: 0, animated: false }));
  }
  const { id } = target;
  // A second pass corrects for rows that had only an estimated height.
  await asDrag(chat, async () => {
    await list.scrollToKey({ key: id, animated: false, viewOffset: inset });
    await wait(50);
    if (Math.abs(distance(id) ?? 0) > TOLERANCE) {
      await list.scrollToKey({ key: id, animated: false, viewOffset: inset });
    }
  });
}
