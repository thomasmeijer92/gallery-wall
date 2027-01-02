/** Keeps the last few answers, for work that is often asked again with the same question. */
export function remember<Answer>(most: number): (question: unknown, work: () => Answer) => Answer {
  const answers = new Map<string, Answer>();
  return (question, work) => {
    const key = JSON.stringify(question);
    const answer = answers.get(key) ?? work();
    answers.delete(key);
    answers.set(key, answer);
    const [oldest] = answers.keys();
    if (answers.size > most && oldest !== undefined) answers.delete(oldest);
    return answer;
  };
}

interface Branch<Item, Answer> {
  readonly next: Map<Item, Branch<Item, Answer>>;
  answer?: Answer;
}

export function oncePerOrder<Item, Answer>(work: (items: readonly Item[]) => Answer): typeof work {
  const root: Branch<Item, Answer> = { next: new Map() };
  return (items) => {
    let branch = root;
    for (const item of items) {
      let next = branch.next.get(item);
      if (!next) branch.next.set(item, (next = { next: new Map() }));
      branch = next;
    }
    branch.answer ??= work(items);
    return branch.answer;
  };
}
