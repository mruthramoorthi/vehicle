// A persistent per-browser/device identifier, used to:
//  - dedupe vehicle view counts (only count once per device)
//  - record "deleted by / from which device" audit info

const DEVICE_ID_KEY = 'vc_device_id';

const generateId = () => {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return 'dev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
};

export const getDeviceId = () => {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = generateId();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
};

export const getDeviceInfo = () => {
  const ua = navigator.userAgent || 'unknown';
  const platform = navigator.platform || '';
  return `${ua}${platform ? ' | ' + platform : ''}`.slice(0, 250);
};
