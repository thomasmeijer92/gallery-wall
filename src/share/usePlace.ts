import { useCallback, useState } from "react";
import { replaceAddress } from "./replaceAddress";

interface Place<Id extends string> {
  readonly id: Id;
}

/** Which part of the page is open. The address remembers what the user chose, so that a reload opens it again. */
export function usePlace<Id extends string>(name: string, places: readonly Place<Id>[], first: () => Id) {
  const [open, setOpen] = useState<Id>(() => placeIn(window.location.search, name, places) ?? first());

  const choose = useCallback(
    (next: Id) => {
      setOpen(next);
      const address = new URL(window.location.href);
      address.searchParams.set(name, next);
      replaceAddress(address);
    },
    [name],
  );

  return [open, choose] as const;
}

export function placeIn<Id extends string>(search: string, name: string, places: readonly Place<Id>[]): Id | null {
  const wanted = new URLSearchParams(search).get(name);
  return places.find(({ id }) => id === wanted)?.id ?? null;
}
