// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { revealEmail } from '../../src/client/email.ts';

test('puts the address back together into a mailto link', () => {
  const a = document.createElement('a');
  a.dataset.u = [...'dario.cancelliere'].reverse().join('');
  a.dataset.d = [...'gmail.com'].reverse().join('');
  revealEmail(a);
  expect(a.getAttribute('href')).toBe('mailto:dario.cancelliere@gmail.com');
  expect(a.textContent).toBe('dario.cancelliere@gmail.com');
});
