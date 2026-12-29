import type { PluginClientContext } from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { useRef } from "react";
import { Platform } from "react-native";
import { ChatLocator, type Direction, jumpPromptNative } from "./client/native";
import { jumpPrompt, trackPress } from "./client/web";

function JumpPill({ direction, icon, title }: { direction: Direction; icon: string; title: string }) {
  const locator = useRef<ChatLocator>(null);
  const jump = () =>
    Platform.OS === "web" ? jumpPrompt(direction) : jumpPromptNative(locator.current, direction);
  return (
    <>
      <ChatLocator ref={locator} />
      <ComposerPill icon={icon} label="" title={title} onPress={jump} />
    </>
  );
}

function PrevPrompt() {
  return <JumpPill direction="up" icon="ArrowUp" title="Previous prompt" />;
}

function NextPrompt() {
  return <JumpPill direction="down" icon="ArrowDown" title="Next prompt, or the end of the chat" />;
}

export default function contribute(client: PluginClientContext) {
  const stopTracking = trackPress();
  const stopPrev = client.addComposerPillItem({ id: "prev-prompt", title: "Previous prompt", Component: PrevPrompt });
  const stopNext = client.addComposerPillItem({ id: "next-prompt", title: "Next prompt", Component: NextPrompt });
  return () => {
    stopNext();
    stopPrev();
    stopTracking();
  };
}
