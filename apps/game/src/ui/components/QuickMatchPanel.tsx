import type { GameController } from "../../app/controller";
import { FighterSelectPanel } from "./FighterSelectPanel";

interface QuickMatchPanelProps {
  controller: GameController;
}

export function QuickMatchPanel(props: QuickMatchPanelProps) {
  return <FighterSelectPanel controller={props.controller} mode="quick" />;
}
