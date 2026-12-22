import { useEffect, useRef } from 'react';

// USB barcode scanners (e.g. ADD-100) act as a keyboard: they type the code in a few ms per key, then press Enter.
const CODE = /RM-\d{4}-\d{4}$/;
const KEY_GAP = 100;   // ms between keys; slower than this is a person typing
const SUFFIX_GAP = 500; // the scanner's own Enter / Tab / Down right after a code
const REPEAT_GAP = 4000; // same code again this soon = the phone is still under the scanner

// Read the physical key, not e.key: with a Chinese IME on, e.key is only "Process".
const charOf = code => {
  const m = /^(?:Key([A-Z])|(?:Digit|Numpad)(\d))$/.exec(code);
  return m ? m[1] || m[2] : code === 'Minus' || code === 'NumpadSubtract' ? '-' : '';
};

// Feed it keydowns; returns { code } when a pickup code is complete, { swallow } for the key the scanner adds after it.
export function createReader() {
  let buf = '', at = -Infinity, doneAt = -Infinity;
  return ({ code, timeStamp }) => {
    if (/^(Shift|CapsLock)/.test(code)) return {};
    if (/^(Enter|NumpadEnter|Tab|ArrowDown)$/.test(code)) { buf = ''; return { swallow: timeStamp - doneAt < SUFFIX_GAP }; }
    if (timeStamp - at > KEY_GAP) buf = '';
    at = timeStamp; buf = (buf + charOf(code)).slice(-20);
    if (!CODE.test(buf)) return {};
    const found = buf.slice(-12); buf = ''; doneAt = timeStamp;
    return { code: found };
  };
}

// Shared by the scan and result screens, so a phone left under the scanner isn't reported as "already collected".
let last = '', lastAt = -Infinity;
export const forgetScan = () => { last = ''; };

export function useScanner(onCode) {
  const cb = useRef(onCode); cb.current = onCode;
  useEffect(() => {
    const read = createReader();
    const on = e => {
      const r = read(e);
      if (r.swallow) { e.preventDefault(); e.stopPropagation(); return; }
      if (!r.code) return;
      e.preventDefault();
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      const repeat = r.code === last && e.timeStamp - lastAt < REPEAT_GAP;
      last = r.code; lastAt = e.timeStamp;
      if (!repeat) cb.current(r.code);
    };
    window.addEventListener('keydown', on, true);
    return () => window.removeEventListener('keydown', on, true);
  }, []);
}
