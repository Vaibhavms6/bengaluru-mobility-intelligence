import '@testing-library/jest-dom';

// Mock ResizeObserver for Recharts ResponsiveContainer in jsdom environment
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
