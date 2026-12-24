import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { isWeb } from '@/ui/theme';

/** Titre de l'onglet du navigateur, aussi utilisé dans les favoris et l'historique. */
export function usePageTitle(title: string | undefined): void {
  const focused = useIsFocused();
  useEffect(() => { if (isWeb && focused && title) document.title = title === 'EduConnect' ? title : `${title} | EduConnect`; }, [title, focused]);
}
