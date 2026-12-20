import { expect, fn, within } from 'storybook/test';
import PresentationStreetmix from './PresentationStreetmix.vue';

export default {
  title: 'Components/Presentation/PresentationStreetmix', component: PresentationStreetmix,
  args: { item: { id: 'streetmix-invalid', kind: 'streetmix', url: 'https://example.test/design/1', stale: false }, ideaId: '101', ideaTitle: 'Make the Elm Street crossing safer', onStatus: fn() },
  argTypes: { item: { control: 'object' }, ideaId: { control: 'text' }, ideaTitle: { control: 'text' }, onStatus: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Streetmix media surface. This isolated catalog story demonstrates invalid-link recovery without embedding Streetmix or making external requests; production screens provide the saved street link.' } } },
  render: args => ({ components: { PresentationStreetmix }, setup: () => ({ args }), template: '<PresentationStreetmix v-bind="args" style="width: min(100vw, 720px); height: min(60vh, 420px);" @status="args.onStatus" />' }),
};
export const InvalidLink = { tags: ['visual'], play: async ({ canvasElement }) => expect(within(canvasElement).getByRole('status')).toHaveTextContent('invalid link') };
export const StaleLink = { args: { item: { id: 'streetmix-stale', kind: 'streetmix', url: 'https://example.test/design/1', stale: true } }, tags: ['visual'], play: async ({ canvasElement }) => {
  await expect(within(canvasElement).getByRole('status')).toBeTruthy();
  await expect(within(canvasElement).getByText('Saved design preview may be out of date.')).toBeTruthy();
} };
