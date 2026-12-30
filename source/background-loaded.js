import saveError from './background-error.js';

globalThis.removeEventListener('error', saveError);
