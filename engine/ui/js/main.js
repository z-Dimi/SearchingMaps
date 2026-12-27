// Entry point: reads the page's configuration and starts each part.
import {getKey, setKey} from './api.js';
import {$} from './dom.js';
import {initJobs} from './jobs-list.js';
import {initSearchForm} from './search-form.js';
import {initLegacy} from './legacy.js';

const config = JSON.parse($('config').textContent);

addEventListener('gmskit:unauthorized', () => { $('keybox').hidden = false; });
$('key').value = getKey();

const jobsList = initJobs();
$('key').addEventListener('change', () => { setKey($('key').value); jobsList.refresh(); });
initSearchForm({types: config.types, categories: config.categories, onStarted: jobsList.refresh});
initLegacy(config);
