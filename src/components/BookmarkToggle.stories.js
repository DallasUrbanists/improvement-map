import { expect, fn, userEvent, within } from 'storybook/test';
import BookmarkToggle from './BookmarkToggle.vue';

export default {
  title: 'Components/Actions/BookmarkToggle', component: BookmarkToggle,
  args: { bookmarked: false, disabled: false, onToggle: fn() },
  argTypes: { bookmarked: { control: 'boolean', description: 'Current bookmark state owned by the parent.' }, disabled: { control: 'boolean' }, onToggle: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Stateless bookmark button. Emits the native click event as toggle; persistence and state changes belong to its parent.' } } },
};
export const Unsaved = { tags: ['visual'], play: async ({ canvasElement }) => expect(within(canvasElement).getByRole('button', { name: 'Bookmark idea' })).toHaveAttribute('aria-pressed', 'false') };
export const Saved = { args: { bookmarked: true }, tags: ['visual'], play: async ({ canvasElement }) => expect(within(canvasElement).getByRole('button', { name: 'Remove bookmark' })).toHaveAttribute('aria-pressed', 'true') };
export const Disabled = { args: { disabled: true }, tags: ['visual', 'interaction'], play: async ({ canvasElement, args }) => {
  const button = within(canvasElement).getByRole('button', { name: 'Bookmark idea' });
  await expect(button).toBeDisabled();
  await userEvent.click(button);
  await expect(args.onToggle).not.toHaveBeenCalled();
} };
