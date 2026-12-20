import { expect, fn, userEvent, within } from 'storybook/test';
import StyleSettings from './StyleSettings.vue';

export default {
  title: 'Components/Maps/StyleSettings', component: StyleSettings,
  args: { mapStyle: 'streets', iconSize: 100, railsVisible: true, railThickness: 2, locating: false, recenterDisabled: false, onBeforeOpen: fn(), onCenter: fn(), onMapStyle: fn(), onIconSize: fn(), onRailsVisible: fn(), onRailThickness: fn(), onMoreSettings: fn() },
  argTypes: {
    mapStyle: { control: 'inline-radio', options: ['streets', 'satellite'] }, iconSize: { control: { type: 'range', min: 50, max: 150, step: 5 } },
    railsVisible: { control: 'boolean' }, railThickness: { control: { type: 'range', min: 1, max: 9, step: 0.5 } }, locating: { control: 'boolean' }, recenterDisabled: { control: 'boolean' },
    onBeforeOpen: { table: { disable: true } }, onCenter: { table: { disable: true } }, onMapStyle: { table: { disable: true } }, onIconSize: { table: { disable: true } }, onRailsVisible: { table: { disable: true } }, onRailThickness: { table: { disable: true } }, onMoreSettings: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Map style launcher, location control and native settings dialog. Persists selected color theme through the theme service and emits map style, icon size, rail visibility and thickness changes to the workspace.' } } },
};
export const Closed = { tags: ['visual'], play: async () => expect(within(document.body).queryByRole('dialog', { name: 'Style settings' })).toBeNull() };
export const DialogControls = { name: 'Settings and focus restoration', tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  const opener = canvas.getByRole('button', { name: 'Style settings' });
  await userEvent.click(opener);
  const page = within(document.body);
  const dialog = await page.findByRole('dialog', { name: 'Style settings' });
  await expect(dialog).toBeVisible();
  await userEvent.click(within(dialog).getByLabelText('Satellite'));
  await expect(args.onMapStyle).toHaveBeenCalledWith('satellite');
  await userEvent.keyboard('{Escape}');
  await expect(page.queryByRole('dialog')).toBeNull();
  await expect(opener).toHaveFocus();
} };
