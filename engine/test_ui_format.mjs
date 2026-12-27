// The web UI's pure functions: node --test engine/test_ui_format.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {translateMessage, describeProgress, matchTypes} from './ui/js/format.js';

test('traduz mensagens conhecidas, inclusive juntas', () => {
  assert.equal(
    translateMessage('stopped at max_time; the rows found so far are kept; 3 website(s) not checked: ran out of time'),
    'parou no tempo limite; as linhas encontradas foram mantidas; 3 site(s) não verificado(s): tempo esgotado');
  assert.equal(translateMessage('missing max time'), 'falta o tempo limite');
  assert.equal(translateMessage('reviews read for 7 of 20 places: ran out of time'),
    'avaliações lidas de 7 de 20 lugares: tempo esgotado');
  assert.equal(translateMessage("reviews read for 7 of 20 places: Google's unusual-traffic page"),
    'avaliações lidas de 7 de 20 lugares: o Google bloqueou por tráfego incomum');
  assert.equal(translateMessage("Google answered with its unusual-traffic page: this IP is rate-limited for now. Wait, or add proxies. The rows found before that are kept"),
    'o Google bloqueou por tráfego incomum: este IP está limitado por enquanto. Espere ou use proxies. As linhas encontradas antes foram mantidas');
  assert.equal(translateMessage('proxy login refused: the proxy answered 407 to its username and password'),
    'login do proxy recusado: usuário ou senha incorretos');
  assert.equal(translateMessage('the engine stopped while this job ran (4 times); its rows are kept'),
    'o motor parou várias vezes durante esta busca; as linhas encontradas foram mantidas');
  assert.equal(translateMessage('invalid proxy: use http://, https://, socks5:// or socks5h://host:port'),
    'proxy inválido: use http://, https:// ou socks5://host:porta');
});

test('mensagem desconhecida passa sem mudança', () => assert.equal(translateMessage('something new'), 'something new'));

test('progresso em português', () => {
  assert.deepEqual(
    describeProgress({Status: 'working', Progress: {stage: 'search', keywords_done: 0, keywords_total: 2, places: 5}}),
    {state: 'Processando...', detail: 'busca 1 de 2', count: '5 Lugares'});
  assert.deepEqual(describeProgress({Status: 'ok', Progress: {places: 1}}), {state: 'Concluído', detail: '', count: '1 Lugar'});
  assert.deepEqual(describeProgress({Status: 'pending'}), {state: 'Na fila', detail: '', count: ''});
});

test('tipos são encontrados sem acento, os que começam pelo texto primeiro', () => {
  const types = ['Clínicas odontológicas', 'Salões de beleza', 'Day spas', 'Spas', 'Imobiliárias'];
  assert.deepEqual(matchTypes(types, 'clinica'), ['Clínicas odontológicas']);
  assert.deepEqual(matchTypes(types, 'saloes'), ['Salões de beleza']);
  assert.deepEqual(matchTypes(types, 'IMOBILIARIAS'), ['Imobiliárias']);
  assert.deepEqual(matchTypes(types, 'spa'), ['Spas', 'Day spas']);
});
