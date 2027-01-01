import { useRef, type CSSProperties, type KeyboardEvent } from "react";
import "./tabs.css";

interface Tab<Id extends string> {
  readonly id: Id;
  readonly label: string;
}

interface TabsProps<Id extends string> {
  readonly label: string;
  readonly tabs: readonly Tab<Id>[];
  readonly selected: Id;
  readonly onSelect: (id: Id) => void;
  /** The id of the element that shows the content of the selected tab. */
  readonly controls: string;
}

export function labelOf<Id extends string>(tabs: readonly Tab<Id>[], id: Id): string {
  return tabs.find((tab) => tab.id === id)?.label ?? "";
}

export function Tabs<Id extends string>({ label, tabs, selected, onSelect, controls }: TabsProps<Id>) {
  const list = useRef<HTMLDivElement>(null);
  const at = tabs.findIndex((tab) => tab.id === selected);

  /** The pill slides to the tab you point at. For the keyboard it is there at once. */
  function slide(slides: boolean) {
    list.current?.toggleAttribute("data-at-once", !slides);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const last = tabs.length - 1;
    const targets: Partial<Record<string, number>> = {
      ArrowRight: at === last ? 0 : at + 1,
      ArrowLeft: at === 0 ? last : at - 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];
    const tab = target === undefined ? undefined : tabs[target];
    if (target === undefined || !tab) return;
    event.preventDefault();
    slide(false);
    onSelect(tab.id);
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[target]?.focus({ preventScroll: true });
  }

  return (
    <div
      ref={list}
      className="tabs"
      role="tablist"
      aria-label={label}
      style={{ "--count": tabs.length, "--at": at } as CSSProperties}
      onKeyDown={onKeyDown}
      onPointerDown={() => slide(true)}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          className="tab"
          aria-selected={tab.id === selected}
          aria-controls={controls}
          tabIndex={tab.id === selected ? 0 : -1}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
