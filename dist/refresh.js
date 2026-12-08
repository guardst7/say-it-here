import { checkWorker, registerWorker } from './update.js?v=790a371ee500477f';

const status = document.getElementById('refresh-status');
try {
  const registration = await registerWorker();
  await checkWorker(registration);
  if (registration.active?.state !== 'activated') throw new Error('Offline app setup is incomplete.');
  window.location.replace('./');
} catch {
  status.textContent = 'The update check could not finish. Check your connection and reload this page. Your saved phrases are still on this device.';
}
