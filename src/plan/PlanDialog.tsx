import { useRef, useState } from "react";
import type { Design } from "../design/design";
import { reachNote } from "../design/reach";
import type { Layout } from "../layout/solve";
import type { Outfit } from "../look/dress";
import { centimetres } from "./centimetres";
import { hangingPlan, SCREW_UNDER_TOP, type HangingPlan } from "./hangingPlan";
import { PlanDrawing } from "./PlanDrawing";
import { PlanTable } from "./PlanTable";
import { lookName, shoppingList, type FrameGroup } from "./shoppingList";
import "./plan-dialog.css";

interface PlanDialogProps {
  readonly design: Design;
  readonly layout: Layout | null;
  readonly outfits: ReadonlyMap<string, Outfit>;
}

const TITLE = "Boodschappenlijst en ophangplan";

/**
 * The button under the settings, with the shopping list and the hanging plan behind it. The plan is in the page
 * a second time for the printer, because a browser cuts a modal dialog off at the end of the first sheet.
 */
export function PlanDialog({ design, layout, outfits }: PlanDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const [isOpen, setIsOpen] = useState(false);

  if (!layout) return null;

  const open = () => {
    dialog.current?.showModal();
    setIsOpen(true);
  };

  return (
    <>
      <div className="plan-open">
        <button className="button plan-open-button" type="button" onClick={open}>
          {TITLE}
        </button>
      </div>
      <dialog
        className="plan-dialog"
        ref={dialog}
        aria-labelledby="plan-title"
        onClose={() => setIsOpen(false)}
        onPointerDown={({ target, currentTarget }) => {
          pressedOutside.current = target === currentTarget;
        }}
        onClick={({ target, currentTarget }) => {
          if (pressedOutside.current && target === currentTarget) dialog.current?.close();
        }}
      >
        {isOpen && (
          <div className="plan-sheet" ref={takeFocus} tabIndex={-1}>
            <div className="plan-bar">
              <h2 className="plan-title" id="plan-title">
                {TITLE}
              </h2>
              <button className="button plan-save" type="button" onClick={() => window.print()}>
                Print of bewaar als pdf
              </button>
              <button
                className="button button-quiet plan-close"
                type="button"
                aria-label="Sluiten"
                onClick={() => dialog.current?.close()}
              >
                <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            </div>
            <PlanBody design={design} layout={layout} outfits={outfits} />
          </div>
        )}
      </dialog>
      {isOpen && (
        <div className="plan-print" aria-hidden="true">
          <h2 className="plan-print-title">{TITLE}</h2>
          <PlanBody design={design} layout={layout} outfits={outfits} />
        </div>
      )}
    </>
  );
}

/** The sheet scrolls and the dialog around it stands still, so the keys that scroll only work from the sheet. */
function takeFocus(sheet: HTMLElement | null) {
  sheet?.focus();
}

interface PlanBodyProps {
  readonly design: Design;
  readonly layout: Layout;
  readonly outfits: ReadonlyMap<string, Outfit>;
}

function PlanBody({ design, layout, outfits }: PlanBodyProps) {
  const { toBuy, owned } = shoppingList(layout, outfits);
  const plan = hangingPlan(design, layout);
  const { block, levelLine } = plan;
  const { rim } = design.hanging;

  return (
    <div className="plan-body">
      <section className="plan-section">
        <h3>Wat je nodig hebt</h3>
        {toBuy.length > 0 && (
          <>
            <h4>Nog kopen</h4>
            <GroupList groups={toBuy} />
            <p className="note">{`Samen ${countOf(toBuy)} ${countOf(toBuy) === 1 ? "lijst" : "lijsten"}.`}</p>
          </>
        )}
        {owned.length > 0 && (
          <>
            <h4>Lijsten die je al hebt</h4>
            <GroupList groups={owned} />
          </>
        )}
        <p className="note">
          {"Dit zijn de maten van de foto, zoals ze op de doos staan. " +
            (rim > 0
              ? `Het plan rekent met lijsten die aan de buitenkant ${centimetres(rim)} cm breder en hoger zijn.`
              : "Het plan rekent met lijsten die aan de buitenkant net zo groot zijn.")}
        </p>
      </section>

      <section className="plan-section">
        <h3>De muur</h3>
        <PlanDrawing design={design} plan={plan} />
        <p className="note">
          {`Blok van ${centimetres(block.right - block.left)} bij ${centimetres(block.top - block.bottom)} cm. ` +
            `De onderkant hangt op ${centimetres(levelLine)} cm boven de vloer.`}
        </p>
      </section>

      <section className="plan-section plan-section-wide">
        <h3>Maten per lijst</h3>
        <p className="note">
          {`Alle maten zijn van de buitenkant van de lijst, in centimeters vanaf de linkerhoek van de muur en vanaf de vloer. ` +
            `De schroeven zitten op een kwart en driekwart van de breedte, ${SCREW_UNDER_TOP} cm onder de bovenkant. ` +
            `Meet je eigen lijsten na voordat je boort. Zitten de haakjes ergens anders, verschuif de schroeven dan net zo ver.`}
        </p>
        <PlanTable frames={plan.frames} outfits={outfits} />
      </section>

      <section className="plan-section">
        <h3>Zo hang je het op</h3>
        <ol className="plan-steps">
          {stepsFor(plan).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="plan-section">
        <h3>Veilig boven een bedje</h3>
        <ul className="plan-safety">
          {safetyFor(design, plan).map((advice) => (
            <li key={advice}>{advice}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function GroupList({ groups }: { readonly groups: readonly FrameGroup[] }) {
  return (
    <ul className="plan-list">
      {groups.map((group) => (
        <li key={`${group.format}-${group.edge}-${group.colour}`}>
          <span className="plan-count">{`${group.count}×`}</span>
          <span className="plan-swatch" style={{ background: group.colour }} aria-hidden="true" />
          {`${group.format.replace("x", "×")} cm, ${lookName(group)}`}
        </li>
      ))}
    </ul>
  );
}

function countOf(groups: readonly FrameGroup[]): number {
  return groups.reduce((count, group) => count + group.count, 0);
}

function stepsFor({ frames, block, levelLine }: HangingPlan): readonly string[] {
  return [
    `Zet met een waterpas een streep op ${centimetres(levelLine)} cm boven de vloer. Dat is de onderkant van het blok.`,
    `Meet alle maten vanaf de linkerhoek van de muur. Het blok begint op ${centimetres(block.left)} cm.`,
    `Hang de lijsten in de volgorde van de tabel. Eerst de rij op de streep, daarna naar boven.`,
    `Boor per lijst twee gaten op de schroefmaten uit de tabel, zet de pluggen en de schroeven erin en hang de lijst op.`,
    `Controleer elke rij met de waterpas voordat je verder gaat. De laatste lijst is nummer ${frames.length}.`,
  ];
}

function safetyFor({ room }: Design, { levelLine }: HangingPlan): readonly string[] {
  return [
    "Veiligheidsinstanties raden lijsten boven een bedje af, omdat ze kunnen vallen. Hang je ze toch op, zet ze dan extra stevig vast.",
    reachNote(levelLine, room.cot.mattress),
    "Kies lichte lijsten met kunststof in plaats van glas. Vervang ook het glas in lijsten die je al hebt.",
    "Gebruik twee schroeven per lijst en pluggen die bij je muur passen.",
    "Controleer met een leidingzoeker of er geen stroom of water zit waar je boort.",
    "Trek stevig aan elke lijst voordat het kind eronder slaapt.",
    "Controleer de bevestiging daarna af en toe opnieuw.",
  ];
}
