import { expect, fn, userEvent, within } from 'storybook/test';
import AlbumPaginator from './AlbumPaginator.vue';

export default {
  title: 'Components/Navigation/AlbumPaginator', component: AlbumPaginator,
  args: { index: 1, total: 3, label: 'Idea photos', itemLabel: 'photo', buttonClass: '', onPrevious: fn(), onNext: fn() },
  argTypes: {
    index: { control: { type: 'number', min: 0 }, description: 'Zero-based index of the current item.' },
    total: { control: { type: 'number', min: 0 }, description: 'Number of available items.' },
    label: { control: 'text', description: 'Accessible label for the navigation group.' },
    itemLabel: { control: 'text', description: 'Singular name used by previous and next buttons.' },
    buttonClass: { control: 'text', description: 'Optional caller-provided button class.' },
    onPrevious: { table: { disable: true } }, onNext: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Previous and next controls for a bounded album. Emits previous/next without changing its controlled index; the parent owns album state.' } } },
  render: (args, { globals }) => ({ components: { AlbumPaginator }, setup: () => ({ args, theme: globals.theme }), template: '<div class="presentation-shell" :class="theme" style="min-height: 100vh; padding: 16px;"><AlbumPaginator v-bind="args" @previous="args.onPrevious" @next="args.onNext" /></div>' }),
};
export const Middle = { name: 'Middle item', tags: ['visual'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('group', { name: args.label })).toBeTruthy();
  await expect(canvas.getByText('2 / 3')).toBeTruthy();
  await expect(canvas.getByRole('button', { name: 'Previous photo' })).toBeEnabled();
  await expect(canvas.getByRole('button', { name: 'Next photo' })).toBeEnabled();
} };
export const Empty = { args: { index: 0, total: 0 }, name: 'Empty album', tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByText('0 / 0')).toBeTruthy();
  await expect(canvas.getByRole('button', { name: 'Next photo' })).toBeDisabled();
} };
export const Interaction = { name: 'Navigation events', args: { index: 0 }, tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('button', { name: 'Previous photo' })).toBeDisabled();
  await userEvent.click(canvas.getByRole('button', { name: 'Next photo' }));
  await expect(args.onNext).toHaveBeenCalledTimes(1);
} };
