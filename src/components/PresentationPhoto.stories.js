import { expect, fn, within } from 'storybook/test';
import PresentationPhoto from './PresentationPhoto.vue';
import { idea } from '../../stories/support/fixtures.js';

export default {
  title: 'Components/Presentation/PresentationPhoto', component: PresentationPhoto,
  args: { src: idea.content.photos[0].url, alt: 'Current crossing at Elm Street', frame: { scale: 1, centerX: 0.5, centerY: 0.5 }, interactive: false, animateFrame: false, item: { id: 'photo-1', kind: 'photo' }, aspectRatio: 16 / 9, onFrame: fn(), onStatus: fn(), onSwipe: fn() },
  argTypes: {
    src: { control: 'text' }, alt: { control: 'text' }, frame: { control: 'object' }, interactive: { control: 'boolean' }, animateFrame: { control: 'boolean' },
    item: { control: false }, aspectRatio: { control: { type: 'number', min: 0.5, max: 2.4 } }, onFrame: { table: { disable: true } }, onStatus: { table: { disable: true } }, onSwipe: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Presentation image viewport with optional pointer pan, pinch, wheel zoom and horizontal swipe. Streetmix items stay fixed framed. The image fixture is local to the catalog.' } } },
  render: args => ({ components: { PresentationPhoto }, setup: () => ({ args }), template: '<PresentationPhoto v-bind="args" style="height: min(70vh, 600px);" @frame="args.onFrame" @status="args.onStatus" @swipe="args.onSwipe" />' }),
};
export const ReadOnlyPhoto = { tags: ['visual'], play: async ({ canvasElement, args }) => {
  const image = within(canvasElement).getByRole('img', { name: args.alt });
  await expect(image).toBeTruthy();
  await expect(canvasElement.querySelector('.presentation-photo-frame')?.getAttribute('style')).toContain('aspect-ratio');
} };
export const InteractivePhoto = { args: { interactive: true }, tags: ['visual'], play: async ({ canvasElement }) => expect(canvasElement.querySelector('.presentation-photo-frame')).toHaveClass('is-interactive') };
export const BrokenImage = { args: { src: 'data:image/png;base64,invalid' }, tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.findByRole('status')).resolves.toBeTruthy();
} };
