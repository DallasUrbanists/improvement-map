import { expect, fn, userEvent, within } from 'storybook/test';
import { ref } from 'vue';
import DetailSheet from './DetailSheet.vue';

export default {
  title: 'Components/Overlays/DetailSheet', component: DetailSheet,
  args: { modelValue: true, title: 'Idea details', onUpdateModelValue: fn() },
  argTypes: { modelValue: { control: 'boolean', description: 'Controlled open state.' }, title: { control: 'text' }, onUpdateModelValue: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Native modal detail sheet. Dismissal emits update:modelValue=false and returns focus to the opener. Teleported dialog previews are isolated to the story iframe.' } } },
  render: args => ({ components: { DetailSheet }, setup() { const open = ref(args.modelValue); return { args, open }; }, template: '<button type="button" @click="open = true">Open details</button><DetailSheet v-model="open" :title="args.title" @update:model-value="args.onUpdateModelValue"><p>Current status and supporting information.</p><template #footer><button type="button">Done reading</button></template></DetailSheet>' }),
};
export const Open = { tags: ['visual'], play: async ({ canvasElement, args }) => {
  const dialog = within(document.body).getByRole('dialog', { name: args.title });
  await expect(dialog).toBeVisible();
  await expect(within(dialog).getByText('Current status and supporting information.')).toBeVisible();
} };
export const KeyboardDismissal = { name: 'Escape dismissal and focus restoration', args: { modelValue: false }, tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  const opener = canvas.getByRole('button', { name: 'Open details' });
  await userEvent.click(opener);
  const dialogCanvas = within(document.body);
  const close = dialogCanvas.getByRole('button', { name: `Close ${args.title}` });
  await expect(close).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await expect(dialogCanvas.queryByRole('dialog', { name: args.title })).toBeNull();
  await expect(opener).toHaveFocus();
  await expect(args.onUpdateModelValue).toHaveBeenCalledWith(false);
} };
