import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { AudioService } from './audio';

const play = vi.fn();
const pause = vi.fn();
const nodes: { stop: ReturnType<typeof vi.fn> }[] = [];
class MockContext {
  currentTime = 0;
  createOscillator() {
    const node = {
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    nodes.push(node);
    return node;
  }
  createGain() {
    return {
      connect: vi.fn(),
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    };
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  nodes.length = 0;
  vi.stubGlobal('window', { AudioContext: MockContext, setTimeout, clearTimeout });
  vi.stubGlobal(
    'Audio',
    class {
      play = play;
      pause = pause;
      addEventListener = vi.fn();
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it('plays effects independently without starting music', async () => {
  const audio = new AudioService();
  await audio.playWin();
  expect(nodes).toHaveLength(0);
  audio.setEffectsEnabled(true);
  await audio.playWin();
  expect(nodes).toHaveLength(4);
  expect(play).not.toHaveBeenCalled();
  audio.stopBGM();
  expect(nodes[0].stop).toHaveBeenCalledTimes(1);
  audio.setEffectsEnabled(false);
  expect(nodes[0].stop).toHaveBeenCalledTimes(2);
});

it('keeps music running when effects are off', async () => {
  const audio = new AudioService();
  await audio.startBGM();
  await audio.startBGM();
  await audio.playClick();
  expect(nodes).toHaveLength(0);
  audio.setEffectsEnabled(true);
  await audio.playClick();
  audio.setEffectsEnabled(false);
  expect(play).toHaveBeenCalledTimes(1);
  expect(pause).not.toHaveBeenCalled();
  audio.stopBGM();
  expect(pause).toHaveBeenCalledTimes(1);
});

it('stops only the requested synthetic channel including fallback notes', async () => {
  const audio = new AudioService();
  play.mockRejectedValueOnce(new Error('offline'));
  await audio.startBGM();
  expect(nodes).toHaveLength(2);
  audio.setEffectsEnabled(true);
  await audio.playClick();
  audio.setEffectsEnabled(false);
  expect(nodes[2].stop).toHaveBeenCalledTimes(2);
  expect(nodes[0].stop).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(901);
  expect(nodes).toHaveLength(5);
  audio.setEffectsEnabled(true);
  await audio.playClick();
  audio.stopBGM();
  expect(nodes[3].stop).toHaveBeenCalledTimes(2);
  expect(nodes[5].stop).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

it('ignores a late playback rejection after music was turned off', async () => {
  const audio = new AudioService();
  play.mockRejectedValueOnce(new Error('interrupted'));
  const starting = audio.startBGM();
  audio.stopBGM();
  await starting;
  expect(nodes).toHaveLength(0);
  expect(vi.getTimerCount()).toBe(0);
});
