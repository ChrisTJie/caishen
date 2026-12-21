import { useEffect, useRef, useState } from 'react';
import { audioService } from '../lib/audio';
import { loadPreferences, savePreferences, type Preferences } from '../lib/preferences';

export function usePreferences() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const [saved, setSaved] = useState(true);
  const { music, effects } = preferences;
  const initial = useRef(preferences);

  // Browsers may block audio until the first user interaction after a reload.
  useEffect(() => {
    const { music, effects } = initial.current;
    if (!music && !effects) return;
    const controller = new AbortController();
    const activate = () => {
      controller.abort();
      if (music) void audioService.startBGM();
      if (effects) audioService.setEffectsEnabled(true);
    };
    const options = { capture: true, signal: controller.signal };
    window.addEventListener('click', activate, options);
    window.addEventListener('pointerup', activate, options);
    window.addEventListener('keydown', activate, options);
    return () => controller.abort();
  }, []);

  useEffect(
    () => () => {
      audioService.stopBGM();
      audioService.setEffectsEnabled(false);
    },
    [],
  );

  function update(next: Preferences, restored = false) {
    if (next.music !== music) {
      if (next.music) void audioService.startBGM();
      else audioService.stopBGM();
    }
    if (next.effects !== effects) {
      audioService.setEffectsEnabled(next.effects);
      if (next.effects) void audioService.playClick();
    }
    setPreferences(next);
    setSaved(restored || savePreferences(next));
  }
  return { preferences, saved, update };
}
