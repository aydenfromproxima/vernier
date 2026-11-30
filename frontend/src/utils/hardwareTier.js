export async function detectHardwareTier() {
  // 1. Respect manual user override if saved
  const savedOverride = localStorage.getItem('vernier-model-override');
  if (savedOverride && savedOverride !== 'auto') {
    return { tier: savedOverride, executionProvider: 'wasm', source: 'manual' };
  }

  // 2. Check WebGPU availability
  let hasWebGPU = false;
  if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      hasWebGPU = Boolean(adapter);
    } catch {
      hasWebGPU = false;
    }
  }

  // 3. Check CPU cores & approximate device RAM
  const cores = navigator.hardwareConcurrency || 4;
  const ramGB = navigator.deviceMemory || 4; // Safari/Firefox hide this → default 4

  // 4. Assign adaptive tier
  let tier = 'balanced';
  let executionProvider = 'wasm';

  if (hasWebGPU && ramGB >= 4) {
    tier = 'high';
    executionProvider = 'webgpu';
  } else if (ramGB <= 2 || cores <= 2) {
    tier = 'lite';
    executionProvider = 'wasm';
  }

  const result = { tier, executionProvider, cores, ramGB, hasWebGPU, source: 'auto' };
  localStorage.setItem('vernier-hw-profile', JSON.stringify(result));
  return result;
}