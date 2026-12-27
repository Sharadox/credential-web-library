/** What `useInactivityLock` takes. */
export type InactivityLockHookOptions = {
  /** Milliseconds without activity (a key, a pointer, the wheel, a touch, coming back to the page) before locking. */
  after: number;
  /** Forgets the keys: runs once per unlock (the newest function given runs). */
  onLock: () => void;
  /** Watching only while the vault is open (true unless told). */
  enabled?: boolean;
  /** Locks at once when the page is hidden (another tab, the screen off): the site's choice, false unless told. */
  lockOnHide?: boolean;
};

/** What `useInactivityLock` gives. */
export type InactivityLockHook = {
  /** Locks at once (a Lock button). Nothing while disabled. */
  lockNow: () => void;
};
