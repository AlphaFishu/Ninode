/** Keep a recovered document available after leaving/reopening its workspace tab. */
export function createDocumentLoader<T>(
  initial: () => Promise<T>,
  recovery: (attempt: number) => Promise<T>,
): (fresh?: boolean) => Promise<T> {
  let recover = false;
  let attempt = 0;
  let current: Promise<T> | undefined;
  return (fresh = false) => {
    if (fresh) recover = true;
    if (current && !fresh) return current;
    const retry = recover;
    const number = retry ? ++attempt : 0;
    const request = Promise.resolve()
      .then(() => (retry ? recovery(number) : initial()))
      .catch((error: unknown) => {
        if (current === request) current = undefined;
        recover = true;
        throw error;
      });
    current = request;
    return request;
  };
}
