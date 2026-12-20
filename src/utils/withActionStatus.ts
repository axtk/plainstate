import {
  ActionStatus,
  type ActionStatusData,
  type ActionStatusExtendedSource,
} from "../ActionStatus.ts";
import { isState } from "../isState.ts";

export function withActionStatus<F extends (...args: never[]) => unknown>(
  action: F,
  status?: ActionStatusData | ActionStatus,
): [ActionStatusExtendedSource<F>, ActionStatus] {
  let resolvedStatus = isState<ActionStatusData>(status)
    ? status
    : new ActionStatus(status);
  let extendedAction = resolvedStatus.setSource(action);

  return [extendedAction, resolvedStatus];
}
