<template>
  <section class="diagram-view">
    <div class="diagram-view__content">
      <header class="diagram-view__header">
        <p class="diagram-view__eyebrow">Temporary proof of concept</p>
        <h1 class="diagram-view__title">Location diagram</h1>
        <p class="diagram-view__muted" data-testid="active-diagram-coordinates">{{ activeLocationData.center.lat }}, {{ activeLocationData.center.lon }} · North up</p>
        <p class="diagram-view__intro">Compare Version Two and Current street diagrams using the renderer selector below. Rail shapes and colors come from the supplied local GeoJSON catalog. Generate a custom preview from live OpenStreetMap data or browse the twenty saved examples. No live rail geometry requests are needed.</p>
      </header>

      <form class="diagram-view__coordinate-form" @submit.prevent="generateFromCoordinates" :aria-busy="isGenerating">
        <label for="diagram-coordinates" class="diagram-view__label">Coordinates (latitude, longitude)</label>
        <div class="diagram-view__coordinate-controls">
          <input id="diagram-coordinates" v-model="coordinateInput" type="text" autocomplete="off" :spellcheck="false"
            placeholder="32.78145881782909, -96.7994967769097" :aria-invalid="Boolean(generationError)"
            aria-describedby="diagram-coordinate-help diagram-coordinate-error"
          class="diagram-view__coordinate-input" />
        <button type="submit" :disabled="isGenerating" class="diagram-view__button">{{ isGenerating ? 'Generating…' : 'Generate diagram' }}</button>
        <button v-if="isGenerating" type="button" @click="cancelGeneration" class="diagram-view__text-button">Cancel</button>
        <button type="button" @click="resetExample" class="diagram-view__text-button">Reset example</button>
        </div>
        <p id="diagram-coordinate-help" class="diagram-view__help">Enter latitude, longitude. Generating sends these coordinates to public OSM/Overpass services to fetch nearby streets, buildings, stops, and administrative areas. Rail shapes remain local. Results are not saved.</p>
        <p v-if="generationStatus" class="diagram-view__status" role="status" aria-live="polite">{{ generationStatus }}</p>
        <p v-if="generationError" id="diagram-coordinate-error" class="diagram-view__error" role="alert">{{ generationError }}</p>
      </form>

      <div class="diagram-view__renderer-controls">
        <label class="diagram-view__inline-control">Renderer
          <select v-model="rendererVersion" aria-label="Renderer" class="diagram-view__select">
            <option value="current">Current</option>
            <option value="minimal">Version Two</option>
          </select>
        </label>
        <label class="diagram-view__inline-control"><input v-model="showBuildings" type="checkbox" /> Show buildings</label>
        <a :href="imageUrl" download="location-diagram.svg" class="diagram-view__button">Download SVG</a>
        <a :href="osmUrl" target="_blank" rel="noopener noreferrer" class="diagram-view__text-link">Compare with OpenStreetMap</a>
      </div>

      <fieldset class="diagram-view__path-types">
        <legend class="diagram-view__legend">OSM path types</legend>
        <p class="diagram-view__help">Show or hide each highway type across all previews. The map extent stays fixed.</p>
        <div class="diagram-view__path-type-options">
          <label v-for="type in osmPathTypes" :key="type" class="diagram-view__inline-control">
            <input type="checkbox" :checked="!hiddenPathTypes.includes(type)"
              @change="togglePathType(type, $event.target.checked)" />
            {{ type }}
          </label>
        </div>
      </fieldset>

      <div class="diagram-view__previews">
        <figure class="diagram-view__figure">
          <img :src="imageUrl" alt="Schematic of the pinned location, nearby streets, and colored rail transit lines" :width="diagram.width || 480" :height="diagram.height || 480" class="diagram-view__main-preview" data-testid="diagram-preview" />
          <figcaption class="diagram-view__help">Approximately {{ diagram.coverageMeters }} × {{ diagram.coverageHeightMeters || diagram.coverageMeters }} meters. Crosshair = submitted pin.</figcaption>
        </figure>

        <div class="diagram-view__preview-details">
          <h2 class="diagram-view__section-title">Thumbnail-size previews</h2>
          <div class="diagram-view__thumbnails">
            <figure class="diagram-view__figure">
              <img :src="imageUrl" alt="96 pixel diagram preview" width="96" :height="Math.round(96 * (diagram.height || 480) / (diagram.width || 480))" class="diagram-view__thumbnail" />
              <figcaption class="diagram-view__help">96 × {{ Math.round(96 * (diagram.height || 480) / (diagram.width || 480)) }}</figcaption>
            </figure>
            <figure class="diagram-view__figure">
              <img :src="imageUrl" alt="160 pixel diagram preview" width="160" :height="Math.round(160 * (diagram.height || 480) / (diagram.width || 480))" class="diagram-view__thumbnail" />
              <figcaption class="diagram-view__help">160 × {{ Math.round(160 * (diagram.height || 480) / (diagram.width || 480)) }}</figcaption>
            </figure>
          </div>
          <p class="diagram-view__help">Map data © <a href="https://www.openstreetmap.org/copyright" class="diagram-view__text-link" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors · ODbL</a>. Attribution is repeated here so it remains readable beside small previews.</p>
          <div class="diagram-view__info-card">
            <h2 class="diagram-view__section-title">Closest streets</h2>
            <ul class="diagram-view__list">
              <li v-for="street in diagram.streets" :key="street.name" class="diagram-view__list-row">
                <span>{{ street.name }}</span><span class="diagram-view__muted">{{ Math.round(street.distance) }} m</span>
              </li>
            </ul>
          </div>
          <div v-if="diagram.transitLines.length" class="diagram-view__info-card">
            <h2 class="diagram-view__section-title">Rail transit in view</h2>
            <ul class="diagram-view__list">
              <li v-for="line in diagram.transitLines" :key="line.id" class="diagram-view__list-row diagram-view__list-row--start">
                <span class="diagram-view__line-swatch" :style="{ backgroundColor: line.color }" aria-hidden="true"></span>
                <span>{{ line.network }} {{ line.name }}</span>
              </li>
            </ul>
          </div>
          <div class="diagram-view__info-card">
            <h2 class="diagram-view__section-title">Transit stops in view</h2>
            <p v-if="rendererVersion === 'minimal'" class="diagram-view__help">B = OSM bus stop · R = rail stop from the local GeoJSON catalog. Black lines connect rail stop names to their markers.</p>
            <p v-else class="diagram-view__help">B = bus stop · R = rail station · B+R = shared bus/rail station. A leader line connects displaced badges to their actual location.</p>
            <ul class="diagram-view__list">
              <li v-for="stop in diagram.transitStops" :key="stop.id">{{ stop.agencyNames.join(' / ') || 'No matching agency logo' }} · {{ stop.mode === 'bus+rail' ? 'Bus + Rail' : stop.mode === 'rail' ? 'Rail' : 'Bus' }} · {{ stop.name }}</li>
            </ul>
          </div>
          <p class="diagram-view__muted">Selected path types are drawn; up to the four closest named non-service streets receive labels when their type is enabled. Distances are measured to street segments, not map nodes. Service/access roads do not receive closest-street labels.</p>
          <p class="diagram-view__muted">The local catalog contains {{ railCatalog.lines.length }} rail services and is loaded once. Only rail segments intersecting each viewport are processed. Direction/trip variants share offset lanes with rounded bends and aligned branch endpoints. Stop metadata remains independent of the rail shape source.</p>
          <p class="diagram-view__muted">The footer combines nearby intersection/stop context and containing administrative areas. OSM may classify improvement or historic districts as administrative areas. Saved examples retain documented polygon checks; custom previews use the live Overpass containing-area index, not independent polygon verification. Provider coverage and metadata may be incomplete.</p>
          <p class="diagram-view__muted">This route does not change submission or Browse behavior, upload files, or persist generated images. Downloads include embedded logo artwork and work offline. Agency identity comes from OSM network/operator tags or route memberships; unknown agencies use neutral stop badges rather than guessed logos.</p>
        </div>
      </div>

        <section class="diagram-view__additional-locations" aria-labelledby="additional-locations">
          <h2 id="additional-locations" class="diagram-view__section-title diagram-view__section-title--large">Additional test locations</h2>
          <p class="diagram-view__muted">The selected renderer applies to every preview. Coverage adapts to the nearest streets.</p>
          <div class="diagram-view__location-grid" :aria-busy="additionalDiagrams.length < additionalLocations.length">
            <article v-for="(location, index) in additionalDiagrams" :key="location.data.id" class="diagram-view__location-card" :data-testid="`location-${location.data.id}`">
              <h3 class="diagram-view__card-title">Location {{ index + 2 }}</h3>
              <p class="diagram-view__small-muted">{{ location.data.center.lat }}, {{ location.data.center.lon }}</p>
              <p v-if="!location.diagram" class="diagram-view__small-muted">This example could not be rendered.</p>
              <template v-else>
              <img :src="location.imageUrl" :alt="`Location ${index + 2} street diagram with transit stops`" :width="location.diagram.width || 480" :height="location.diagram.height || 480" class="diagram-view__location-image" data-testid="additional-diagram-preview" />
              <p class="diagram-view__small-muted">{{ location.diagram.coverageMeters }} × {{ location.diagram.coverageHeightMeters || location.diagram.coverageMeters }} m · North up</p>
              <p class="diagram-view__small-copy">Administrative area: {{ location.diagram.administrativeBoundary?.name || 'Unavailable' }}</p>
              <p class="diagram-view__small-copy">Closest streets: {{ location.diagram.streets.map(street => street.name).join(', ') }}</p>
              <p class="diagram-view__small-copy">Rail routes: {{ location.diagram.transitLines.map(line => line.name).join(', ') || 'None in view' }}</p>
              <p class="diagram-view__small-copy">Stop agencies: {{ [...new Set(location.diagram.transitStops.flatMap(stop => stop.agencyNames))].join(', ') || 'None identified' }}</p>
              <p v-if="location.unmatchedStops.length" class="diagram-view__small-muted">No supplied logo for: {{ location.unmatchedStops.map(stop => stop.name).join(', ') }}. Neutral badges are intentional.</p>
              <div class="diagram-view__location-links">
                <a :href="location.imageUrl" :download="`location-diagram-${index + 2}.svg`" :aria-label="`Download SVG for location ${index + 2}`" class="diagram-view__text-link">Download SVG</a>
                <a :href="mapUrl(location.data.center)" target="_blank" rel="noopener noreferrer" :aria-label="`Compare location ${index + 2} with OpenStreetMap`" class="diagram-view__text-link">Compare map</a>
            </div>
              </template>
          </article>
        </div>
        <p v-if="additionalDiagrams.length < additionalLocations.length" class="diagram-view__muted">Preparing additional examples…</p>
        <p class="diagram-view__help">Map data © <a href="https://www.openstreetmap.org/copyright" class="diagram-view__text-link">OpenStreetMap contributors · ODbL</a>. Agency logos identify service providers, not sponsorship. Stop metadata may be incomplete or out of date.</p>
      </section>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, shallowRef, watch, onBeforeUnmount } from 'vue';
import locationData from '../data/test-location-osm.json';
import existingAdditionalLocations from '../data/additional-test-locations-osm.json';
import extraLocations from '../data/extra-test-locations-osm.json';
import artsDistrictLocation from '../data/arts-district-test-location.json';
import downtownLocation from '../data/downtown-test-location.json';
import existingAdministrativeBoundaries from '../data/test-location-boundaries.json';
import extraAdministrativeBoundaries from '../data/extra-test-location-boundaries.json';
import { generateLocationDiagram } from '../services/locationDiagram';
import { generateVersionTwoLocationDiagram, DEFAULT_HIDDEN_PATH_TYPES } from '../services/locationDiagramVersionTwo';
import { railCatalog } from '../services/railCatalog';
import { parseCoordinateString, fetchLocationData } from '../services/liveLocationData';

const additionalLocations = [existingAdditionalLocations[0], artsDistrictLocation.data, downtownLocation.data,
  ...existingAdditionalLocations.slice(1), ...extraLocations];
const administrativeBoundaries = { ...existingAdministrativeBoundaries, ...extraAdministrativeBoundaries,
  [artsDistrictLocation.data.id]: artsDistrictLocation.administrativeBoundary,
  [downtownLocation.data.id]: downtownLocation.administrativeBoundary };
const showBuildings = ref(true);
const rendererVersion = ref('minimal');
const activeLocationData = shallowRef(locationData);
const hiddenPathTypes = ref([...DEFAULT_HIDDEN_PATH_TYPES]);
const osmPathTypes = computed(() => [...new Set([activeLocationData.value, ...additionalLocations]
  .flatMap((data) => (data.elements || [])
    .filter((element) => element.tags?.highway && element.geometry?.length >= 2)
    .map((element) => element.tags.highway)))].sort());
function togglePathType(type, visible) {
  hiddenPathTypes.value = visible ? hiddenPathTypes.value.filter((value) => value !== type)
    : [...new Set([...hiddenPathTypes.value, type])];
}
const activeBoundary = shallowRef(administrativeBoundaries[locationData.id]);
const coordinateInput = ref(`${locationData.center.lat}, ${locationData.center.lon}`);
const isGenerating = ref(false);
const generationError = ref('');
const generationStatus = ref('');
let generationId = 0;
let generationController = null;

function cancelGeneration() {
  generationId++;
  generationController?.abort();
  generationController = null;
  isGenerating.value = false;
  generationStatus.value = 'Generation canceled. Previous preview retained.';
}

function resetExample() {
  cancelGeneration();
  activeLocationData.value = locationData;
  activeBoundary.value = administrativeBoundaries[locationData.id];
  coordinateInput.value = `${locationData.center.lat}, ${locationData.center.lon}`;
  generationError.value = '';
  generationStatus.value = '';
}

async function generateFromCoordinates() {
  if (isGenerating.value) return;
  generationError.value = '';
  let center;
  try {
    center = parseCoordinateString(coordinateInput.value);
  } catch (error) {
    generationStatus.value = '';
    generationError.value = error.message;
    return;
  }
  const requestId = ++generationId;
  generationController = new AbortController();
  isGenerating.value = true;
  generationStatus.value = 'Fetching OpenStreetMap data…';
  try {
    const result = await fetchLocationData(center, {
      signal: generationController.signal,
      onProgress: (message) => { if (requestId === generationId) generationStatus.value = message; },
    });
    if (requestId !== generationId) return;
    generateLocationDiagram(result.data, { ...center, buildings: showBuildings.value,
      administrativeBoundary: result.administrativeBoundary, railCatalog });
    activeLocationData.value = result.data;
    activeBoundary.value = result.administrativeBoundary;
    generationStatus.value = `Generated diagram for ${center.lat}, ${center.lon}.`;
    if (result.data.provenance?.acquisitions.at(-1)?.administrativeAreaIndexAvailable === false) {
      generationStatus.value += ' Administrative boundary labels are unavailable from this provider.';
    }
  } catch (error) {
    if (requestId !== generationId) return;
    generationStatus.value = '';
    generationError.value = `${error.message || 'Unable to load map data.'} Previous preview retained.`;
  } finally {
    if (requestId === generationId) {
      isGenerating.value = false;
      generationController = null;
    }
  }
}

onBeforeUnmount(() => {
  generationId++;
  generationController?.abort();
});

const diagram = computed(() => {
  return renderDiagram(activeLocationData.value, activeLocationData.value.center, activeBoundary.value);
});
function renderDiagram(data, center, boundary = null) {
  const options = { ...center, buildings: showBuildings.value, administrativeBoundary: boundary, railCatalog,
    hiddenPathTypes: hiddenPathTypes.value };
  return rendererVersion.value === 'minimal'
    ? generateVersionTwoLocationDiagram(data, options)
    : generateLocationDiagram(data, options);
}
const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const mapUrl = ({ lat, lon }) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=19/${lat}/${lon}`;
const imageUrl = computed(() => svgUrl(diagram.value.svg));
const osmUrl = computed(() => mapUrl(activeLocationData.value.center));
// Yield between examples so that the primary diagram and controls are usable
// while the gallery renders. Discard queued work after an option change or exit.
const additionalDiagrams = shallowRef([]);
watch([rendererVersion, showBuildings, hiddenPathTypes], (_, previous, onCleanup) => {
  additionalDiagrams.value = [];
  let frame = requestAnimationFrame(renderNext);
  onCleanup(() => cancelAnimationFrame(frame));
  function renderNext() {
    const data = additionalLocations[additionalDiagrams.value.length];
    if (!data) return;
    const entry = { data };
    try {
      const diagram = renderDiagram(data, data.center, administrativeBoundaries[data.id]);
      entry.imageUrl = svgUrl(diagram.svg);
      entry.unmatchedStops = rendererVersion.value === 'current' ? diagram.transitStops.filter(stop => !stop.agencies.length) : [];
      entry.diagram = diagram;
    } catch (error) {
      console.warn('Could not render saved diagram', data.id, error);
    }
    additionalDiagrams.value = [...additionalDiagrams.value, entry];
    if (additionalDiagrams.value.length < additionalLocations.length) frame = requestAnimationFrame(renderNext);
  }
}, { immediate: true });
</script>

<style scoped>
.diagram-view { height: 100%; overflow-y: auto; background: #fafafa; color: #18181b; }
:global(.dark) .diagram-view { background: #09090b; color: #f4f4f5; }
.diagram-view__content { max-width: 64rem; margin-inline: auto; padding: 20px; }
.diagram-view__content > * + * { margin-top: 24px; }
.diagram-view__header > * + * { margin-top: 8px; }
.diagram-view__eyebrow, .diagram-view__help, .diagram-view__small-muted { color: #52525b; }
:global(.dark) .diagram-view__eyebrow, :global(.dark) .diagram-view__help, :global(.dark) .diagram-view__small-muted { color: #a1a1aa; }
.diagram-view__eyebrow { font-size: 12px; text-transform: uppercase; letter-spacing: .1em; }
.diagram-view__title { margin: 0; font-size: 24px; font-weight: 700; }
.diagram-view__muted { color: #52525b; font-size: 14px; }
:global(.dark) .diagram-view__muted { color: #a1a1aa; }
.diagram-view__intro { max-width: 42rem; font-size: 14px; }
.diagram-view__coordinate-form, .diagram-view__path-types, .diagram-view__info-card, .diagram-view__location-card { padding: 16px; border: 1px solid #d4d4d8; border-radius: 12px; }
:global(.dark) .diagram-view__coordinate-form, :global(.dark) .diagram-view__path-types, :global(.dark) .diagram-view__info-card, :global(.dark) .diagram-view__location-card { border-color: #3f3f46; }
.diagram-view__coordinate-form > * + *, .diagram-view__path-types > * + *, .diagram-view__info-card > * + *, .diagram-view__location-card > * + * { margin-top: 12px; }
.diagram-view__label, .diagram-view__legend { font-size: 14px; font-weight: 700; }
.diagram-view__legend { padding-inline: 4px; }
.diagram-view__coordinate-controls, .diagram-view__renderer-controls, .diagram-view__path-type-options, .diagram-view__thumbnails, .diagram-view__location-links { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.diagram-view__coordinate-input { width: 100%; min-width: 0; padding: 8px 12px; border: 1px solid #a1a1aa; border-radius: 8px; background: #fff; font-size: 14px; }
:global(.dark) .diagram-view__coordinate-input { border-color: #52525b; background: #18181b; }
.diagram-view__button { display: inline-flex; align-items: center; justify-content: center; padding: 8px 16px; border: 0; border-radius: 8px; background: #1d4ed8; color: #fff; font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer; }
.diagram-view__button:disabled { opacity: .5; cursor: default; }
.diagram-view__text-button, .diagram-view__text-link { padding: 0; border: 0; background: none; color: #1d4ed8; font-size: 14px; text-decoration: underline; cursor: pointer; }
:global(.dark) .diagram-view__text-button, :global(.dark) .diagram-view__text-link { color: #93c5fd; }
.diagram-view__help, .diagram-view__small-muted { font-size: 12px; }
.diagram-view__status, .diagram-view__error { font-size: 14px; }
.diagram-view__error { color: #b91c1c; }
:global(.dark) .diagram-view__error { color: #f87171; }
.diagram-view__inline-control { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; }
.diagram-view__select { padding: 4px 8px; border: 1px solid #a1a1aa; border-radius: 8px; background: #fff; }
:global(.dark) .diagram-view__select { border-color: #52525b; background: #18181b; }
.diagram-view__previews { display: grid; align-items: start; gap: 32px; }
.diagram-view__figure, .diagram-view__preview-details { display: grid; gap: 8px; }
.diagram-view__preview-details { gap: 20px; }
.diagram-view__main-preview { width: 100%; max-width: 480px; height: auto; border: 1px solid #d4d4d8; border-radius: 16px; }
.diagram-view__thumbnail { border: 1px solid #d4d4d8; border-radius: 8px; }
.diagram-view__section-title, .diagram-view__card-title { margin: 0; font-weight: 700; }
.diagram-view__section-title--large { font-size: 20px; }
.diagram-view__list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; font-size: 14px; }
.diagram-view__list-row { display: flex; justify-content: space-between; gap: 16px; }
.diagram-view__list-row--start { align-items: flex-start; justify-content: flex-start; gap: 12px; }
.diagram-view__line-swatch { width: 32px; height: 6px; flex: none; border-radius: 999px; }
.diagram-view__list-row > span:first-child[aria-hidden="true"] { width: 32px; height: 6px; flex: none; border-radius: 999px; }
.diagram-view__additional-locations > * + * { margin-top: 16px; }
.diagram-view__location-grid { display: grid; gap: 20px; }
.diagram-view__location-card { min-width: 0; }
.diagram-view__location-image { width: 100%; height: auto; border-radius: 8px; }
.diagram-view__small-copy { font-size: 12px; overflow-wrap: break-word; }
.diagram-view__location-links { font-size: 12px; }
@media (min-width: 640px) { .diagram-view__content { padding: 32px; } .diagram-view__coordinate-input { flex: 1; } }
@media (min-width: 768px) { .diagram-view__previews { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 640px) { .diagram-view__location-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 1024px) { .diagram-view__location-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
</style>
