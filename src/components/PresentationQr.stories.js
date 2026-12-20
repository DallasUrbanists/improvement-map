import { expect, within } from 'storybook/test';
import PresentationQr from './PresentationQr.vue';

export default {
  title: 'Components/Presentation/PresentationQr', component: PresentationQr,
  args: { value: 'https://map.example.test/audience#view=54321', label: 'audience viewing link' },
  argTypes: { value: { control: 'text', description: 'Local presentation URL content encoded in the QR SVG.' }, label: { control: 'text', description: 'Accessible name for the QR graphic.' } },
  parameters: { layout: 'fullscreen', docs: { description: { component: 'Draft. QR SVG presentation with an accessible image name. The component does not create a link or manage presentation codes.' } } },
};
export const AudienceLink = { tags: ['visual'], play: async ({ canvasElement, args }) => {
  const qr = within(canvasElement).getByRole('img', { name: `QR code for ${args.label}` });
  await expect(qr.querySelector('svg')).toBeTruthy();
} };
export const InvalidValue = { args: { value: '', label: 'unavailable link' }, tags: ['visual'], play: async ({ canvasElement }) => expect(within(canvasElement).getByRole('img', { name: 'QR code for unavailable link' })).toBeTruthy() };
