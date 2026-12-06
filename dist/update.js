export function registerWorker() {
  return navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
}

function waitForActivation(worker) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(new Error('Update is still downloading.')), 45_000);
    function finish(error) {
      clearTimeout(timeout);
      worker.removeEventListener('statechange', changed);
      if (error) reject(error);
      else resolve();
    }
    function changed() {
      if (worker.state === 'activated') finish();
      if (worker.state === 'redundant') finish(new Error('The update could not be installed.'));
    }
    worker.addEventListener('statechange', changed);
    changed();
  });
}

export async function checkWorker(registration) {
  const current = await registration.update();
  const candidate = current.installing ?? current.waiting ?? current.active;
  if (candidate && candidate.state !== 'activated') await waitForActivation(candidate);
}
