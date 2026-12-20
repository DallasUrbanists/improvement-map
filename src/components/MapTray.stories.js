import { expect, fn, userEvent, within } from 'storybook/test';
import MapTray from './MapTray.vue';

export default {
  title: 'Components/Containers/MapTray', component: MapTray,
  args: { open: true, title: 'Browse ideas', scrollable: true, animate: false, closeDisabled: false, contentDisabled: false, onClose: fn(), onScroll: fn() },
  argTypes: {
    open: { control: 'boolean' }, title: { control: 'text' }, scrollable: { control: 'boolean' }, animate: { control: 'boolean' },
    closeDisabled: { control: 'boolean' }, contentDisabled: { control: 'boolean' }, onClose: { table: { disable: true } }, onScroll: { table: { disable: true } },
  },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. Map tray shell with header, optional controls, independently scrollable content and optional footer. The map workspace owns whether it is open.' } } },
  render: args => ({ components: { MapTray }, setup: () => ({ args }), template: '<MapTray v-bind="args"><p>Ideas near Elm Street</p><template #controls><button type="button">Sort ideas</button></template><template #footer><button type="button">View all ideas</button></template></MapTray>' }),
};
export const Open = { tags: ['visual'], play: async ({ canvasElement }) => expect(within(canvasElement).getByRole('region', { name: 'Browse ideas' })).toBeTruthy() };
export const Closed = { args: { open: false }, tags: ['visual'], play: async ({ canvasElement }) => expect(within(canvasElement).queryByRole('region', { name: 'Browse ideas' })).toBeNull() };
export const Disabled = { args: { closeDisabled: true, contentDisabled: true }, tags: ['visual', 'interaction'], play: async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await expect(canvas.getByRole('button', { name: 'Close Browse ideas' })).toBeDisabled();
  await expect(canvasElement.querySelector('.map-tray-content')).toHaveAttribute('inert', '');
  await userEvent.click(canvas.getByRole('button', { name: 'Close Browse ideas' }));
  await expect(args.onClose).not.toHaveBeenCalled();
} };
export const KeyboardInteraction = { name: 'Keyboard close', tags: ['interaction'], play: async ({ canvasElement, args }) => {
  const close = within(canvasElement).getByRole('button', { name: 'Close Browse ideas' });
  close.focus();
  await userEvent.keyboard('{Enter}');
  await expect(args.onClose).toHaveBeenCalledTimes(1);
  await userEvent.keyboard(' ');
  await expect(args.onClose).toHaveBeenCalledTimes(2);
} };
