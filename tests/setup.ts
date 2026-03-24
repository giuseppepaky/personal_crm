import '@testing-library/jest-dom'
// Mock chrome APIs
global.chrome = {
  runtime: {
    sendMessage: vi.fn().mockResolvedValue(undefined),
    onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
    id: 'test-extension-id',
  },
  storage: {
    local: { get: vi.fn(), set: vi.fn() },
    session: { get: vi.fn(), set: vi.fn() },
  },
  identity: { getAuthToken: vi.fn() },
  alarms: { create: vi.fn(), onAlarm: { addListener: vi.fn() } },
  sidePanel: { open: vi.fn() },
} as unknown as typeof chrome
