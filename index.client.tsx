import type { PluginClientContext } from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { jumpPrompt, trackPress } from "./client/web";

function PrevPrompt() {
  return <ComposerPill icon="ArrowUp" label="" title="Previous prompt" onPress={() => jumpPrompt("up")} />;
}

function NextPrompt() {
  return <ComposerPill icon="ArrowDown" label="" title="Next prompt, or the end of the chat" onPress={() => jumpPrompt("down")} />;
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
