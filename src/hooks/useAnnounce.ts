/**
 * Lê uma mensagem no VoiceOver quando ela muda. Só no iOS, que ignora `accessibilityLiveRegion`:
 * no Android e na web a própria região viva já fala, e anunciar aqui repetiria.
 */
import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

export function useAnnounce(message: string | null | undefined) {
  useEffect(() => {
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
