const { test } = require('node:test');
const assert = require('node:assert/strict');

// Set a dummy credential before loading the actual SDK and handler.
// All model requests are intercepted by the test, never sent to a provider.
process.env.GEMINI_API_KEY = 'test-only-key';
const handler = require('../api/chat');

function makeResponse() {
  return {
    statusCode: 200,
    headersSent: false,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = JSON.stringify(value); return this.end(); },
    writeHead(code, headers) {
      this.statusCode = code;
      this.headersSent = true;
      Object.assign(this.headers, headers);
    },
    write(text) { this.body += text; },
    end() { this.ended = true; return this; }
  };
}

test('production chat handler loads with its actual runtime dependencies', () => {
  assert.equal(typeof handler, 'function');
});

test('method and missing-message validation do not call Gemini', async () => {
  const badMethod = makeResponse();
  await handler({method: 'GET'}, badMethod);
  assert.equal(badMethod.statusCode, 405);
  const empty = makeResponse();
  await handler({method: 'POST', body: {}}, empty);
  assert.equal(empty.statusCode, 400);
});

test('chat uses actual SDK for embeddings and streams a mocked model response', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const path = String(url);
    calls.push(path);
    if (path.includes(':embedContent')) {
      return new Response(JSON.stringify({embedding:{values:[1,0,0]}}), {
        headers: {'Content-Type': 'application/json'}
      });
    }
    if (path.includes(':streamGenerateContent')) {
      const request = JSON.parse(options.body);
      assert.ok(request.contents.some(c => c.parts.some(p => p.text === 'What is RiceAgent Pro?')));
      const event = {candidates:[{index:0,content:{role:'model',parts:[{text:'RiceAgent is an offline-first logistics app.'}]},finishReason:'STOP'}]};
      return new Response('data: ' + JSON.stringify(event) + '\n\n', {
        headers: {'Content-Type':'text/event-stream'}
      });
    }
    assert.fail('Unexpected model request: ' + path);
  });
  const res = makeResponse();
  await handler({method:'POST',body:{message:'What is RiceAgent Pro?',history:[]}}, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'text/event-stream');
  assert.match(res.body, /RiceAgent is an offline-first logistics app/);
  assert.ok(!res.body.includes('"error"'));
  assert.ok(res.body.endsWith('data: [DONE]\n\n'));
  assert.equal(res.ended, true);
  assert.equal(calls.length, 2);
});
