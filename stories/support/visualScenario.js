import { onBeforeUnmount, onMounted } from 'vue';

/** Drive a production control once after it becomes available in an isolated preview. */
export function prepareVisualScenario(findControl, activate = control => control.click()) {
  let timer;
  let stopped = false;
  const stop = () => {
    stopped = true;
    clearInterval(timer);
  };
  onMounted(() => {
    const attempt = () => {
      const root = document.querySelector('#storybook-root') || document.body;
      const control = findControl(root);
      if (!stopped && control?.isConnected && !control.disabled) {
        stop();
        activate(control);
      }
    };
    timer = setInterval(attempt, 50);
    attempt();
  });
  onBeforeUnmount(stop);
}
