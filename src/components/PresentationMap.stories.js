import { expect, fn, within } from 'storybook/test';
import PresentationMap from './PresentationMap.vue';

const camera = { latitude: 32.7767, longitude: -96.797, zoom: 13 };
const idea = { id: '101', summary: 'Make the Elm Street crossing safer', emoji: '🚶', location: { latitude: 32.78, longitude: -96.8 } };
export default {
  title: 'Components/Presentation/PresentationMap', component: PresentationMap,
  args: { camera, style: 'streets', theme: 'dark', rails: true, iconStyle: { size: 100, animationEnabled: true, pulseSize: 1.5, pulseSpeed: 1, bobbingRotation: 8, bobbingSpeed: 1, animationEasing: 'ease-in-out' }, animateCamera: false, ideaTransitioning: false, interactive: true, idea, role: 'screen', label: 'Presentation map', onCamera: fn(), onStatus: fn() },
  argTypes: {
    camera: { control: 'object' }, style: { control: 'inline-radio', options: ['streets', 'satellite'] }, theme: { control: 'inline-radio', options: ['light', 'dark'] }, rails: { control: 'boolean' },
    iconStyle: { control: 'object' }, animateCamera: { control: 'boolean' }, ideaTransitioning: { control: 'boolean' }, interactive: { control: 'boolean' },
    idea: { control: 'object' }, role: { control: 'inline-radio', options: ['screen', 'receiver', 'controller'] }, label: { control: 'text' }, onCamera: { table: { disable: true } }, onStatus: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Presentation-owned map canvas. Uses the real Google Maps integration when configured; when the catalog build has no map key it renders the explicit unavailable state without a network request.' } } },
  render: args => ({ components: { PresentationMap }, setup: () => ({ args }), template: '<PresentationMap v-bind="args" style="height: 60vh;" @camera="args.onCamera" @status="args.onStatus" />' }),
};
export const MapUnavailableWithoutCredentials = { name: 'Unavailable without map credentials', tags: ['visual'], play: async ({ canvasElement }) => {
  await expect(within(canvasElement).findByRole('status')).resolves.toBeTruthy();
} };
export const NonInteractiveReceiver = { args: { role: 'receiver', interactive: false }, tags: ['visual'], play: async ({ canvasElement }) => expect(canvasElement.querySelector('[data-presentation-map="receiver"]')).toBeTruthy() };
