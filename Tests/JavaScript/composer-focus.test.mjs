import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

test('composer focus and repeated taps notify the host without sending draft text', () => {
  const html = readFileSync(new URL('../../Sources/CaylexChat/Resources/index.html', import.meta.url), 'utf8');
  const handlers = {};
  const messages = [];
  const chat = { addEventListener: (type, handler) => { handlers[type] = handler; } };
  const document = { getElementById: () => chat };
  const caylex = { postMessage: async message => { messages.push({ ...message }); } };
  vm.runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1], {
    document, window: { webkit: { messageHandlers: { caylex } } }
  });
  const target = { matches: () => true, value: 'unsent text' };
  handlers.focusin({ type: 'focusin', target: { matches: () => false } });
  handlers.pointerdown({ type: 'pointerdown', target });
  assert.equal(messages.length, 0);
  document.activeElement = target;
  handlers.focusin({ type: 'focusin', target });
  handlers.pointerdown({ type: 'pointerdown', target });
  const expected = { version: 1, event: 'composerFocus' };
  assert.deepEqual(messages, [expected, expected]);
});
