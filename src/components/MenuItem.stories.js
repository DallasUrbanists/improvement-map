import { expect, fn, userEvent, within } from 'storybook/test';
import MenuItem from './MenuItem.vue';

export default {
  title: 'Components/Rows/MenuItem',
  component: MenuItem,
  args: {
    label: 'Menu item', subtitle: '', variant: 'neutral', href: '/saved-ideas', buttons: [],
    symbolType: 'none', emoji: '', icon: '', onButtonClick: fn(), onLinkClick: fn(),
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['neutral', 'primary', 'secondary'], description: 'Sets optional trailing button colors; the link row always uses Text Button Tight neutral styling.' },
    label: { control: 'text', description: 'Always-visible, left-aligned row text and accessible link name.' },
    subtitle: { control: 'text', description: 'Optional secondary line below the label.' },
    href: { control: 'text', description: 'Destination URL for the entire row link.' },
    onLinkClick: { table: { disable: true }, description: 'Receives the native link click event; call preventDefault to open local details instead of navigating.' },
    buttons: { control: 'object', description: 'Independent Square Icon Buttons rendered at the right. Each accepts icon, label, optional variant and disabled.' },
    symbolType: { control: 'inline-radio', options: ['none', 'emoji', 'icon', 'checkbox'] },
    emoji: { control: 'text', description: 'Required when symbolType is emoji.' },
    icon: { control: 'text', description: 'Font Awesome solid icon name; required when symbolType is icon.' },
    onButtonClick: { table: { disable: true }, description: 'Receives the button configuration, index and native click event.' },
  },
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['variant', 'label', 'subtitle', 'href', 'buttons', 'symbolType', 'emoji', 'icon'] },
    docs: { description: { component: 'Draft. A semantic link row with the content controls and stories of Row Item. Its full-row link uses the Text Button Tight neutral treatment. Optional trailing Square Icon Buttons are separate actions; even a single button does not become a full-row link target.' } },
  },
  render: (args, { globals }) => ({
    components: { MenuItem },
    setup: () => ({ args, globalTheme: globals.theme, clickLink: event => event.preventDefault() }),
    template: '<MenuItem v-bind="args" :theme="globalTheme" @button-click="args.onButtonClick" @link-click="clickLink" />',
  }),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link');
    const row = link.closest('.menu-item');
    await expect(link).toHaveAttribute('href', args.href);
    await expect(row).toHaveTextContent(args.label);
    const subtitle = row.querySelector('.menu-item__subtitle');
    if (args.subtitle) await expect(subtitle).toHaveTextContent(args.subtitle);
    else await expect(subtitle).toBeNull();
    const symbol = row.querySelector('.menu-item__symbol');
    if (args.symbolType === 'none') await expect(symbol).toBeNull();
    if (args.symbolType === 'emoji') { await expect(symbol).toHaveTextContent(args.emoji); await expect(args.emoji).toBeTruthy(); }
    if (args.symbolType === 'icon') { await expect(symbol).toHaveClass(`fa-${args.icon}`); await expect(args.icon).toBeTruthy(); }
    if (args.symbolType === 'checkbox') {
      const checkbox = canvas.getByRole('checkbox', { name: args.label });
      await expect(checkbox).not.toBeChecked();
    }
    const buttons = Array.from(row.querySelectorAll('.menu-item__action'));
    await expect(buttons).toHaveLength(args.buttons.length);
    if (buttons.length) {
      // Keep trailing actions against the right edge without covering the label.
      const rowBounds = row.getBoundingClientRect();
      const firstBounds = buttons[0].getBoundingClientRect();
      const lastBounds = buttons.at(-1).getBoundingClientRect();
      await expect(Math.abs(lastBounds.right - rowBounds.right)).toBeLessThanOrEqual(1);
      await expect(row.querySelector('.menu-item__text').getBoundingClientRect().right).toBeLessThanOrEqual(firstBounds.left);
      for (let index = 1; index < buttons.length; index++) {
        await expect(Math.abs(buttons[index].getBoundingClientRect().left - buttons[index - 1].getBoundingClientRect().right)).toBeLessThanOrEqual(1);
      }
    }
    for (const [index, item] of args.buttons.entries()) {
      const button = buttons[index];
      await expect(button).toHaveAccessibleName(item.label);
      await expect(button.querySelector('i')).toHaveClass(`fa-${item.icon}`);
      await expect(button.closest('a')).toBeNull();
      if (item.disabled) await expect(button).toBeDisabled();
    }
    if (!args.buttons.length) await expect(canvas.queryByRole('button')).toBeNull();
  },
};

const buttons = [{ icon: 'bookmark', label: 'Save' }, { icon: 'bars', label: 'Menu' }];
const singleButton = [{ icon: 'bookmark', label: 'Save' }];
export const Playground = { args: { label: 'Plain menu item', href: '/plain' }, tags: ['visual'] };
export const With1Button = { args: { label: 'Menu item with one button', href: '/one-action', buttons: singleButton }, tags: ['visual'] };
export const With2Buttons = { args: { label: 'Menu item with two buttons', href: '/two-actions', buttons }, tags: ['visual'] };
export const WithSubtitle = { args: { label: 'Menu item', subtitle: 'A short supporting description', href: '/subtitle' }, tags: ['visual'] };
export const IconWithButtons = { args: { label: 'Location', symbolType: 'icon', icon: 'location-dot', href: '/icon-buttons', buttons }, tags: ['visual'] };
export const EmojiWithSubtitle = { args: { label: 'New idea', subtitle: 'A short supporting description', symbolType: 'emoji', emoji: '💡', href: '/emoji-subtitle' }, tags: ['visual'] };
export const CheckboxWithButtons = { args: { label: 'Select menu item', symbolType: 'checkbox', href: '/checkbox-buttons', buttons }, tags: ['visual'] };
export const LongLabel = { args: { label: 'A very long menu item label that remains inside the row while its independent actions stay usable', buttons }, tags: ['visual'] };
export const Interaction = {
  args: { label: 'Select menu item', symbolType: 'checkbox', href: '/checkbox-buttons', buttons }, tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox', { name: args.label });
    await userEvent.click(checkbox);
    await expect(checkbox).toBeChecked();
    await expect(args.onLinkClick).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onButtonClick).toHaveBeenCalledTimes(1);
    await expect(args.onButtonClick).toHaveBeenLastCalledWith(expect.objectContaining({ button: args.buttons[0], index: 0, event: expect.anything() }));
    await expect(args.onLinkClick).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('link', { name: args.label }));
    await expect(args.onLinkClick).toHaveBeenCalledTimes(1);
  },
};
