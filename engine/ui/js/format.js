// Pure functions: no DOM, so Node can test them.
const LABEL = {pending: 'Na fila', working: 'Processando...', ok: 'Concluído', failed: 'Erro'};

export function fileName(job) {  // "bakery-in-portland-or-c063a815": after the search, plus the job id's start
  const s = (job.Name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return (s || 'results') + '-' + job.ID.slice(0, 8);
}

const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function matchTypes(types, query) {  // accents and case ignored; names that start with the text first
  const q = plain(query), hits = types.map(name => [name, plain(name)]).filter(([, key]) => key.includes(q));
  return [...hits.filter(([, key]) => key.startsWith(q)), ...hits.filter(([, key]) => !key.startsWith(q))].map(([name]) => name);
}

const places = n => n + (n === 1 ? ' Lugar' : ' Lugares');

export function describeProgress(job) {
  const p = job.Progress || {}, state = LABEL[job.Status] || job.Status;
  if (job.Status === 'pending') {
    return {state, detail: p.keywords_done ? 'retoma na busca ' + (p.keywords_done + 1) : '', count: p.places ? places(p.places) : ''};
  }
  if (job.Status !== 'working') return {state, detail: '', count: p.places ? places(p.places) : ''};
  const stage = {
    search: 'busca ' + Math.min(p.keywords_done + 1, p.keywords_total) + ' de ' + p.keywords_total,
    reviews: 'lendo avaliações' + (p.reviews_total ? ' ' + p.reviews_done + ' de ' + p.reviews_total : ''),
    websites: 'verificando sites',
  }[p.stage] || p.stage || '';
  return {state, detail: stage, count: places(p.places || 0)};
}

// The engine answers in English (scripts/scrape.py reads those messages), so the page translates what it
// knows and shows anything else as it came.
const MESSAGES = [
  [/stopped at max_time; the rows found so far are kept/g, 'parou no tempo limite; as linhas encontradas foram mantidas'],
  [/(\d+) website\(s\) not checked: ran out of time/g, '$1 site(s) não verificado(s): tempo esgotado'],
  [/reviews read for (\d+) of (\d+) places: ran out of time/g, 'avaliações lidas de $1 de $2 lugares: tempo esgotado'],
  [/reviews read for (\d+) of (\d+) places: Google's unusual-traffic page/g, 'avaliações lidas de $1 de $2 lugares: o Google bloqueou por tráfego incomum'],
  [/Google answered with its unusual-traffic page: this IP is rate-limited for now\./g, 'o Google bloqueou por tráfego incomum: este IP está limitado por enquanto.'],
  [/Waited and retried (\d+) time\(s\)\./g, 'Esperou e tentou de novo $1 vez(es).'],
  [/Wait, or add proxies/g, 'Espere ou use proxies'],
  [/The rows found before that are kept/g, 'As linhas encontradas antes foram mantidas'],
  [/(\d+) keyword\(s\) failed:/g, '$1 busca(s) falharam:'],
  [/proxy login refused: the proxy answered 407 to its username and password/g, 'login do proxy recusado: usuário ou senha incorretos'],
  [/the engine stopped while this job ran \(\d+ times\); its rows[^;]*/g, 'o motor parou várias vezes durante esta busca; as linhas encontradas foram mantidas'],
  [/invalid proxy: Chrome cannot log in to a SOCKS5 proxy[^]*/g, 'proxy inválido: o Chrome não faz login em SOCKS5; use o endereço http:// do provedor'],
  [/invalid proxy: use [^]*/g, 'proxy inválido: use http://, https:// ou socks5://host:porta'],
  [/^invalid lang$/g, 'idioma inválido'],
  [/^invalid country: [^]*/g, 'país inválido: use 2 letras, como br ou us'],
  [/^missing max time$/g, 'falta o tempo limite'],
];

export function translateMessage(message) {
  return MESSAGES.reduce((text, [pattern, portuguese]) => text.replace(pattern, portuguese), String(message || ''));
}
