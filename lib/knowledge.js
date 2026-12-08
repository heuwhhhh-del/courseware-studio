// Loads the three tracks as swappable modules from ./knowledge
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'knowledge');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const safeId = (id) => String(id || '').toLowerCase().replace(/[^a-z0-9-_]/g, '');

export function listModules() {
  const machines = fs.readdirSync(path.join(ROOT, 'track1', 'machines'))
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const id = f.replace(/\.md$/, '');
      const first = read(path.join('track1', 'machines', f)).split('\n').find((l) => l.startsWith('#')) || id;
      return { id, label: first.replace(/^#+\s*/, '') };
    });
  const identities = fs.readdirSync(path.join(ROOT, 'track3', 'identity'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const j = JSON.parse(read(path.join('track3', 'identity', f)));
      return { id: j.id, label: j.label };
    });
  return { machines, identities };
}

export function getIdentity(id) {
  const file = path.join('track3', 'identity', `${safeId(id) || 'smeot'}.json`);
  return JSON.parse(read(file));
}

export function getCurriculum() {
  return JSON.parse(read('curriculum.json'));
}

export function saveCurriculum(obj) {
  if (!obj || !Array.isArray(obj.weeks)) throw new Error('Curriculum needs a weeks array');
  fs.writeFileSync(path.join(ROOT, 'curriculum.json'), JSON.stringify(obj, null, 2));
}

export function getMachine(id) {
  return read(path.join('track1', 'machines', `${safeId(id)}.md`));
}

export function saveMachine(id, markdown) {
  const clean = safeId(id);
  if (!clean) throw new Error('Machine id needed (letters, numbers, - or _)');
  if (!/1\.4|machine sub-module/i.test(markdown)) {
    throw new Error('A machine module must follow the 1.4 structure (see 1.6 replacement protocol).');
  }
  fs.writeFileSync(path.join(ROOT, 'track1', 'machines', `${clean}.md`), markdown);
  return clean;
}

// Build the full knowledge context for one generation.
export function buildKnowledge({ machine = 'doosan-m1013-smeot', identity = 'smeot', smeotContext = true }) {
  let machineText = getMachine(machine);
  if (!smeotContext) {
    // Strip the local SMEOT block when that context is off (Track 1, 1.4 rule).
    machineText = machineText.split(/^### Local configuration/m)[0];
  }
  const id = getIdentity(identity);
  const identityText = [
    `## 3.2 Active Visual Identity Sub-Module: ${id.label}`,
    `Status: ${id.status}`,
    `Institution: ${id.institution}. Module: ${id.module}.`,
    `Colors: primary #${id.colors.primary}, secondary #${id.colors.secondary}, surface #${id.colors.surface}, base #${id.colors.base}, safety #${id.colors.safety}.`,
    `Font: ${id.font}. Sizes: title ${id.sizes.title}pt, subheading ${id.sizes.subheading}pt, body ${id.sizes.body}pt.`,
    `Page: ${id.page.size} ${id.page.orientation}, ${id.page.marginMm} mm margins. Address students with "${id.address}".`,
  ].join('\n');
  return {
    orchestration: read('00_orchestration.md'),
    track1: [read('track1/core.md'), machineText, read('track1/practice-bank.md')].join('\n\n'),
    track2: read('track2/blueprint.md'),
    track3: [read('track3/core.md'), identityText].join('\n\n'),
    identity: id,
  };
}
