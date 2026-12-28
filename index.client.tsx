import type { PluginClientContext } from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { scrollToLatestPrompt, trackPress } from "./client/web";

function LatestPromptPill() {
  return (
    <ComposerPill
      icon="ArrowUpToLine"
      label="My prompt"
      title="Scroll to my latest prompt"
      onPress={() => {
        scrollToLatestPrompt();
      }}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  const stopTracking = trackPress();
  const stopPill = client.addComposerPillItem({ id: "latest-prompt", title: "Latest prompt", Component: LatestPromptPill });
  return () => {
    stopPill();
    stopTracking();
  };
}
