import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { createResearchApi } from './api.mjs';

const analysis = {
  summary: {
    datasets: ['CIFAR-10'], preprocessing: [], model_architecture: [], training_procedure: [],
    hyperparameters: { learning_rate: 0.1 }, evaluation: ['Top-1 accuracy'], missing_details: ['Random seed'],
    overall_confidence: 85,
  },
  graph: { nodes: [], links: [] }, code: '', variants: [], reasoning: [],
};

async function request(url, payload, generate, headers = {}) {
  const input = Readable.from([Buffer.from(JSON.stringify(payload))]);
  Object.assign(input, {
    url, method: 'POST', headers: { host: 'localhost:8080', 'content-type': 'application/json', ...headers },
  });
  const result = {};
  const output = {
    writeHead(status) { result.status = status; },
    end(body) { result.body = JSON.parse(body); },
  };
  await createResearchApi({ generate, systemPrompt: 'Return structured JSON.' })(input, output);
  return result;
}

const pdf = { type: 'application/pdf', base64: 'data:application/pdf;base64,JVBERg==' };

test('returns a structured analysis for a supported document', async () => {
  const response = await request('/api/analyze', { files: [pdf] }, async ([, attachment]) => {
    assert.equal(attachment.inlineData.mimeType, 'application/pdf');
    return JSON.stringify(analysis);
  });
  assert.deepEqual(response, { status: 200, body: analysis });
});

test('rejects malformed model output without returning raw provider text', async () => {
  const response = await request('/api/analyze', { files: [pdf] }, async () => '{"summary":{}}');
  assert.equal(response.status, 502);
  assert.match(response.body.error, /invalid/);
});

test('sends an explicit missing-evidence instruction for questions about the analysis', async () => {
  const response = await request('/api/chat', { prompt: 'What seed was used?', context: 'Random seed was omitted.' }, async ([{ text }]) => {
    assert.match(text, /If it lacks the answer, say so clearly/);
    assert.match(text, /Avoid invented citations/);
    return 'The analysis does not specify a seed.';
  });
  assert.deepEqual(response, { status: 200, body: { text: 'The analysis does not specify a seed.' } });
});

test('rejects unsupported attachments and cross-origin browser requests before calling the provider', async () => {
  const generate = async () => { assert.fail('unexpected provider call'); };
  const badFile = await request('/api/analyze', { files: [{ ...pdf, type: 'text/html' }] }, generate);
  const badOrigin = await request('/api/analyze', { files: [pdf] }, generate, { origin: 'https://example.invalid' });
  assert.equal(badFile.status, 400);
  assert.equal(badOrigin.status, 403);
});
