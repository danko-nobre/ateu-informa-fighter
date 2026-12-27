import { createEffect, createSignal, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { OPPONENTS } from "../../game/roster";
import { getPortraitBgStyle } from "../../platform/assets";

interface LiveChatProps {
  controller: GameController;
}

export function LiveChat(props: LiveChatProps) {
  const ui = () => props.controller.uiStore.ui;
  const [draft, setDraft] = createSignal("");
  const [jumpIdx, setJumpIdx] = createSignal(0);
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

  const inFightOrBrawler = () => ui().phase === "fight" || ui().phase === "brawler";

  return (
    <aside
      id="chatSidebar"
      class="bg-[var(--surface)] border border-[var(--border)] border-t-2 flex flex-col h-56 sm:h-64 lg:h-full lg:min-h-0 overflow-hidden"
      classList={{
        "border-t-red-500": !ui().debugMenuOpen,
        "border-t-amber-400": ui().debugMenuOpen,
      }}
    >
      <Show
        when={!ui().debugMenuOpen}
        fallback={
          <>
            <div class="flex items-center justify-between px-3 py-2 border-b border-amber-400/40 bg-[#14110a] shrink-0">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 bg-amber-400" />
                <span class="font-display text-xs font-black uppercase tracking-wider text-amber-300">
                  DEBUG MENU
                </span>
              </div>
              <button
                id="closeDebugMenuBtn"
                type="button"
                onClick={() => props.controller.closeDebugMenu()}
                class="px-2 py-0.5 bg-[#1f2433] hover:bg-amber-400 hover:text-black border border-slate-600 text-[10px] font-mono font-black uppercase text-slate-200 cursor-pointer"
              >
                ✕ CHAT
              </button>
            </div>

            <div
              id="debugMenuPanel"
              class="subtle-scroll flex-1 overflow-y-auto p-2.5 space-y-2.5 text-xs"
            >
              <div class="bg-[#090b10] border border-amber-400/50 p-2 space-y-2">
                <div class="flex items-center gap-2">
                  <div
                    role="img"
                    aria-label="Pedro Evil Dourado"
                    class="w-9 h-9 border border-amber-400 shrink-0"
                    classList={{ grayscale: !ui().evilPedroUnlocked }}
                    style={getPortraitBgStyle("pedro_evil")}
                  />
                  <div class="min-w-0 flex-1">
                    <div class="font-display text-[11px] font-black uppercase text-amber-300 leading-tight">
                      PETER EVIL DOURADO
                    </div>
                    <div class="text-[10px] font-mono text-slate-400">
                      {ui().evilPedroUnlocked ? "Status: LIBERADO" : "Status: BLOQUEADO"}
                    </div>
                  </div>
                </div>

                <div class="flex gap-1.5">
                  <button
                    id="debugUnlockPeterEvilBtn"
                    type="button"
                    onClick={() =>
                      props.controller.debugSetEvilPedroUnlocked(!ui().evilPedroUnlocked)
                    }
                    class="arcade-btn-frame flex-1 py-1.5 px-2 text-[10.5px] justify-center"
                    classList={{
                      "arcade-btn-primary": !ui().evilPedroUnlocked,
                    }}
                  >
                    {ui().evilPedroUnlocked ? "🔒 BLOQUEAR PETER EVIL" : "👑 LIBERAR PETER EVIL"}
                  </button>
                </div>

                <Show when={ui().evilPedroUnlocked && ui().selectedPlayer !== "pedro_evil"}>
                  <button
                    type="button"
                    onClick={() => props.controller.setSelectedPlayer("pedro_evil")}
                    class="arcade-btn-frame arcade-btn-primary w-full py-1 px-2 text-[10px] justify-center"
                  >
                    SELECIONAR PETER EVIL
                  </button>
                </Show>
              </div>

              <div class="bg-[#090b10] border border-slate-700/80 p-2 space-y-1.5">
                <div class="font-display text-[10px] font-black uppercase tracking-wider text-cyan-300">
                  COMBATE / PLAYTEST
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => props.controller.debugFillMeter()}
                    class="arcade-btn-frame py-1.5 px-2 text-[10px] justify-center"
                  >
                    ⚡ ULT 100%
                  </button>
                  <button
                    type="button"
                    onClick={() => props.controller.debugHealPlayer()}
                    class="arcade-btn-frame py-1.5 px-2 text-[10px] justify-center"
                  >
                    ❤️ CURAR HP
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!inFightOrBrawler()}
                  onClick={() => props.controller.debugInstantKoOpponent()}
                  class="arcade-btn-frame w-full py-1.5 px-2 text-[10px] justify-center disabled:opacity-40"
                >
                  💀 K.O. INSTANTÂNEO NO INIMIGO
                </button>
              </div>

              <div class="bg-[#090b10] border border-slate-700/80 p-2 space-y-1.5">
                <div class="font-display text-[10px] font-black uppercase tracking-wider text-slate-300">
                  PULAR FASE DO ARCADE
                </div>
                <div class="flex gap-1.5">
                  <select
                    aria-label="Selecionar fase do Arcade"
                    value={jumpIdx()}
                    onChange={(e) => setJumpIdx(Number(e.currentTarget.value))}
                    class="flex-1 min-w-0 bg-[#121722] border border-slate-600 px-2 py-1 text-[10.5px] font-mono text-white"
                  >
                    <For each={OPPONENTS}>
                      {(opp, idx) => (
                        <option value={idx()}>
                          {idx() + 1}. {opp.shortName}
                        </option>
                      )}
                    </For>
                  </select>
                  <button
                    type="button"
                    onClick={() => props.controller.debugJumpToArcadeStage(jumpIdx())}
                    class="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-black font-display text-[10.5px] font-black uppercase cursor-pointer"
                  >
                    IR
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => props.controller.resetArcadeSave()}
                  class="arcade-btn-frame w-full py-1 px-2 text-[10px] justify-center text-red-300"
                >
                  ↺ REINICIAR SAVE ARCADE
                </button>
              </div>
            </div>
          </>
        }
      >
        <div class="flex items-center justify-between px-3 py-2 border-b border-[var(--border)] bg-[#0b0e16] shrink-0">
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 bg-red-500 live-dot" />
            <span class="font-display text-xs font-black uppercase tracking-wider">
              CHAT AO VIVO
            </span>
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
      </Show>
    </aside>
  );
}
