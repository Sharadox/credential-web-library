/** What `checkPasswordBreach` found: how many known leaks hold the password (0: none), or that it couldn't check. */
export type PasswordBreachResult = { breached: boolean; count: number } | { failed: true };

/** What `checkPasswordBreach` takes besides the password. */
export type PasswordBreachCheckOptions = {
  /** The fetch to ask with (the page's own unless told: tests pass a fake one). */
  fetcher?: typeof fetch;
};
