import { ref } from 'vue';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import AnchoredPopover from './AnchoredPopover.vue';

export default {
  title: 'Components/Overlays/AnchoredPopover',
  component: AnchoredPopover,
  tags: ['visual'],
  parameters: { layout: 'fullscreen' },
};

export const MapMenu = {
  render: () => ({
    components: { AnchoredPopover },
    setup() { return { anchor: ref(null) }; },
    template: `<main class="anchored-popover-story">
      <button ref="anchor" class="map-ui-button" type="button" aria-haspopup="menu" aria-expanded="true">Open menu</button>
      <AnchoredPopover :opened="true" :anchor="anchor" :layer="200" class="map-ui map-menu-popover">
        <div class="popover-story-menu" role="menu" aria-label="Map options">
          <button type="button" class="map-ui-button" role="menuitem">Saved ideas</button>
          <button type="button" class="map-ui-button" role="menuitem">My actions</button>
          <div class="menu-divider" role="separator"></div>
          <button type="button" class="map-ui-button" role="menuitem">Map settings</button>
        </div>
      </AnchoredPopover>
    </main>`,
  }),
  play: async () => {
    const menu = within(document.body).getByRole('menu', { name: 'Map options' });
    await waitFor(() => expect(menu).toBeVisible(), { timeout: 5000 });
    await expect(within(menu).getByRole('menuitem', { name: 'Saved ideas' })).toBeVisible();
    await expect(within(menu).getAllByRole('menuitem')).toHaveLength(3);
  },
};

export const InlineActions = {
  render: () => ({
    components: { AnchoredPopover },
    setup() { return { anchor: ref(null) }; },
    template: `<main class="anchored-popover-story anchored-popover-story--inline">
      <button ref="anchor" class="map-ui-button" type="button" aria-haspopup="menu" aria-expanded="true">Auto improve</button>
      <AnchoredPopover :opened="true" :anchor="anchor" class="map-ui map-menu-popover description-improve-menu">
        <div class="popover-story-menu" role="menu" aria-label="Writing suggestions">
          <button type="button" class="map-ui-button" role="menuitem">Fix grammar and spelling</button>
          <button type="button" class="map-ui-button" role="menuitem">Improve clarity and structure</button>
        </div>
      </AnchoredPopover>
    </main>`,
  }),
  play: async () => {
    const menu = within(document.body).getByRole('menu', { name: 'Writing suggestions' });
    await waitFor(() => expect(menu).toBeVisible(), { timeout: 5000 });
    await expect(within(menu).getAllByRole('menuitem')).toHaveLength(2);
  },
};

export const KeyboardDismissal = {
  name: 'Escape dismissal and focus restoration',
  tags: ['interaction', '!visual'],
  render: () => ({
    components: { AnchoredPopover },
    setup() { return { anchor: ref(null), opened: ref(false), dismissReason: ref('') }; },
    template: `<main class="anchored-popover-story">
      <button ref="anchor" class="map-ui-button" type="button" aria-haspopup="menu" :aria-expanded="opened" @click="opened = true">Open map menu</button>
      <AnchoredPopover v-model:opened="opened" :anchor="anchor" :layer="200" class="map-ui map-menu-popover" @dismiss="dismissReason = $event">
        <div class="popover-story-menu" role="menu" aria-label="Map options">
          <button type="button" class="map-ui-button" role="menuitem">Saved ideas</button>
        </div>
      </AnchoredPopover>
      <output class="popover-dismiss-reason">{{ dismissReason }}</output>
    </main>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const anchor = canvas.getByRole('button', { name: 'Open map menu' });
    await userEvent.click(anchor);
    const menu = within(document.body).getByRole('menu', { name: 'Map options' });
    await waitFor(() => expect(menu).toBeVisible(), { timeout: 5000 });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.getByText('escape')).toBeVisible());
    await expect(anchor).toHaveFocus();
  },
};
