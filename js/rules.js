// Label rules: what can appear above a monster and how a typed number is checked.
// To add a new kind of label, add an entry here. The editor and the game pick it up
// automatically.
//
//   name   - shown in the level editor
//   param  - optional. If present, the label uses a number (e.g. MORE THAN 5).
//            min/max are the allowed limits; default is the starting range in the editor.
//   label  - text shown above the monster
//   check  - returns true if the typed number n satisfies the label
const RULE_TYPES = {
  odd: {
    name: "Odd",
    label: () => "ODD",
    check: (n) => n % 2 === 1,
  },
  even: {
    name: "Even",
    label: () => "EVEN",
    check: (n) => n % 2 === 0,
  },
  moreThan: {
    name: "More than",
    param: { min: 0, max: 99, default: [1, 9] },
    label: (p) => `MORE THAN ${p}`,
    check: (n, p) => n > p,
  },
  lessThan: {
    name: "Less than",
    param: { min: 1, max: 100, default: [2, 10] },
    label: (p) => `LESS THAN ${p}`,
    check: (n, p) => n < p,
  },
  tensPlace: {
    name: "Digit in tens place",
    param: { min: 1, max: 9, default: [1, 9] },
    label: (p) => `${p} IN TENS`,
    check: (n, p) => Math.floor(n / 10) % 10 === p,
  },
  onesPlace: {
    name: "Digit in ones place",
    param: { min: 0, max: 9, default: [0, 9] },
    label: (p) => `${p} IN ONES`,
    check: (n, p) => n % 10 === p,
  },
  multipleOf: {
    name: "Multiple of",
    param: { min: 2, max: 12, default: [2, 5] },
    label: (p) => `MULTIPLE OF ${p}`,
    check: (n, p) => n > 0 && n % p === 0,
  },
};

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// Turn a level's rule config ({type, min, max}) into a concrete label ({type, p, text}).
function makeLabel(rule) {
  const def = RULE_TYPES[rule.type];
  const p = def.param ? randInt(rule.min, rule.max) : null;
  return { type: rule.type, p, text: def.label(p) };
}

function checkLabel(label, n) {
  return RULE_TYPES[label.type].check(n, label.p);
}
