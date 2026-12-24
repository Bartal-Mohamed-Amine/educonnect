import { useRouter } from 'expo-router';
import { Empty, Page } from '@/ui/kit';
export default function NotFound() {
  const router = useRouter();
  return <Page topInset><Empty title="Page introuvable" body="Ce lien ne mène nulle part, ou le contenu a été supprimé." action="Retour à l’accueil" onPress={() => router.replace('/')} /></Page>;
}
