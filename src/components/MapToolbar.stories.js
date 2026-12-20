import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { computed, ref } from 'vue';
import MapToolbar from './MapToolbar.vue';
import AddressBar from './AddressBar.vue';

export default {
  title: 'Components/Navigation/MapToolbar', component: MapToolbar,
  args: { modelValue: 'streets', showMapControls: true, markerZoomThreshold: 1, mapZoom: 13, heatmapOpacity: 0, heatmapRadius: 8, markerPulseSpeed: 0.9, markerPulseScale: 1.65, markerBobAngle: 12, markerBobSpeed: 0.7, markerPulseEasing: 'ease-in-out', markerBobEasing: 'ease', markerSpotlightSize: 120, markerSpotlightFeather: 32, onUpdateModelValue: fn(), onPresentOnTv: fn() },
  argTypes: {
    modelValue: { control: 'inline-radio', options: ['streets', 'satellite'], description: 'Current map layer. The List action is emitted separately.' },
    showMapControls: { control: 'boolean' }, markerZoomThreshold: { control: 'number' }, mapZoom: { control: 'number' },
    heatmapOpacity: { control: { type: 'range', min: 0, max: 1, step: 0.1 } }, heatmapRadius: { control: 'number' },
    markerPulseSpeed: { control: 'number' }, markerPulseScale: { control: 'number' }, markerBobAngle: { control: 'number' }, markerBobSpeed: { control: 'number' },
    markerPulseEasing: { control: 'select', options: ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'] }, markerBobEasing: { control: 'select', options: ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'] },
    markerSpotlightSize: { control: 'number' }, markerSpotlightFeather: { control: 'number' }, onUpdateModelValue: { table: { disable: true } }, onPresentOnTv: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Map/list actions and map options menu. Marker settings are controlled by the workspace; this component emits update events and presentation setup requests.' } } },
  render: args => ({
    components: { MapToolbar, AddressBar },
    setup() {
      const toolbar = ref(null);
      const menuExpanded = computed(() => Boolean(toolbar.value?.menuIsOpen));
      return { args, toolbar, menuExpanded };
    },
    template: '<AddressBar :menu-expanded="menuExpanded" @menu-click="toolbar.toggleMenu()" /><MapToolbar ref="toolbar" v-bind="args" @update:model-value="args.onUpdateModelValue" @present-on-tv="args.onPresentOnTv" />',
  }),
};
export const MapActions = { tags: ['visual'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('button', { name: 'List' })).toBeTruthy();
  await expect(canvas.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-haspopup', 'menu');
} };
export const ListAction = { name: 'Open idea list', tags: ['interaction'], play: async ({ canvasElement, args }) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'List' }));
  await expect(args.onUpdateModelValue).toHaveBeenCalledWith('list');
} };
export const MenuKeyboardDismissal = { name: 'Open and close app menu', tags: ['interaction'], play: async ({ canvasElement }) => {
  const canvas = within(canvasElement), page = within(document.body);
  const opener = canvas.getByRole('button', { name: 'Menu' });
  await userEvent.click(opener);
  await expect(opener).toHaveAttribute('aria-expanded', 'true');
  const menu = page.getByRole('complementary', { name: 'Drawer' });
  await waitFor(() => expect(menu).toHaveAttribute('data-open', 'true'));
  await expect(page.getByRole('link', { name: 'Saved ideas' })).toBeVisible();
  await waitFor(() => expect(page.getByRole('button', { name: 'Close menu' })).toHaveFocus());
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(opener).toHaveFocus());
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(opener);
  await userEvent.click(page.getByRole('button', { name: 'Close menu' }));
  await waitFor(() => expect(opener).toHaveAttribute('aria-expanded', 'false'));
  await expect(opener).toHaveFocus();
  await userEvent.click(opener);
  await userEvent.click(page.getByRole('link', { name: 'Map settings' }));
  const dialog = await page.findByRole('dialog', { name: 'Map settings' });
  const settings = within(dialog);
  await expect(settings.getByRole('slider', { name: 'Show markers at zoom' })).toBeEnabled();
  await expect(settings.getByRole('button', { name: 'Reset to default for markers' })).toBeEnabled();
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(opener).toHaveFocus());
} };
