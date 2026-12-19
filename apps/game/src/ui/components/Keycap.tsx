import { For, Show } from "solid-js";
import type { ControlHintItem } from "../controls-data";

interface KeycapProps {
  label: string;
  accent?: boolean;
  compact?: boolean;
}

function Keycap(props: KeycapProps) {
  return (
    <kbd
      class="keycap inline-flex items-center justify-center font-mono font-bold leading-none whitespace-nowrap select-none"
      classList={{
        "keycap-accent": Boolean(props.accent),
        "text-[9px] px-1.5 py-0.5": Boolean(props.compact),
        "text-[10px] px-1.5 py-1": !props.compact,
      }}
    >
      {props.label}
    </kbd>
  );
}

interface ControlHintPillProps {
  item: ControlHintItem;
  highlight?: boolean;
  compact?: boolean;
}

export function ControlHintPill(props: ControlHintPillProps) {
  return (
    <span class="inline-flex items-center gap-1 whitespace-nowrap">
      <For each={props.item.keys}>
        {(keyLabel, idx) => (
          <>
            <Show when={idx() > 0}>
              <span class="text-neutral-500 text-[10px]">/</span>
            </Show>
            <Keycap label={keyLabel} accent={Boolean(props.highlight)} compact={props.compact} />
          </>
        )}
      </For>
      <span
        class="whitespace-nowrap"
        classList={{
          "text-amber-300 font-bold": Boolean(props.highlight),
          "text-neutral-300": !props.highlight,
          "text-[10px]": Boolean(props.compact),
          "text-[11px]": !props.compact,
        }}
      >
        {props.item.label}
      </span>
    </span>
  );
}
