import { expect, fn, userEvent, within } from 'storybook/test';
import { ref, watch } from 'vue';
import IdeaSummaryRow from './IdeaSummaryRow.vue';
import BookmarkToggle from './BookmarkToggle.vue';
import { idea } from '../../stories/support/fixtures.js';


export default {
  title: 'Components/Rows/IdeaSummaryRow',
  component: IdeaSummaryRow,
  args: {
    id: idea.id,
    summary: idea.content.summary,
    photo: idea.content.photos[0].url,
    emoji: idea.emoji,
    addressText: 'Elm Street, Dallas, TX',
    dateText: 'Oct 1',
    distanceText: idea._formattedDistance,
    theme: undefined,
    variant: 'neutral',
    surfaceLevel: 1,
    bookmarked: false,
    onBookmarkToggle: fn(),
  },
  argTypes: {
    id: { control: 'text', description: 'Idea identifier used in the suggestion route.' },
    summary: { control: 'text', description: 'Bold idea title; clamped to two lines.' },
    photo: { control: 'text', description: 'Optional photo URL. An empty or failed photo uses the emoji fallback when available.' },
    emoji: { control: 'text', description: 'Optional emoji used as the full thumbnail fallback, and as a small photo badge when a photo is present.' },
    addressText: { control: 'text', description: 'Formatted address shown on one truncated line.' },
    dateText: { control: 'text', description: 'Formatted creation date.' },
    distanceText: { control: 'text', description: 'Optional distance appended after the date.' },
    theme: { control: 'inline-radio', options: ['light', 'dark'], description: 'Overrides the theme toolbar; when unset, follows it.' },
    variant: { control: 'inline-radio', options: ['neutral', 'primary', 'secondary'], description: 'Sets row background, text and border from the shared app palette.' },
    surfaceLevel: { control: { type: 'select', labels: { transparent: 'Transparent' } }, options: ['transparent', 0, 1, 2, 3, 4, 5], mapping: { transparent: null }, description: 'Neutral row surface depth.' },
    bookmarked: { control: 'boolean', description: 'Preview state for the bookmark action.' },
    onBookmarkToggle: { table: { disable: true } },
  },
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['theme', 'variant', 'surfaceLevel', 'id', 'summary', 'photo', 'emoji', 'addressText', 'dateText', 'distanceText', 'bookmarked'] },
    docs: { description: { component: 'Draft. Full-width idea list row with thumbnail, two-line bold summary, truncated address, date/distance metadata and a bookmark slot. Requires an unstyled ul host and Vue Router. The app-facing IdeaRow adapter supplies workspace formatting and persisted bookmark behavior. Inputs are presentation props; the bookmark slot receives summaryId for aria-describedby. A missing or failed photo uses the emoji fallback or camera glyph.' } },
  },
  render: (args, { globals }) => ({
    components: { IdeaSummaryRow, BookmarkToggle },
    setup() {
      const bookmarked = ref(args.bookmarked);
      watch(() => args.bookmarked, value => { bookmarked.value = value; });
      const toggleBookmark = () => {
        bookmarked.value = !bookmarked.value;
        args.onBookmarkToggle(bookmarked.value);
      };
      return { args, globalTheme: globals.theme, bookmarked, toggleBookmark };
    },
    // li requires a semantic list host; it adds no visual treatment.
    template: '<ul class="idea-list"><IdeaSummaryRow :id="args.id" :summary="args.summary" :photo="args.photo" :emoji="args.emoji" :address-text="args.addressText" :date-text="args.dateText" :distance-text="args.distanceText" :theme="args.theme || globalTheme" :variant="args.variant" :surface-level="args.surfaceLevel"><template #bookmark="{ summaryId }"><BookmarkToggle :bookmarked="bookmarked" :aria-describedby="summaryId" @toggle="toggleBookmark" /></template></IdeaSummaryRow></ul>',
  }),
};

async function inspectRow({ canvasElement, args }) {
    const canvas = within(canvasElement);
    const row = canvasElement.querySelector('.idea-row');
    const link = canvas.getByRole('link');
    const bookmark = canvas.getByRole('button', { name: args.bookmarked ? 'Remove bookmark' : 'Bookmark idea' });
    await expect(row).toBeTruthy();
    await expect(row).toHaveAttribute('data-surface-level', args.surfaceLevel === null ? 'transparent' : String(args.surfaceLevel));
    await expect(link).toHaveAttribute('href', `/suggestion/${encodeURIComponent(args.id)}`);
    await expect(bookmark).toHaveAttribute('aria-describedby', row.querySelector('.idea-summary').id);
    const image = row.querySelector('.idea-thumbnail img');
    if (args.photo) await expect(image).toBeTruthy();
    else if (args.emoji) await expect(row.querySelector('.idea-thumbnail-fallback')).toHaveTextContent(args.emoji);
    else await expect(row.querySelector('.idea-thumbnail .fa-camera')).toBeTruthy();
    if (args.photo && args.emoji) await expect(row.querySelector('.idea-emoji')).toHaveTextContent(args.emoji);
    if (args.photo === 'data:image/png;base64,invalid') {
      const failedImage = row.querySelector('.idea-thumbnail img');
      if (failedImage && !failedImage.complete) await new Promise(resolve => failedImage.addEventListener('error', resolve, { once: true }));
      await new Promise(resolve => setTimeout(resolve, 0));
      await expect(row.querySelector('.idea-thumbnail img')).toBeNull();
      await expect(row.querySelector('.idea-thumbnail-fallback')).toHaveTextContent(args.emoji);
    }
}

export const Playground = { name: 'Playground', tags: ['visual'], play: inspectRow };
export const LongContent = { args: { summary: 'Create a safer, more accessible connection between the neighborhood, the bus stop, and the nearby grocery store'.repeat(2), addressText: 'A very long neighborhood address in the Dallas metropolitan area'.repeat(2) }, tags: ['visual'], play: inspectRow };
export const NoPhoto = { args: { photo: '' }, tags: ['visual'], play: inspectRow };
// A local invalid image is intentional; no third-party request is made.
export const BrokenPhoto = { args: { photo: 'data:image/png;base64,invalid' }, tags: ['visual'], play: inspectRow };
export const MissingAddress = { args: { addressText: '' }, tags: ['visual'], play: inspectRow };
export const BookmarkInteraction = {
  name: 'Bookmark interaction',
  args: { bookmarked: false },
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link');
    const bookmark = canvas.getByRole('button', { name: 'Bookmark idea' });
    await userEvent.tab();
    await expect(link).toHaveFocus();
    const computed = element => window.getComputedStyle(element);
    await expect(computed(link).outlineStyle).not.toBe('none');
    await expect(parseFloat(computed(link).outlineWidth)).toBeGreaterThan(0);
    await userEvent.click(bookmark);
    await expect(canvas.getByRole('button', { name: 'Remove bookmark' })).toHaveAttribute('aria-pressed', 'true');
    await expect(args.onBookmarkToggle).toHaveBeenCalledWith(true);
  },
};
