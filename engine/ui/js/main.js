// Entry point: reads the page's configuration and starts each part.
import {getKey, setKey} from './api.js';
import {$, say} from './dom.js';
import {initJobs} from './jobs-list.js';
import {initSearchForm} from './search-form.js';
import {initModals, openModal} from './components/modal.js';
import {initHelp} from './components/help.js';

const config = JSON.parse($('config').textContent);

initModals();
initHelp();

let asked = false;  // ask once; after that the header's button reopens it, so a poll never does
addEventListener('gmskit:unauthorized', () => {
  $('open-key').hidden = false;
  if (!asked) openModal($('dlg-key'));
  asked = true;
});
$('key').value = getKey();

const jobsList = initJobs();
$('key').addEventListener('change', () => { setKey($('key').value); say('', ''); jobsList.refresh(); });
initSearchForm({types: config.types, categories: config.categories, onStarted: jobsList.refresh});
