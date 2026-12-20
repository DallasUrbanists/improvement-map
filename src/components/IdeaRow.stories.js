import { expect, fn, userEvent, within } from 'storybook/test';
import { provide } from 'vue';
import IdeaRow from './IdeaRow.vue';
import { idea } from '../../stories/support/fixtures.js';
import { mapWorkspaceKey } from '../services/mapWorkspace.js';

export default {
  title: 'Components/Rows/IdeaRow', component: IdeaRow,
  args: { item: { ...idea, id: '101', content: { ...idea.content, summary: 'Make the Elm Street crossing safer' } }, onBookmarkChanged: fn() },
  argTypes: { item: { control: 'object', description: 'Idea data record from the app workspace.' }, onBookmarkChanged: { table: { disable: true } } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Workspace adapter that formats idea records and connects the stateless IdeaSummaryRow view to persisted bookmarks. The catalog provides workspace formatters and an in-memory bookmark service.' } } },
  render: args => ({ components: { IdeaRow }, setup() {
    provide(mapWorkspaceKey, {
      formatBrowseAddress: value => value || 'Address unavailable',
      formatCreationDate: value => value ? 'Oct 1' : 'Date unavailable',
    });
    return { args };
  }, template: '<ul class="content-row-story-host"><IdeaRow :item="args.item" @bookmark-changed="(...values) => args.onBookmarkChanged(...values)" /></ul>' }),
};
export const Playground = { tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('link', { name: /Make the Elm Street crossing safer/ })).toBeTruthy();
  await expect(canvas.getByRole('button', { name: 'Bookmark idea' })).toBeTruthy();
} };
export const BookmarkInteraction = { name: 'Bookmark interaction', tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Bookmark idea' }));
  await expect(canvas.getByRole('button', { name: 'Remove bookmark' })).toHaveAttribute('aria-pressed', 'true');
  await expect(args.onBookmarkChanged).toHaveBeenCalledTimes(1);
} };
