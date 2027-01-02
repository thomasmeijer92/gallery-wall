import type { Design } from "../design/design";
import { reachNote } from "../design/reach";
import type { HangingPlan } from "./hangingPlan";
import type { Instruction } from "./instruction";
import type { ShoppingList } from "./shoppingList";

type SafetyAdvice = {
  readonly falling: { readonly risk: string; readonly remedy: Instruction };
  readonly reaching: { readonly risk: string };
  readonly glass: Readonly<Record<keyof ShoppingList, Instruction>>;
  readonly screwsTearingOut: { readonly remedy: Instruction };
  readonly pipesAndCables: { readonly remedy: Instruction };
  readonly hungBadly: { readonly remedy: Instruction };
  readonly comingLooseLater: { readonly remedy: Instruction };
};

export function safetyFor({ room }: Design, { levelLine }: HangingPlan): readonly string[] {
  const advice: SafetyAdvice = {
    falling: {
      risk: "Veiligheidsinstanties raden lijsten boven een bedje af, omdat ze kunnen vallen.",
      remedy: "Hang je ze toch op, zet ze dan extra stevig vast.",
    },
    reaching: { risk: reachNote(levelLine, room.cot.mattress) },
    glass: {
      toBuy: "Kies lichte lijsten met kunststof in plaats van glas.",
      owned: "Vervang ook het glas in lijsten die je al hebt.",
    },
    screwsTearingOut: { remedy: "Gebruik twee schroeven per lijst en pluggen die bij je muur passen." },
    pipesAndCables: { remedy: "Controleer met een leidingzoeker of er geen stroom of water zit waar je boort." },
    hungBadly: { remedy: "Trek stevig aan elke lijst voordat je kind eronder slaapt." },
    comingLooseLater: { remedy: "Controleer de bevestiging daarna af en toe opnieuw." },
  };
  return Object.values(advice).map((sentences) => Object.values(sentences).join(" "));
}
