import { expect, fn, userEvent, within } from 'storybook/test';
import BookmarkButton from './BookmarkButton.vue';
import { idea } from '../../stories/support/fixtures.js';
import { isBookmarked, toggleBookmark } from '../../stories/support/bookmarks.js';

export default {
  title: 'Components/Actions/BookmarkButton', component: BookmarkButton,
  args: { item: idea, disabled: false, onChanged: fn() },
  argTypes: { item: { control: false, description: 'Idea record whose identifier is used for local bookmark persistence.' }, disabled: { control: 'boolean' }, onChanged: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. App-facing bookmark action that composes BookmarkToggle and the bookmark service. The catalog supplies a resettable memory bookmark store.' } } },
};
export const Unsaved = { tags: ['visual'], play: async ({ canvasElement }) => expect(within(canvasElement).getByRole('button', { name: 'Bookmark idea' })).toHaveAttribute('aria-pressed', 'false') };
export const Interaction = { name: 'Bookmark and remove', tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  const control = () => canvas.getByRole('button', { name: isBookmarked(args.item.id) ? 'Remove bookmark' : 'Bookmark idea' });
  await userEvent.click(control());
  await expect(isBookmarked(args.item.id)).toBe(true);
  await expect(args.onChanged).toHaveBeenCalledTimes(1);
  await userEvent.click(control());
  await expect(isBookmarked(args.item.id)).toBe(false);
  await expect(args.onChanged).toHaveBeenCalledTimes(2);
} };
