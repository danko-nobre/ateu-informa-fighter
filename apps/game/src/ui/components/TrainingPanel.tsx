import type { GameController } from "../../app/controller";
import { FighterSelectPanel } from "./FighterSelectPanel";

interface TrainingPanelProps {
  controller: GameController;
}

export function TrainingPanel(props: TrainingPanelProps) {
  return <FighterSelectPanel controller={props.controller} mode="training" />;
}
