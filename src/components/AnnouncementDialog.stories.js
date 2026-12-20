import { expect, userEvent, within } from 'storybook/test';
import AnnouncementDialog from './AnnouncementDialog.vue';

export default {
  title: 'Components/Overlays/AnnouncementDialog', component: AnnouncementDialog,
  args: { isSubmitting: false },
  argTypes: { isSubmitting: { control: 'boolean', description: 'Suppress announcements while a submission flow is active.' } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Shared welcome/release-notes dialog. The preview uses an isolated memory store and the catalog Browse route; production announcement timing and persisted preferences remain with the component.' } } },
};
export const Welcome = { tags: ['visual'], play: async () => {
  const page = within(document.body);
  const dialog = await page.findByRole('dialog', { name: 'Welcome guide' });
  await expect(within(dialog).getByText('Explore your neighbors’ ideas, share your own, and find a next step.')).toBeVisible();
  await expect(within(dialog).getByRole('button', { name: 'Go to app' })).toBeEnabled();
} };
export const PreferenceAndDismissal = { name: 'Remember welcome preference', tags: ['interaction'], play: async () => {
  const page = within(document.body);
  const dialog = await page.findByRole('dialog', { name: 'Welcome guide' });
  const skip = within(dialog).getByRole('checkbox', { name: 'Skip this welcome next time' });
  await userEvent.click(skip);
  await expect(skip).toBeChecked();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Go to app' }));
  await expect(page.queryByRole('dialog', { name: 'Welcome guide' })).toBeNull();
} };
