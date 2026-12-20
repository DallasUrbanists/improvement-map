import { expect, within } from 'storybook/test';
import PresentationDescription from './PresentationDescription.vue';

export default {
  title: 'Components/Presentation/PresentationDescription', component: PresentationDescription,
  args: { title: 'Make the Elm Street crossing safer', text: 'Improve visibility at the crossing, add curb ramps, and connect the sidewalk to the nearby bus stop.' },
  argTypes: { title: { control: 'text' }, text: { control: 'text' } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Resizes text to fit the available preview element. The direct story sets dimensions on the component root because the production preview is sized by its presentation host.' } } },
  render: (args, { globals }) => ({ components: { PresentationDescription }, setup: () => ({ args, theme: globals.theme }), template: '<div class="presentation-shell" :class="theme" style="width: 100vw; min-height: 100vh; padding: 32px;"><PresentationDescription v-bind="args" style="width: min(100%, 720px); height: min(60vh, 420px); padding: 32px;" /></div>' }),
};
export const TwoLineDescription = { tags: ['visual'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('heading', { name: args.title })).toBeTruthy();
  await expect(canvas.getByText(args.text)).toBeTruthy();
  await expect(canvasElement.querySelector('.remote-description-content')?.style.getPropertyValue('--description-preview-scale')).not.toBe('');
} };
export const LongDescription = { args: { text: 'Improve visibility, add a raised pedestrian crossing, shorten the curb radius, improve lighting, and connect the route to nearby transit. '.repeat(7) }, tags: ['visual'], play: async ({ canvasElement }) => expect(canvasElement.querySelector('.remote-description-content')).toBeTruthy() };
