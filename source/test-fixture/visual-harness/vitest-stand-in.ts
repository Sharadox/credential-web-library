/** Vitest's `vi.fn` in the harness: the function itself (or one doing nothing), for the shared test data's store. */
export const vi = {
  fn: <Function extends (...values: never[]) => unknown>(implementation?: Function) =>
    implementation ?? ((() => undefined) as unknown as Function),
};
