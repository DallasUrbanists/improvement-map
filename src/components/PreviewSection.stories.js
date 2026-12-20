import { expect, fn, userEvent, within } from 'storybook/test';
import PreviewSection from './PreviewSection.vue';

export default {
  title: 'Components/Sections/PreviewSection', component: PreviewSection,
  args: { title: 'Recommended next steps', button: 'View all actions', count: 3, available: true, onToggle: fn() },
  argTypes: { title: { control: 'text' }, button: { control: 'text' }, count: { control: 'number' }, available: { control: 'boolean' }, onToggle: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. A compact disclosure with an optional action for opening the full DetailSheet. Slot content is rendered in compact mode until the full sheet opens.' } } },
  render: args => ({ components: { PreviewSection }, setup: () => ({ args }), template: '<PreviewSection v-bind="args" @toggle="args.onToggle"><template #default="{ full }"><p>{{ full ? "Full recommendation list" : "Compact recommendation preview" }}</p></template></PreviewSection>' }),
};
export const CompactPreview = { tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const preview = canvas.getByText('Compact recommendation preview');
  await expect(preview).not.toBeVisible();
  await userEvent.click(canvas.getByText('Recommended next steps'));
  await expect(preview).toBeVisible();
} };
export const FullDetails = { name: 'Open full details', tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'View all actions' }));
  const dialog = within(document.body).getByRole('dialog', { name: 'Recommended next steps' });
  await expect(dialog).toBeVisible();
  await expect(within(dialog).getByText('Full recommendation list')).toBeVisible();
} };
