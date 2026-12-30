/* eslint-disable import-x/no-unassigned-import -- Side effects only */
// Order matters: the listener must be added before `background.js` is evaluated
import './background-error.js';
import './background.js';
// Only evaluated if `background.js` didn't throw
import './background-loaded.js';
