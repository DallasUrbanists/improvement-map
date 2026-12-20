// Some SDK callbacks and module imports cannot be cancelled. Limit the caller's
// wait as well as aborting any fetch (including consumption of the response).
// Keep side effects such as saving a result outside this operation.
export async function withDeadline(milliseconds, message, operation) {
  const controller = new AbortController();
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new DOMException(message, 'TimeoutError');
      reject(error);
      controller.abort(error);
    }, milliseconds);
  });
  try {
    return await Promise.race([operation(controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}
