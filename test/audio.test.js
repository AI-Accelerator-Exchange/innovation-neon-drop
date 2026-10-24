import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SoundBoard } from '../public/audio.js';

function fakeParam() {
  return { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
}

class FakeAudioContext {
  static instances = [];
  state = 'suspended';
  currentTime = 0;
  destination = {};
  tones = 0;

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  resume() {
    this.state = 'running';
  }

  createOscillator() {
    this.tones += 1;
    return { frequency: fakeParam(), connect: (node) => node, start() {}, stop() {} };
  }

  createGain() {
    return { gain: fakeParam(), connect: (node) => node };
  }
}

test('plays tones through a lazily created audio context', () => {
  globalThis.AudioContext = FakeAudioContext;
  const sound = new SoundBoard();
  sound.play('clear');
  sound.play('hardDrop');
  sound.play('unknown');
  const [ctx] = FakeAudioContext.instances;
  assert.equal(FakeAudioContext.instances.length, 1);
  assert.equal(ctx.state, 'running');
  assert.equal(ctx.tones, 6);
});

test('mute silences playback', () => {
  globalThis.AudioContext = FakeAudioContext;
  const sound = new SoundBoard();
  assert.equal(sound.toggleMute(), true);
  sound.play('move');
  assert.equal(sound.context, null);
  assert.equal(sound.toggleMute(), false);
});

test('does nothing without Web Audio support', () => {
  delete globalThis.AudioContext;
  const sound = new SoundBoard();
  sound.play('move');
  assert.equal(sound.ensureContext(), null);
});
