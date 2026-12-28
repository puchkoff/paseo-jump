import { Platform } from "react-native";

// The only DOM access in the plugin. The SDK has no chat scroll API, so this finds the chat by its
// user-message testID (packages/app/src/components/message.tsx in the Paseo app).
const USER_MESSAGE = '[data-testid="user-message"]';

type El = {
  parentElement: El | null;
  querySelectorAll(selector: string): ArrayLike<El>;
  getBoundingClientRect(): { top: number };
  scrollIntoView(options: { block: "start"; behavior: "smooth" }): void;
};
declare const document: {
  addEventListener(type: "pointerdown", fn: (event: { target: El | null }) => void, capture?: boolean): void;
  removeEventListener(type: "pointerdown", fn: (event: { target: El | null }) => void, capture?: boolean): void;
};

let lastPress: El | null = null;

// Remember where the pill was pressed: that locates the chat that owns it when several are open.
export function trackPress(): () => void {
  if (Platform.OS !== "web" || typeof document === "undefined") return () => {};
  const onDown = (event: { target: El | null }) => {
    lastPress = event.target;
  };
  document.addEventListener("pointerdown", onDown, true);
  return () => document.removeEventListener("pointerdown", onDown, true);
}

// Returns false when there is nothing to scroll to (native app, or no prompt rendered).
export function scrollToLatestPrompt(): boolean {
  if (Platform.OS !== "web") return false;
  for (let node = lastPress?.parentElement ?? null; node; node = node.parentElement) {
    const messages = node.querySelectorAll(USER_MESSAGE);
    if (!messages.length) continue;
    // Lowest on screen is the latest, whatever order the list renders its rows in.
    let latest = messages[0];
    for (let i = 1; i < messages.length; i++) {
      if (messages[i].getBoundingClientRect().top > latest.getBoundingClientRect().top) latest = messages[i];
    }
    latest.scrollIntoView({ block: "start", behavior: "smooth" });
    return true;
  }
  return false;
}
