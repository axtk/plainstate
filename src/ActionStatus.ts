import { State, type StateOptions } from "./State.ts";

export type ActionStatusData = {
  initial?: boolean | undefined;
  pending?: boolean | undefined;
  error?: unknown;
  time?: number | undefined;
};

export type ActionStatusOptions = {
  /**
   * Whether to track the action state silently (e.g. with a background
   * action or an optimistic update).
   *
   * When set to `true`, the state's `pending` property doesn't switch
   * to `true` in the pending state.
   */
  silent?: boolean;
  /**
   * Delays switching the action state's `pending` property to `true`
   * in the pending state by the given number of milliseconds.
   *
   * Use case: to avoid flashing a process indicator if the action is
   * likely to complete by the end of a short delay.
   */
  delay?: number;
};

function isActionStatusOptions(x: unknown): x is ActionStatusOptions | null {
  return x === null || typeof x === "object";
}

function createState(
  initial = true,
  pending = false,
  error?: unknown,
): ActionStatusData {
  return {
    initial,
    pending,
    error,
    time: Date.now(),
  };
}

export type ActionStatusInitOptions = StateOptions;

export type ActionStatusExtendedSource<
  F extends (...args: never[]) => unknown,
> = (
  ...args: [...Parameters<F>, (ActionStatusOptions | null)?]
) => ReturnType<F>;

export class ActionStatus extends State<ActionStatusData> {
  constructor(value?: ActionStatusData, options?: ActionStatusInitOptions) {
    super(value ?? createState(), options);
  }
  reset() {
    this.setValue(createState());
  }
  setSource<F extends (...args: never[]) => unknown>(
    action: F,
  ): ActionStatusExtendedSource<F> {
    return (...args) => {
      let lastArg = args.at(-1);
      let originalArgs = args.slice() as Parameters<F>;

      let options = isActionStatusOptions(lastArg) ? lastArg : null;
      let result: unknown;

      try {
        result = action(...originalArgs);
      } catch (error) {
        this.setValue((prevState) => ({
          ...prevState,
          ...createState(false, false, error),
        }));

        throw error;
      }

      if (result instanceof Promise) {
        let delayedTracking: ReturnType<typeof setTimeout> | null = null;

        if (!options?.silent) {
          let delay = options?.delay;

          if (delay === undefined)
            this.setValue((prevState) => ({
              ...prevState,
              ...createState(false, true),
            }));
          else
            delayedTracking = setTimeout(() => {
              this.setValue((prevState) => ({
                ...prevState,
                ...createState(false, true),
              }));

              delayedTracking = null;
            }, delay);
        }

        return result
          .then((value) => {
            if (delayedTracking !== null) clearTimeout(delayedTracking);

            this.setValue((prevState) => ({
              ...prevState,
              ...createState(false, false),
            }));

            return value;
          })
          .catch((error) => {
            if (delayedTracking !== null) clearTimeout(delayedTracking);

            this.setValue((prevState) => ({
              ...prevState,
              ...createState(false, false, error),
            }));

            throw error;
          }) as ReturnType<F>;
      }

      this.setValue((prevState) => ({
        ...prevState,
        ...createState(false, false),
      }));

      return result as ReturnType<F>;
    };
  }
}
