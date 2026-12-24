import type { Href } from 'expo-router';
import { Briefcase, FileText, GraduationCap, Laptop, MessagesSquare, Plane, Tag, type LucideIcon } from 'lucide-react-native';
import { color } from '@/ui/theme';

/** Tout ce qu'on trouve dans EduConnect, à égalité. L'ordre est celui des besoins les plus fréquents. */
export const AREAS: { href: Href; title: string; detail: string; Icon: LucideIcon; tone: string }[] = [
  { href: '/aides', title: 'Bourses et aides', detail: 'Études, logement, repas, santé, urgence', Icon: FileText, tone: color.jaune },
  { href: '/aides?type=cours', title: 'Cours gratuits', detail: 'CS50, Khan Academy, MIT, OpenClassrooms', Icon: GraduationCap, tone: color.bleu },
  { href: '/aides?type=logiciel', title: 'Logiciels gratuits', detail: 'GitHub, JetBrains, Figma, Notion, Autodesk', Icon: Laptop, tone: color.rose },
  { href: '/aides?type=certification', title: 'Certifications', detail: 'freeCodeCamp, Google, Cisco', Icon: Briefcase, tone: color.menthe },
  { href: '/bons-plans', title: 'Bons plans', detail: 'Transport, repas, musique, matériel', Icon: Tag, tone: color.jaune },
  { href: '/forum', title: 'Entraide', detail: 'Questions, conseils et messages entre étudiants', Icon: MessagesSquare, tone: color.bleu },
  { href: '/destinations', title: 'Étudier à l’étranger', detail: 'Frais, visa et travail, pays par pays', Icon: Plane, tone: color.menthe },
];
