import { expect, within } from 'storybook/test';
import BookmarkFeedback from './BookmarkFeedback.vue';

export default {
  title: 'Components/Feedback/BookmarkFeedback',
  component: BookmarkFeedback,
  args: { notice: '', message: '' },
  argTypes: {
    notice: { control: 'text', description: 'Visible alert notice from the parent bookmark workflow.' },
    message: { control: 'text', description: 'Screen-reader status message supplied by the parent.' },
  },
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Draft. Stateless visible and screen-reader feedback for bookmark changes. The parent owns persistence, undo, focus movement and message timing.' } },
  },
  render: args => ({ components: { BookmarkFeedback }, setup: () => ({ args }), template: '<BookmarkFeedback v-bind="args" />' }),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const alert = canvas.queryByRole('alert');
    if (args.notice) await expect(alert).toHaveTextContent(args.notice);
    else await expect(alert).toBeNull();
    if (args.message) {
      const status = canvas.getByRole('status');
      await expect(status).toHaveTextContent(args.message);
      await expect(status).toHaveClass('visually-hidden');
    } else await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const Playground = { args: { notice: '', message: '' }, tags: ['visual'] };
export const VisibleNotice = { args: { notice: 'Bookmarks could not be saved. Try again.', message: 'Bookmark was not saved.' }, tags: ['visual'] };
export const AnnouncementOnly = { args: { message: 'Idea bookmarked.' }, tags: [] };
