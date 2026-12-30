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
