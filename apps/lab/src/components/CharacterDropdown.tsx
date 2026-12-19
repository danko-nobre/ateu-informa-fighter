import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { getChapterForOpponent } from "@ateu-informa-fighter/game/game/roster";
import type { SheetKey } from "@ateu-informa-fighter/game/game/types";
import { SPRITE_META } from "@ateu-informa-fighter/game/platform/assets";
import { LAB_CHARACTERS, type LabCharacterEntry } from "../presets";

interface CharacterDropdownProps {
  selectedChar: SheetKey;
  onSelectChar: (id: SheetKey) => void;
}

function describeCharacter(char: LabCharacterEntry): string {
  const meta = SPRITE_META[char.id];
  const grid = `${meta.cols}×${meta.rows}`;
  if (char.isPlayer || !char.opp) return `Jogador • ${grid}`;
  const chapter = getChapterForOpponent(char.opp.id);
  return `Cap. ${chapter.number} (${chapter.title}) • ${grid} • ${char.opp.hp} HP`;
}

export function CharacterDropdown(props: CharacterDropdownProps) {
  const [open, setOpen] = createSignal(false);
  let rootRef: HTMLDivElement | undefined;

  const selectedIndex = createMemo(() => {
    const idx = LAB_CHARACTERS.findIndex((c) => c.id === props.selectedChar);
    return idx >= 0 ? idx : 0;
  });

  const selectedEntry = createMemo(() => LAB_CHARACTERS[selectedIndex()] ?? LAB_CHARACTERS[0]);

  const selectedDescription = createMemo(() => {
    const entry = selectedEntry();
    return entry ? describeCharacter(entry) : "";
  });

  function selectAndClose(id: SheetKey): void {
    props.onSelectChar(id);
    setOpen(false);
  }

  function handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape" && open()) {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (selectedIndex() + 1) % LAB_CHARACTERS.length;
      const entry = LAB_CHARACTERS[next];
      if (entry) props.onSelectChar(entry.id);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = (selectedIndex() - 1 + LAB_CHARACTERS.length) % LAB_CHARACTERS.length;
      const entry = LAB_CHARACTERS[prev];
      if (entry) props.onSelectChar(entry.id);
    }
  }

  onMount(() => {
    function onPointerDown(e: PointerEvent): void {
      if (!open() || !rootRef) return;
      if (e.target instanceof Node && !rootRef.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    onCleanup(() => document.removeEventListener("pointerdown", onPointerDown));
  });

  const currentMeta = createMemo(() => {
    const entry = selectedEntry();
    return entry ? SPRITE_META[entry.id] : SPRITE_META.pedro;
  });

  return (
    <div ref={rootRef} class="relative space-y-1.5" onKeyDown={handleKeyDown}>
      <div class="flex items-center justify-between">
        <h2 class="text-[11px] font-black uppercase tracking-widest text-neutral-400">Lutador</h2>
        <span class="text-[10px] font-mono text-neutral-500">
          {LAB_CHARACTERS.length} lutadores
        </span>
      </div>

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open()}
        onClick={() => setOpen((v) => !v)}
        class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border bg-black/45 transition cursor-pointer text-left"
        classList={{
          "border-amber-400 ring-1 ring-amber-400/40": open(),
          "border-white/15 hover:border-white/30": !open(),
        }}
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <span
            class="w-8 h-8 rounded bg-black/80 border border-white/15 shrink-0 block pixel-art"
            style={{
              "background-image": `url('${currentMeta().url}')`,
              "background-size": `${currentMeta().cols * 100}% ${currentMeta().rows * 100}%`,
              "background-position": "0 0",
            }}
          />
          <div class="min-w-0">
            <div class="text-xs font-black tracking-wide text-amber-300 truncate">
              {selectedEntry()?.opp?.name ?? selectedEntry()?.label}
            </div>
            <div class="text-[10px] font-mono text-neutral-400 truncate">
              {selectedDescription()}
            </div>
          </div>
        </div>

        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          class="w-4 h-4 text-neutral-400 shrink-0 transition-transform"
          classList={{ "rotate-180 text-amber-400": open() }}
          aria-hidden="true"
        >
          <path
            fill-rule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clip-rule="evenodd"
          />
        </svg>
      </button>

      <Show when={open()}>
        <div
          role="listbox"
          class="absolute left-0 right-0 top-full mt-1 z-30 rounded-lg bg-[#0d1016] border border-white/15 shadow-2xl p-1 max-h-80 overflow-y-auto space-y-0.5"
        >
          <For each={LAB_CHARACTERS}>
            {(char) => {
              const meta = SPRITE_META[char.id];
              const isSelected = () => props.selectedChar === char.id;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected()}
                  onClick={() => selectAndClose(char.id)}
                  class="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md border text-left transition cursor-pointer"
                  classList={{
                    "bg-amber-400/15 border-amber-400/70 text-amber-300": isSelected(),
                    "bg-transparent border-transparent text-neutral-200 hover:bg-white/5 hover:border-white/10":
                      !isSelected(),
                  }}
                >
                  <span
                    class="w-7 h-7 rounded bg-black/80 border border-white/15 shrink-0 block pixel-art"
                    style={{
                      "background-image": `url('${meta.url}')`,
                      "background-size": `${meta.cols * 100}% ${meta.rows * 100}%`,
                      "background-position": "0 0",
                    }}
                  />
                  <div class="min-w-0 flex-1">
                    <div class="text-[11px] font-black tracking-wide truncate">
                      {char.opp?.name ?? char.label}
                    </div>
                    <div class="text-[10px] font-mono text-neutral-500 truncate">
                      {describeCharacter(char)}
                    </div>
                  </div>
                </button>
              );
            }}
          </For>
        </div>
      </Show>
    </div>
  );
}
