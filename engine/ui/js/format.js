// Pure functions: no DOM, so Node can test them.
const LABEL = {pending: 'waiting', working: 'working', ok: 'done', failed: 'failed'};

export function fileName(job) {  // "bakery-in-portland-or-c063a815": after the search, plus the job id's start
  const s = (job.Name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return (s || 'results') + '-' + job.ID.slice(0, 8);
}

export function describeProgress(job) {
  const p = job.Progress || {}, state = LABEL[job.Status] || job.Status;
  if (job.Status === 'pending') {
    return {state, detail: p.keywords_done ? 'resumes at keyword ' + (p.keywords_done + 1) : ''};
  }
  if (job.Status !== 'working') return {state, detail: p.places ? p.places + ' places' : ''};
  const stage = {
    search: 'keyword ' + Math.min(p.keywords_done + 1, p.keywords_total) + ' of ' + p.keywords_total,
    reviews: 'reading reviews' + (p.reviews_total ? ' ' + p.reviews_done + ' of ' + p.reviews_total : ''),
    websites: 'checking websites',
  }[p.stage] || p.stage || '';
  return {state, detail: stage + ' · ' + (p.places || 0) + ' places'};
}

export function translateMessage(message) { return message; }
