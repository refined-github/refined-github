import saveError from './background-error.js';

globalThis.removeEventListener('error', saveError);
void chrome.storage.session.remove('backgroundError');
