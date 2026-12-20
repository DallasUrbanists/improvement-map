import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ref, watch } from 'vue';
import PhotoSlider from './PhotoSlider.vue';
import { idea } from '../../stories/support/fixtures.js';

const photos = [
  { id: 'crossing', url: idea.content.photos[0].url, caption: 'Existing crossing at Elm Street' },
  { id: 'second', url: idea.content.photos[0].url, caption: 'View from the opposite corner' },
];
export default {
  title: 'Components/Media/PhotoSlider', component: PhotoSlider,
  args: { photos, editable: false, edgeToEdge: false, fillAvailable: false, activeIndex: 0, onUpdateActiveIndex: fn(), onRemove: fn(), onCaptionChange: fn(), onPreview: fn() },
  argTypes: {
    photos: { control: false, description: 'Ordered photo records with id, URL/data URL and optional caption.' },
    editable: { control: 'boolean' }, edgeToEdge: { control: 'boolean' }, fillAvailable: { control: 'boolean' }, activeIndex: { control: false },
    onUpdateActiveIndex: { table: { disable: true } }, onRemove: { table: { disable: true } }, onCaptionChange: { table: { disable: true } }, onPreview: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Horizontally scrollable photo album with read-only captions or editable caption/removal controls. Exposes scrollToPhoto(index); activeIndex is parent-controlled.' } } },
  render: args => ({ components: { PhotoSlider }, setup() {
    const activeIndex = ref(args.activeIndex);
    watch(() => args.activeIndex, value => { activeIndex.value = value; });
    return { args, activeIndex };
  }, template: '<PhotoSlider v-bind="args" :active-index="activeIndex" @update:active-index="value => { activeIndex = value; args.onUpdateActiveIndex(value) }" @remove="args.onRemove" @caption-change="args.onCaptionChange" @preview="args.onPreview" />' }),
};
export const ReadOnlyAlbum = { tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('region', { name: 'Photos; swipe horizontally to browse' })).toHaveAttribute('tabindex', '0');
  await expect(canvas.getByRole('img', { name: 'Existing crossing at Elm Street' })).toBeTruthy();
  await expect(canvas.queryByRole('textbox')).toBeNull();
  await expect(canvas.getByRole('button', { name: 'Next photo' })).toBeEnabled();
} };
export const Editable = { args: { editable: true }, tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('textbox', { name: 'Caption for photo 1' })).toBeTruthy();
  await expect(canvas.getByRole('button', { name: 'Remove photo 1' })).toBeTruthy();
} };
export const EmptyAlbum = { args: { photos: [] }, tags: ['visual'], play: async ({ canvasElement }) => expect(canvasElement.querySelector('[data-testid="photo-swipe-viewer"]')?.children.length).toBe(0) };
export const SinglePhoto = { args: { photos: [photos[0]] }, tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('img', { name: 'Existing crossing at Elm Street' })).toBeVisible();
  await expect(canvas.queryByRole('button', { name: 'Previous photo' })).toBeNull();
  await expect(canvas.queryByRole('button', { name: 'Next photo' })).toBeNull();
} };
export const EditActions = { name: 'Caption, remove and preview events', args: { editable: true }, tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByRole('textbox', { name: 'Caption for photo 1' }), 'Updated caption');
  await expect(args.onCaptionChange).toHaveBeenCalled();
  const next = canvas.getByRole('button', { name: 'Next photo' });
  await userEvent.click(next);
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Show photo 2' })).toHaveAttribute('aria-current', 'true'));
  await expect(next).toBeDisabled();
  await userEvent.click(canvas.getByRole('button', { name: 'Previous photo' }));
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Show photo 1' })).toHaveAttribute('aria-current', 'true'));
  await userEvent.click(canvas.getByRole('button', { name: 'Remove photo 1' }));
  await expect(args.onRemove).toHaveBeenCalledWith(0);
} };
export const ReadOnlyPreview = { name: 'Read-only photo preview', tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('img', { name: 'Existing crossing at Elm Street' }));
  await expect(args.onPreview).toHaveBeenCalledWith(0);
} };
