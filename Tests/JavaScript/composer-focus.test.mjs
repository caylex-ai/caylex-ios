import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

test('composer focus and repeated taps notify the host without sending draft text', () => {
  const html = readFileSync(new URL('../../Sources/CaylexChat/Resources/index.html', import.meta.url), 'utf8');
  const handlers = {};
  const messages = [];
  const list = { scrollTop: 0, scrollHeight: 1000, clientHeight: 400 };
  let observed;
  class ResizeObserver {
    observe(element) { observed = element; }
    disconnect() { observed = null; }
  }
  const chat = {
    querySelector: () => ({ parentElement: list }),
    addEventListener: (type, handler) => { (handlers[type] ??= []).push(handler); }
  };
  const dispatch = (type, target) => handlers[type].forEach(fn => fn({ type, target }));
  const document = { getElementById: () => chat };
  const caylex = { postMessage: async message => { messages.push({ ...message }); } };
  vm.runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1], {
    document, ResizeObserver, window: { webkit: { messageHandlers: { caylex } } }
  });
  const target = { matches: () => true, value: 'unsent text' };
  dispatch('focusin', { matches: () => false });
  dispatch('pointerdown', target);
  assert.equal(messages.length, 0);
  document.activeElement = target;
  dispatch('focusin', target);
  assert.equal(observed, null);
  list.scrollTop = 600;
  dispatch('pointerdown', target);
  assert.equal(observed, list);
  dispatch('focusout', target);
  assert.equal(observed, null);
  const expected = { version: 1, event: 'composerFocus' };
  assert.deepEqual(messages, [expected, expected]);
});
