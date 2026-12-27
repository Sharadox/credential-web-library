/** What `generatePassword` makes: every option is on by default but `excludeLookAlikes`, at 20 characters. */
export type PasswordOptions = {
  /** From the number of chosen sets to 1024; 20 by default. */
  length?: number;
  lowercase?: boolean;
  uppercase?: boolean;
  digits?: boolean;
  symbols?: boolean;
  /** Leaves out characters easily mistaken for each other (`LOOK_ALIKES`). */
  excludeLookAlikes?: boolean;
};
