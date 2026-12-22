import { createEffect, createSignal, For } from "solid-js";
import type { GameController } from "../../app/controller";

interface LiveChatProps {
  controller: GameController;
}

export function LiveChat(props: LiveChatProps) {
  const ui = () => props.controller.uiStore.ui;
  const [draft, setDraft] = createSignal("");
  let listRef: HTMLDivElement | undefined;

  createEffect(() => {
    const count = ui().chatMessages.length;
    if (count > 0 && listRef) {
      listRef.scrollTop = listRef.scrollHeight;
    }
  });

  function onSubmit(e: SubmitEvent): void {
    e.preventDefault();
    props.controller.submitChatMessage(draft());
    setDraft("");
  }

  return (
    <aside
      id="chatSidebar"
      class="bg-[var(--surface)] border border-[var(--border)] border-t-2 border-t-red-500 flex flex-col h-56 sm:h-64 lg:h-full lg:min-h-0 overflow-hidden"
    >
      <div class="flex items-center justify-between px-3 py-2 border-b border-[var(--border)] bg-[#0b0e16] shrink-0">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 bg-red-500 live-dot" />
          <span class="font-display text-xs font-black uppercase tracking-wider">CHAT AO VIVO</span>
        </div>
        <span id="viewerCount" class="text-[11px] font-mono text-[var(--muted-foreground)]">
          {ui().viewerCount.toLocaleString("pt-BR")}
        </span>
      </div>

      <div
        ref={listRef}
        id="liveChat"
        class="subtle-scroll flex-1 overflow-y-auto px-3 py-2 space-y-1.5 text-xs"
      >
        <For each={ui().chatMessages}>
          {(msg) => (
            <div class="leading-snug break-words">
              <span class="font-bold" style={{ color: msg.author.color }}>
                {msg.author.name}
              </span>{" "}
              <span class="text-[var(--foreground)]/90">{msg.text}</span>
            </div>
          )}
        </For>
      </div>

      <form
        id="chatForm"
        onSubmit={onSubmit}
        class="p-2 border-t border-[var(--border)] flex gap-1.5 shrink-0"
      >
        <input
          id="chatInput"
          type="text"
          maxlength={80}
          value={draft()}
          onInput={(e) => setDraft(e.currentTarget.value)}
          placeholder="Comentar na live..."
          class="flex-1 min-w-0 bg-[var(--background)] border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--foreground)] focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          class="px-3 py-1 bg-red-600 hover:bg-red-500 text-white text-xs font-black cursor-pointer"
        >
          ➤
        </button>
      </form>
    </aside>
  );
}
