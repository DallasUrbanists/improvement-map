import { expect, within } from 'storybook/test';
import App from '../App.vue';
import TestDiagramView from './TestDiagramView.vue';
import { appScreenRender } from '../../stories/support/appScreen.js';

export default {
  title: 'Screens/Location Diagram',
  component: TestDiagramView,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'Draft. Development/catalog diagram view uses local GeoJSON and SVG fixtures. Its explicit Generate action is the only path that can request public OpenStreetMap services.' } },
  },
};

export const Default = {
  tags: ['screen', 'visual'],
  render: appScreenRender({
    App,
    routes: [{ path: '/test', name: 'TestDiagram', component: TestDiagramView }],
    to: { name: 'TestDiagram' },
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole('heading', { name: 'Location diagram' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Generate diagram' })).toBeEnabled();
    await expect(canvas.getByTestId('diagram-preview')).toHaveAttribute('src', expect.stringMatching(/^data:image\/svg/));
  },
};
