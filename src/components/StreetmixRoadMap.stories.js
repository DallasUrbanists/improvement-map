import { expect, fn, within } from 'storybook/test';
import StreetmixRoadMap from './StreetmixRoadMap.vue';

const candidates = [{ osmWayId: 301, name: 'Elm Street', distanceMeters: 22, bearingDegrees: 90, highway: 'residential', geometry: [[{ latitude: 32.78, longitude: -96.8 }, { latitude: 32.781, longitude: -96.8 }]], snappedCoordinate: { latitude: 32.78, longitude: -96.8 } }];
export default {
  title: 'Components/Maps/StreetmixRoadMap', component: StreetmixRoadMap,
  args: { candidates, coordinate: { latitude: 32.78, longitude: -96.8 }, selected: null, onSelect: fn() },
  argTypes: { candidates: { control: 'object' }, coordinate: { control: 'object' }, selected: { control: 'text' }, onSelect: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Map companion to the nearby-street list. When Google Maps credentials are unavailable it reports the map fallback and leaves the accessible street list usable.' } } },
};
export const MapFallback = { tags: ['visual'], play: async ({ canvasElement }) => {
  await expect(within(canvasElement).findByRole('status')).resolves.toBeTruthy();
  await expect(within(canvasElement).queryByRole('region', { name: 'Street choices map' })).toBeNull();
} };
export const SelectedStreet = { args: { selected: 301 }, tags: ['visual'], play: async ({ canvasElement }) => expect(canvasElement.querySelector('.streetmix-road-map')).toBeTruthy() };
