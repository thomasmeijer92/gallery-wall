import { useRef, useState, type ReactNode } from "react";
import { NumberField } from "../controls/NumberField";
import { withUnit } from "../design/centimetres";
import type { Design } from "../design/design";
import { limitOf } from "../design/limits";
import { reachNote } from "../design/reach";
import { nameOf } from "../layout/formats";
import type { Layout } from "../layout/solve";
import type { Outfit } from "../look/dress";
import { hangingPlan, type HangingPlan } from "./hangingPlan";
import { PlanDrawing } from "./PlanDrawing";
import { PlanTable } from "./PlanTable";
import { lookName, shoppingList, type FrameGroup } from "./shoppingList";
import "./plan-dialog.css";

interface PlanDialogProps {
  readonly design: Design;
  readonly layout: Layout | null;
  readonly outfits: ReadonlyMap<string, Outfit>;
  /** Where the user wants the hooks, also when that lies outside the limit. */
  readonly wishedHook: number;
  readonly onHook: (hook: number) => void;
}

const TITLE = "Boodschappenlijst en ophangplan";

/**
 * The button under the settings, with the shopping list and the hanging plan behind it. The plan is in the page
 * a second time for the printer, because a browser cuts a modal dialog off at the end of the first sheet.
 */
export function PlanDialog({ design, layout, outfits, wishedHook, onHook }: PlanDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const [isOpen, setIsOpen] = useState(false);

  const open = () => {
    dialog.current?.showModal();
    setIsOpen(true);
  };

  const leave = async () => {
    const sheet = dialog.current;
    if (!sheet) return;
    sheet.toggleAttribute("data-leaving", true);
    await Promise.allSettled(sheet.getAnimations().map(({ finished }) => finished));
    sheet.removeAttribute("data-leaving");
    sheet.close();
  };

  const openButton = (
    <div className="plan-open">
      <button
        className="button plan-open-button"
        type="button"
        aria-disabled={!layout}
        onClick={layout ? open : undefined}
      >
        {TITLE}
      </button>
    </div>
  );

  if (!layout) {
    if (isOpen) setIsOpen(false);
    return <>{openButton}</>;
  }

  return (
    <>
      {openButton}
      <dialog
        className="plan-dialog"
        ref={dialog}
        aria-labelledby="plan-title"
        onClose={() => setIsOpen(false)}
        onCancel={(event) => {
          event.preventDefault();
          void leave();
        }}
        onPointerDown={({ target, currentTarget }) => {
          pressedOutside.current = target === currentTarget;
        }}
        onClick={({ target, currentTarget, detail }) => {
          /** A browser counts a double click by its place, so a second click says 2 on whatever lies there by then. */
          if (pressedOutside.current && target === currentTarget && detail === 1) void leave();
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
                onClick={() => void leave()}
              >
                <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            </div>
            <PlanBody
              design={design}
              layout={layout}
              outfits={outfits}
              hookField={
                <NumberField
                  label="Van bovenrand tot haakje"
                  value={design.hanging.hook}
                  wished={wishedHook}
                  limit={limitOf(design, "hook")}
                  onChange={onHook}
                />
              }
            />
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
  /** Left out on paper, where there is nothing to fill in. */
  readonly hookField?: ReactNode;
}

function PlanBody({ design, layout, outfits, hookField }: PlanBodyProps) {
  const { toBuy, owned } = shoppingList(layout, outfits);
  const plan = hangingPlan(design, layout);
  const { block, levelLine, middle } = plan;
  const { rim, hook } = design.hanging;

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
              ? `Het plan rekent met lijsten die aan de buitenkant ${withUnit(rim)} breder en hoger zijn.`
              : "Het plan rekent met lijsten die aan de buitenkant net zo groot zijn.")}
        </p>
        <h4>Om op te hangen</h4>
        <p>{`${2 * plan.frames.length} schroeven met pluggen, een waterpas, papier en schilderstape voor de sjablonen.`}</p>
      </section>

      <section className="plan-section">
        <h3>Veilig boven een bedje</h3>
        <ul className="plan-safety">
          {safetyFor(design, plan).map((advice) => (
            <li key={advice}>{advice}</li>
          ))}
        </ul>
      </section>

      <section className="plan-section">
        <h3>De muur</h3>
        <PlanDrawing design={design} layout={layout} plan={plan} />
        <p className="note">
          {`Blok van ${withUnit(block.right - block.left)} breed en ${withUnit(block.top - block.bottom)} hoog. ` +
            `De onderkant komt op ${withUnit(levelLine)} boven de vloer en het midden op ${withUnit(middle)}.`}
        </p>
      </section>

      <section className="plan-section">
        <h3>Zo hang je de lijsten op</h3>
        <ol className="plan-steps">
          {stepsFor(plan).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="plan-section plan-section-wide">
        <h3>Maten per lijst</h3>
        {hookField && <div className="plan-hook">{hookField}</div>}
        <p className="note">
          {`Breed en hoog zijn de buitenmaten van de lijst. Meet naar rechts vanaf de linkerhoek van de muur en omhoog ` +
            `vanaf de streep. De schroefmaten gaan uit van twee haakjes per lijst, op een kwart en driekwart van de ` +
            `breedte en ${withUnit(hook)} onder de bovenkant. Alle maten zijn in centimeters.`}
        </p>
        <PlanTable plan={plan} outfits={outfits} />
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
          {`${nameOf(group.format)} cm, ${lookName(group)}`}
        </li>
      ))}
    </ul>
  );
}

function countOf(groups: readonly FrameGroup[]): number {
  return groups.reduce((count, group) => count + group.count, 0);
}

function stepsFor({ frames, levelLine }: HangingPlan): readonly string[] {
  const [first] = frames;
  const start = first ? ` Nummer 1 begint op ${withUnit(first.left)} van de linkerhoek.` : "";
  return [
    `Zet met een waterpas een streep op ${withUnit(levelLine)} boven de vloer. Dat is de onderkant van het blok.`,
    "Knip voor elke lijst een vel papier op de maten Breed en Hoog. Leg het achter op de lijst en prik een gaatje bij elk haakje.",
    `Draai het vel om, zet het nummer erop en plak het op de muur met de maten Links en Onderkant.${start}`,
    "Bekijk het van een afstand en schuif tot het klopt.",
    "Boor door de gaatjes in het papier. Werk je zonder papier, gebruik dan de schroefmaten uit de tabel.",
    "Haal het papier weg en hang de lijst op. Leg er een waterpas op voordat je aan de volgende begint.",
  ];
}

function safetyFor({ room }: Design, { levelLine }: HangingPlan): readonly string[] {
  return [
    "Veiligheidsinstanties raden lijsten boven een bedje af, omdat ze kunnen vallen. Hang je ze toch op, zet ze dan extra stevig vast.",
    reachNote(levelLine, room.cot.mattress),
    "Kies lichte lijsten met kunststof in plaats van glas. Vervang ook het glas in lijsten die je al hebt.",
    "Gebruik twee schroeven per lijst en pluggen die bij je muur passen.",
    "Controleer met een leidingzoeker of er geen stroom of water zit waar je boort.",
    "Trek stevig aan elke lijst voordat je kind eronder slaapt.",
    "Controleer de bevestiging daarna af en toe opnieuw.",
  ];
}
