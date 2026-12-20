import { expect, fn, userEvent, within } from 'storybook/test';
import TabNavigation from './TabNavigation.vue';

const tabs = [
  { id: 'overview', label: 'Overview', content: '<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero.</p>' },
  { id: 'details', label: 'Details', content: '<p>Sed cursus ante dapibus diam. Sed nisi. Nulla quis sem at nibh elementum imperdiet.</p>' },
  { id: 'activity', label: 'Activity', content: '<p>Duis sagittis ipsum. Praesent mauris. Fusce nec tellus sed augue semper porta.</p>' },
];

export default {
  title: 'Components/Navigation/TabNavigation',
  component: TabNavigation,
  args: { theme: undefined, surfaceLevel: 1, padded: true, tabs, selectedIndex: 0, onTabChange: fn() },
  argTypes: {
    theme: { control: false },
    surfaceLevel: { control: { type: 'select', labels: { transparent: 'Transparent' } }, options: ['transparent', 0, 1, 2, 3, 4, 5], mapping: { transparent: null }, description: 'Neutral surface depth for the selected tab, section and root background. Other tabs are transparent; the root background is shown at half brightness.' },
    padded: { control: 'boolean', description: 'Whether the selected Contained Section adds interior padding.' },
    tabs: { control: false },
    selectedIndex: { control: false },
    onTabChange: { table: { disable: true } },
  },
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['surfaceLevel', 'padded'] },
    docs: { description: { component: 'Draft. A full-width functional tab container. Its selected tab and Contained Section use the neutral surface at surfaceLevel; the root background uses that surface at half brightness, and other tabs are dimmed. The padded control sets interior spacing on the selected section. Tabs provide id, label and HTML content; selectedIndex is controlled through v-model:selected-index. tab-change emits { tab, index }. Tab buttons support Left/Right Arrow and Home/End navigation.' } },
  },
  render: (args, { globals }) => ({
    components: { TabNavigation },
    setup: () => ({ args, globalTheme: globals.theme }),
    template: '<TabNavigation v-bind="args" v-model:selected-index="args.selectedIndex" :theme="args.theme || globalTheme" />',
  }),
};

async function inspectTabs({ canvasElement, args }) {
    const canvas = within(canvasElement);
    const tablist = canvas.getByRole('tablist', { name: 'Sections' });
    const buttons = within(tablist);
    const firstTab = buttons.getByRole('tab', { name: tabs[0].label });
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Lorem ipsum');
    for (const tab of buttons.getAllByRole('tab')) {
      await expect(tab).toHaveAttribute('aria-controls', canvas.getByRole('tabpanel').id);
    }
    await expect(canvas.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', firstTab.id);
    if (args.padded) await expect(canvas.getByRole('tabpanel')).toHaveClass(/contained-section--padded/);
    else await expect(canvas.getByRole('tabpanel')).not.toHaveClass(/contained-section--padded/);
    await expect(canvas.getByRole('tabpanel')).toHaveAttribute('data-surface-level', args.surfaceLevel === null ? 'transparent' : String(args.surfaceLevel));
}

export const Playground = { name: 'Playground', tags: ['visual'], play: inspectTabs };
export const AtSurfaceLevel2 = { name: 'At surface level 2', args: { surfaceLevel: 2, selectedIndex: 0 }, tags: ['visual'], play: inspectTabs };
export const AtSurfaceLevel3 = { name: 'At surface level 3', args: { surfaceLevel: 3, selectedIndex: 0 }, tags: ['visual'], play: inspectTabs };
export const Interaction = {
  args: { selectedIndex: 0 },
  tags: ['interaction'],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const tablist = canvas.getByRole('tablist', { name: 'Sections' });
    const buttons = within(tablist);
    const firstTab = buttons.getByRole('tab', { name: tabs[0].label });
    const secondTab = buttons.getByRole('tab', { name: tabs[1].label });
    const thirdTab = buttons.getByRole('tab', { name: tabs[2].label });
    await secondTab.click();
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Sed cursus ante');
    await expect(args.onTabChange).toHaveBeenLastCalledWith({ tab: tabs[1], index: 1 });
    secondTab.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(thirdTab).toHaveAttribute('aria-selected', 'true');
    await expect(thirdTab).toHaveFocus();
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Duis sagittis ipsum');
    const panel = canvas.getByRole('tabpanel');
    await expect(panel).toHaveAttribute('aria-labelledby', thirdTab.id);
    panel.focus();
    await userEvent.keyboard('{Home}');
    await expect(panel).toHaveFocus();
    await expect(thirdTab).toHaveAttribute('aria-selected', 'true');
    await firstTab.click();
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Lorem ipsum');
    await expect(args.onTabChange).toHaveBeenCalledTimes(3);
  },
};
