// The actions bound to a context: what the views call on an event (guideline F7).

import { dismiss } from './attempt.js';
import { dragTo, endDrag, setTarget, stepTarget, WRITE_DELAY } from './control.js';
import {
  backToPlan,
  selectThermostat,
  toggleHeating,
  toggleRoom,
  toggleScheduled,
} from './rooms.js';

/**
 * The actions of a context; `reload` loads the page again.
 * @param {import('../context.js').Context} ctx
 * @param {() => void} reload
 * @returns {import('../view-model.js').Actions}
 */
export function bindActions(ctx, reload) {
  return {
    reload,
    dismiss: () => dismiss(ctx),
    toggleRoom: (id) => toggleRoom(ctx, id),
    select: (room, th) => selectThermostat(ctx, room, th),
    step: (control, steps) => stepTarget(ctx, control, steps),
    setTo: (setting) => setTarget(ctx, setting, WRITE_DELAY.step),
    drag: (setting) => dragTo(ctx, setting),
    endDrag: (cancelled) => endDrag(ctx, cancelled),
    toggleHeating: (id) => void toggleHeating(ctx, id),
    toggleScheduled: (id) => void toggleScheduled(ctx, id),
    backToPlan: (id) => void backToPlan(ctx, id),
  };
}
