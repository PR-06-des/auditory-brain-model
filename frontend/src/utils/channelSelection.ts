import { channels } from "./eeg";

export interface ChannelSelectionProps {
  selectedChannels: string[];
  onToggleChannel: (channel: string) => void;
}

// Use montage order so removing or reordering traces never changes their colours.
const defaultColors: Record<string, string> = {
  T7: "#38bdf8",
  Cz: "#a78bfa",
  T8: "#f59e0b",
};

export const channelColors = Object.fromEntries(
  channels.map((name, index) => [
    name,
    defaultColors[name] ?? `hsl(${(index * 137.508) % 360} 82% 69%)`,
  ]),
);
