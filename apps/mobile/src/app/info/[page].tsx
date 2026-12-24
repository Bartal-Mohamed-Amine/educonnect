import { tr } from '@educonnect/core';
import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Empty, Page, T } from '@/ui/kit';

type Section = [title: string, ...paragraphs: string[]];
const PAGES: Record<string, { title: string; sections: Section[] }> = {
  faq: { title: 'Questions fréquentes', sections: [
    ['EduConnect verse-t-il des aides ?', 'Non. L’application vous aide à trouver et préparer vos demandes. Ce sont les organismes officiels et les universités qui décident et qui paient.'],
    ['Le montant affiché est-il garanti ?', 'Non. C’est une estimation, faite à partir de vos réponses et des règles publiques. Seule la notification de l’organisme compte.'],
    ['Qui voit mes réponses sur mes revenus ?', 'Personne. Le calcul se fait sur votre appareil et rien n’est envoyé. Vous pouvez tout effacer depuis « Mes droits ».'],
    ['Pourquoi vérifier mon statut étudiant ?', 'Pour limiter les faux comptes. La vérification est nécessaire pour envoyer un premier message privé.'],
    ['J’ai besoin d’aide tout de suite', 'Pour une urgence financière, écrivez au service social de votre université : la plupart ont un fonds de secours. Si vous n’allez pas bien, findahelpline.com donne une ligne d’écoute gratuite dans votre pays. En danger immédiat, appelez les secours.'],
  ] },
  'a-propos': { title: 'À propos', sections: [
    ['Ce que fait EduConnect', 'Beaucoup d’étudiants en difficulté ne demandent pas les aides auxquelles ils ont droit. EduConnect les montre en quelques questions, puis accompagne chaque demande jusqu’à la réponse.'],
    ['Une application indépendante', 'EduConnect n’est le service d’aucun État. Elle n’a aucun lien avec ÉduConnect, le compte des élèves et des parents du ministère français de l’Éducation nationale.'],
    ['D’où viennent les informations', 'Des sites officiels de chaque pays et de chaque programme de bourses. Chaque fiche indique sa date de relecture et son lien d’origine. Les règles des grandes destinations d’études sont détaillées ; ailleurs, l’application donne l’organisme officiel quand elle le connaît.'],
  ] },
  confidentialite: { title: 'Confidentialité', sections: [
    ['Ce qui reste sur votre appareil', 'Vos réponses au questionnaire : âge, revenus, famille, logement, nationalité. Elles ne sont jamais envoyées.'],
    ['Ce que nous enregistrons', 'Votre email, votre prénom ou pseudo, une empreinte de votre mot de passe (nous ne pouvons pas le lire), et ce que vous choisissez d’ajouter : établissement, études, ville, pays. Aussi vos favoris, vos démarches, vos publications et vos messages privés.', 'Si vous vérifiez votre statut, nous gardons votre adresse universitaire pour qu’elle ne serve qu’une fois. Si vous activez les alertes, nous gardons l’identifiant de votre téléphone.'],
    ['Votre position', 'Elle sert à calculer la distance des restos U’ au moment de la recherche. Elle n’est pas enregistrée.'],
    ['Messages privés', 'Ils ne sont visibles que par les deux personnes dans l’application, mais ils ne sont pas chiffrés de bout en bout. N’y mettez ni mot de passe ni coordonnées bancaires.'],
    ['Vos droits', 'Depuis « Sécurité et données », vous pouvez exporter toutes vos données ou supprimer votre compte. La suppression est immédiate. Vous pouvez aussi saisir l’autorité de protection des données de votre pays.', 'Il n’y a ni publicité, ni mesure d’audience, ni revente de données.'],
  ] },
  conditions: { title: 'Conditions d’utilisation', sections: [
    ['Le service', 'EduConnect est gratuit. Les informations sont relues avec soin, mais elles peuvent changer : vérifiez toujours sur le site officiel avant d’agir.'],
    ['Dans le forum', 'Restez respectueux. Sont interdits le harcèlement, la haine, la publicité, les fausses annonces de logement ou de prêt, et la demande d’argent ou de données bancaires.'],
    ['Modération', 'Un message signalé par plusieurs personnes est masqué en attendant une décision. L’équipe peut retirer un message ou suspendre un compte.'],
    ['Vos contenus', 'Vous restez responsable de ce que vous publiez, et vous pouvez le supprimer à tout moment.'],
  ] },
};
export default function InfoPage() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const content = Object.hasOwn(PAGES, page) ? PAGES[page] : undefined;
  if (!content) return <Page><Empty title="Page introuvable" body="Ce lien ne mène nulle part." /></Page>;
  return (
    <Page>
      <Stack.Screen options={{ title: tr(content.title) }} />
      <View style={{ gap: 26, paddingTop: 12 }}>{content.sections.map(([title, ...text]) => <View key={title} style={{ gap: 6 }}><T v="h2">{title}</T>{text.map((p) => <T key={p}>{p}</T>)}</View>)}</View>
    </Page>
  );
}
