import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ref, watch } from 'vue';
import NewIdeaAction from './NewIdeaAction.vue';

export default {
  title: 'Components/Actions/NewIdeaAction',
  component: NewIdeaAction,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = label => canvas.getByRole('button', { name: label, exact: true });
    if (args.state === 'pin') {
      const confirm = button('Set pin and continue');
      await waitFor(() => expect(confirm).toBeVisible());
      if (args.pinReady) await expect(confirm).toBeEnabled();
      else await expect(confirm).toBeDisabled();
      const cancel = button('Cancel pin');
      await waitFor(() => expect(cancel).toBeVisible());
      await waitFor(() => {
        const first = confirm.getBoundingClientRect(), last = cancel.getBoundingClientRect();
        expect(first.top).toBeGreaterThanOrEqual(0);
        expect(first.bottom).toBeLessThanOrEqual(last.top);
        expect(last.bottom).toBeLessThanOrEqual(canvasElement.ownerDocument.defaultView.innerHeight);
      });
    } else if (args.state === 'close') {
      await expect(button('Close')).toBeVisible();
    } else {
      await expect(button('New')).toBeVisible();
    }
  },
  args: {
    state: 'new',
    theme: undefined,
    variant: 'primary',
    pinTop: '50%',
    pinReady: true,
    onNew: fn(),
    onSetPin: fn(),
    onCancelPin: fn(),
    onClose: fn(),
  },
  argTypes: {
    state: { control: 'inline-radio', options: ['new', 'pin', 'close'], description: 'Shows the New action, pin confirmation actions, or the Close action.' },
    theme: { control: 'inline-radio', options: ['light', 'dark'], description: 'Overrides the theme toolbar; when unset, follows it.' },
    variant: { control: 'inline-radio', options: ['neutral', 'primary', 'secondary'], description: 'Palette for the New and Set pin and continue actions.' },
    pinTop: { control: false, table: { disable: true }, description: 'Map-calculated vertical position for pin confirmation.' },
    pinReady: { control: 'boolean', description: 'Disables Set pin and continue until the pin entrance animation is ready.' },
    onNew: { table: { disable: true } },
    onSetPin: { table: { disable: true } },
    onCancelPin: { table: { disable: true } },
    onClose: { table: { disable: true } },
  },
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['state', 'theme', 'variant', 'pinReady'] },
    docs: { description: { component: 'Draft. A map-positioned action using ActionButton presentations. New enters pin selection; Set pin and continue confirms the pin; Cancel pin returns to New; Close returns to the map after pin confirmation. Exposes getMainButtonElement for map focus choreography. Emits new, set-pin, cancel-pin and close.' } },
  },
  render: (args, { globals }) => ({
    components: { NewIdeaAction },
    setup() {
      const state = ref(args.state);
      watch(() => args.state, value => { state.value = value; });
      const enterPin = () => { state.value = 'pin'; args.onNew(); };
      const setPin = () => { state.value = 'close'; args.onSetPin(); };
      const cancelPin = () => { state.value = 'new'; args.onCancelPin(); };
      const close = () => { state.value = 'new'; args.onClose(); };
      return { args, globalTheme: globals.theme, state, enterPin, setPin, cancelPin, close };
    },
    template: '<NewIdeaAction :state="state" :theme="args.theme || globalTheme" :variant="args.variant" :pin-top="args.pinTop" :pin-ready="args.pinReady" @new="enterPin" @set-pin="setPin" @cancel-pin="cancelPin" @close="close" />',
  }),
};

export const Playground = { name: 'Playground', tags: ['visual'] };
export const PinSelection = { name: 'Pin selection', args: { state: 'pin' }, tags: ['visual'] };
export const PinPending = { name: 'Pin pending', args: { state: 'pin', pinReady: false }, tags: ['visual'] };
export const Close = { args: { state: 'close' }, tags: ['visual'] };
export const Interaction = {
  args: { state: 'new' },
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = label => canvas.getByRole('button', { name: label, exact: true });
    const newButton = button('New');
    await expect(newButton).toHaveClass('action-button--circle-label');
    await userEvent.click(newButton);
    const confirm = button('Set pin and continue');
    await expect(confirm).toHaveClass('action-button--text');
    await userEvent.click(confirm);
    await expect(button('Close')).toBeVisible();
    await userEvent.click(button('Close'));
    await expect(button('New')).toBeVisible();
    await expect(args.onNew).toHaveBeenCalledTimes(1);
    await expect(args.onSetPin).toHaveBeenCalledTimes(1);
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(button('New'));
    await userEvent.click(button('Cancel pin'));
    await expect(button('New')).toBeVisible();
    await expect(args.onNew).toHaveBeenCalledTimes(2);
    await expect(args.onCancelPin).toHaveBeenCalledTimes(1);
  },
};
