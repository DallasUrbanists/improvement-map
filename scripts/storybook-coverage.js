import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const ledgerPath = path.join(root, 'docs/storybook-coverage.json');
const built = process.argv.includes('--built');
const errors = [];
const warnings = [];

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}

function slash(file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function readBuiltIndex() {
  const candidates = [
    path.join(root, 'storybook-static/index.json'),
    path.join(root, 'storybook-static/stories.json'),
  ];
  const file = candidates.find(candidate => fs.existsSync(candidate));
  if (!file) {
    errors.push('Built Storybook index is missing; run `npm run build:storybook` first.');
    return [];
  }
  try {
    const json = JSON.parse(fs.readFileSync(file, 'utf8'));
    const entries = json.entries || json.stories || {};
    return Object.entries(entries).map(([id, entry]) => ({ id, ...entry }));
  } catch (error) {
    errors.push(`Could not read ${slash(file)}: ${error.message}`);
    return [];
  }
}

if (!fs.existsSync(ledgerPath)) {
  console.error('Missing docs/storybook-coverage.json.');
  process.exit(1);
}

let ledger;
try {
  ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
} catch (error) {
  console.error(`Invalid docs/storybook-coverage.json: ${error.message}`);
  process.exit(1);
}

if (ledger.schemaVersion !== 1 || !Array.isArray(ledger.sources)) {
  errors.push('Ledger must have schemaVersion: 1 and a sources array.');
}
if (ledger.stateGaps !== undefined && !Array.isArray(ledger.stateGaps)) errors.push('stateGaps must be an array.');

const sourceFiles = walk(path.join(root, 'src')).filter(file => file.endsWith('.vue'));
const sourceByPath = new Map(sourceFiles.map(file => [slash(file), file]));
const entries = Array.isArray(ledger.sources) ? ledger.sources : [];
const ledgerBySource = new Map();
const directStoryOwners = new Map();
const canonicalTitleOwners = new Map();
let retainedComponents = 0;
let directComponents = 0;
let screens = 0;
let exceptions = 0;
let missingStates = 0;
let pendingBuiltIds = 0;
let pendingBehaviorAssertions = 0;

for (const entry of entries) {
  if (!entry || typeof entry.source !== 'string') {
    errors.push('Every ledger entry needs a repository-relative source path.');
    continue;
  }
  if (ledgerBySource.has(entry.source)) errors.push(`Duplicate ledger source: ${entry.source}`);
  ledgerBySource.set(entry.source, entry);
  const source = sourceByPath.get(entry.source);
  if (!source) errors.push(`Ledger source does not exist: ${entry.source}`);
  const expectedKind = entry.source === 'src/App.vue' ? 'app-shell'
    : entry.source.startsWith('src/views/') ? 'view'
      : entry.source.startsWith('src/components/') ? 'component' : null;
  if (!expectedKind || entry.kind !== expectedKind) errors.push(`Invalid kind for ${entry.source}; expected ${expectedKind || 'a src Vue file'}.`);
  if (!['direct', 'screen', 'exception'].includes(entry.coverage)) errors.push(`Invalid coverage value for ${entry.source}.`);
  if (entry.exception !== null && entry.coverage !== 'exception') errors.push(`${entry.source} has an exception without exception coverage.`);
  if (entry.coverage === 'exception') {
    exceptions += 1;
    if (!entry.exception?.reason || !entry.exception?.scenario || !entry.exception?.testOwner || entry.exception?.userConfirmed !== true) {
      errors.push(`${entry.source} exception needs a reason, scenario, test owner, and user-confirmed decision.`);
    }
  }
  if (!Array.isArray(entry.storyIds) || !Array.isArray(entry.states)) errors.push(`${entry.source} needs storyIds and states arrays.`);
  if (!entry.visualStatus || !['pending', 'reviewed'].includes(entry.visualStatus.status)) errors.push(`${entry.source} needs pending or reviewed visualStatus.`);

  if (entry.kind === 'component' && entry.coverage !== 'exception') {
    retainedComponents += 1;
    if (entry.coverage === 'direct') directComponents += 1;
    else errors.push(`Retained component lacks direct coverage: ${entry.source}`);
  }
  if (entry.kind !== 'component' && entry.coverage === 'screen') screens += 1;
  if (entry.coverage !== 'exception' && !entry.storyFile) missingStates += 1;
  if (entry.coverage !== 'exception' && entry.storyFile && !entry.storyIds?.length) pendingBuiltIds += 1;
  for (const state of entry.states || []) {
    if (!state?.name || !Array.isArray(state.storyIds) || !Array.isArray(state.behaviorAssertions) || typeof state.visualReviewRequired !== 'boolean') {
      errors.push(`${entry.source} has a malformed state entry.`);
    } else {
      if (!state.storyIds.length && built) errors.push(`${entry.source} state "${state.name}" has no built story ID recorded.`);
      if (!state.behaviorAssertions.length) pendingBehaviorAssertions += 1;
    }
  }
  if (entry.visualStatus?.status === 'reviewed' && !entry.visualStatus.evidenceRef) {
    errors.push(`${entry.source} marks visual review complete without an evidence reference.`);
  }

  if (entry.coverage === 'direct' && source && entry.storyFile) {
    const storyFile = path.resolve(root, entry.storyFile);
    if (!fs.existsSync(storyFile)) errors.push(`${entry.source} points to missing story file ${entry.storyFile}.`);
    else {
      const story = fs.readFileSync(storyFile, 'utf8');
      const previousOwner = directStoryOwners.get(entry.storyFile);
      if (previousOwner) errors.push('Duplicate direct story ownership: ' + previousOwner + ' and ' + entry.source + ' both use ' + entry.storyFile + '.');
      directStoryOwners.set(entry.storyFile, entry.source);
      const canonicalTitle = story.match(/title\s*:\s*['"]([^'"]+)['"]/)?.[1];
      if (!canonicalTitle) errors.push(entry.storyFile + ' has no canonical Storybook title.');
      else {
        const previousTitleOwner = canonicalTitleOwners.get(canonicalTitle);
        if (previousTitleOwner) errors.push('Duplicate canonical Storybook title "' + canonicalTitle + '": ' + previousTitleOwner + ' and ' + entry.storyFile + '.');
        canonicalTitleOwners.set(canonicalTitle, entry.storyFile);
      }
      const componentName = path.basename(entry.source, '.vue');
      const importsComponent = new RegExp(`import\\s+${componentName}\\s+from\\s+['"][^'"]+${componentName}\\.vue['"]`).test(story);
      const associatesComponent = new RegExp(`component\\s*:\\s*${componentName}\\b`).test(story);
      if (!importsComponent || !associatesComponent) errors.push(`${entry.storyFile} does not directly associate its production ${componentName} component.`);
    }
  }
}

for (const source of sourceFiles) {
  const relative = slash(source);
  if (!ledgerBySource.has(relative)) errors.push(`Vue source is unaccounted for: ${relative}`);
}
for (const relative of ledgerBySource.keys()) {
  if (!sourceByPath.has(relative)) errors.push(`Stale ledger source is no longer in src/: ${relative}`);
}
for (const gap of ledger.stateGaps || []) {
  if (!gap?.source || !gap?.state || !gap?.reason || !sourceByPath.has(gap.source)) errors.push('Each state gap needs an existing source, state and reason.');
  else warnings.push(`${gap.source}: ${gap.state} — ${gap.reason}`);
}

let builtEntries = [];
if (built) {
  builtEntries = readBuiltIndex().filter(entry => entry.type === 'story' || entry.type == null);
  const byImportPath = new Map();
  for (const entry of builtEntries) {
    const key = (entry.importPath || '').replace(/^\.\//, '').replace(/\\/g, '/');
    const list = byImportPath.get(key) || [];
    list.push(entry);
    byImportPath.set(key, list);
  }
  for (const entry of entries) {
    if (entry.coverage === 'exception' || !entry.storyFile) continue;
    const storyPath = entry.storyFile.replace(/\\/g, '/');
    const discovered = byImportPath.get(storyPath) || [];
    const discoveredIds = new Set(discovered.map(story => story.id));
    if (!discovered.length) errors.push(`Built catalog is missing ${entry.storyFile}.`);
    if (entry.kind === 'component' && entry.coverage === 'direct' && !discovered.some(story => typeof story.id === 'string' && story.id)) {
      errors.push(`Built catalog did not discover a story for ${entry.source}.`);
    }
    for (const id of entry.storyIds || []) if (!discoveredIds.has(id)) errors.push(`Built story ID ${id} for ${entry.source} is absent or belongs to a different story file.`);
    for (const state of entry.states || []) for (const id of state.storyIds || []) {
      if (!discoveredIds.has(id)) errors.push(`Built state story ID ${id} for ${entry.source} is missing.`);
    }
  }
}

console.log(`Vue source accounting: ${ledgerBySource.size}/${sourceFiles.length}`);
console.log(`Retained components directly represented: ${directComponents}/${retainedComponents}`);
console.log(`Views/app shell accounted as screens: ${screens}; confirmed exceptions: ${exceptions}`);
console.log(`Built stories inspected: ${built ? builtEntries.length : 'not requested'}`);
console.log(`Sources without a story file: ${missingStates}`);
console.log(`Story files awaiting built IDs: ${pendingBuiltIds}`);
console.log(`States awaiting documented behavior assertions: ${pendingBehaviorAssertions}`);
console.log(`Known applicable-state gaps: ${(ledger.stateGaps || []).length}`);
const visualStates = entries.flatMap(entry => (entry.states || []).filter(state => state.visualReviewRequired).map(state => ({ state, status: entry.visualStatus?.status })));
console.log(`Visual state entries reviewed: ${visualStates.filter(item => item.status === 'reviewed').length}/${visualStates.length}`);
for (const warning of new Set(warnings)) console.warn(`PENDING: ${warning}`);
for (const error of errors) console.error(`ERROR: ${error}`);
process.exitCode = errors.length ? 1 : 0;
