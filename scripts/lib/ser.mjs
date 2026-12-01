// Serialise a value to JS source. Functions keep their original source text.
const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
export function ser(v, ind = '') {
  const next = ind + '  ';
  if (typeof v === 'function') return v.toString();
  if (v === null) return 'null';
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (v === undefined) return 'undefined';
  if (Array.isArray(v)) {
    if (v.every((x) => typeof x !== 'object' || x === null)) return '[' + v.map((x) => ser(x)).join(', ') + ']';
    return '[\n' + v.map((x) => next + ser(x, next)).join(',\n') + '\n' + ind + ']';
  }
  const keys = Object.keys(v);
  return '{\n' + keys.map((k) => next + (IDENT.test(k) ? k : JSON.stringify(k)) + ': ' + ser(v[k], next)).join(',\n') + '\n' + ind + '}';
}
// Structural fingerprint that includes function source, for round-trip checks.
export function fp(v) {
  return JSON.stringify(v, (k, x) => (typeof x === 'function' ? 'ƒ' + x.toString() : x));
}
