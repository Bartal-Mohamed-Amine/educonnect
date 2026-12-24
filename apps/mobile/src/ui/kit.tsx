import { getLang, isRtl, t, tr } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { BadgeCheck, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '@/lib/api';
import { usePageTitle } from '@/lib/title';
import { SiteFooter } from './site/footer';
import { Wrap } from './site/parts';
import { ARABIC, GUTTER, MAX_WIDTH, SITE_WIDTH, WIDE, color, font, isWeb } from './theme';

type Variant = 'geant' | 'h1' | 'h2' | 'h3' | 'texte' | 'fort' | 'petit' | 'petitFort';
const text = StyleSheet.create({
  geant: { fontFamily: font.titreFort, fontSize: 46, lineHeight: 52, letterSpacing: -1.2 },
  h1: { fontFamily: font.titreFort, fontSize: 28, lineHeight: 33, letterSpacing: -0.5 },
  h2: { fontFamily: font.titre, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  h3: { fontFamily: font.titre, fontSize: 17, lineHeight: 22 },
  texte: { fontFamily: font.texte, fontSize: 16, lineHeight: 24 },
  fort: { fontFamily: font.texteFort, fontSize: 16, lineHeight: 24 },
  petit: { fontFamily: font.texte, fontSize: 14, lineHeight: 20 },
  petitFort: { fontFamily: font.texteFort, fontSize: 14, lineHeight: 20 },
});
/** Écran d'ordinateur : on passe à la mise en page du site. */
export const useWide = () => useWindowDimensions().width >= WIDE && isWeb;
/** Un interlettrage casserait les ligatures arabes. */
export const arabic = (family: string): TextStyle | null => (getLang() === 'ar' ? { fontFamily: ARABIC[family], letterSpacing: 0 } : null);
const ARABIC_LETTER = /[\u0600-\u06ff]/;
/** En arabe tout s'aligne à droite, mais « Erasmus+ » garde son propre sens de lecture. */
function direction(children: ReactNode): { style: TextStyle; props: object } | null {
  if (!isRtl()) return null;
  const text = Array.isArray(children) ? children.join('') : String(children ?? '');
  const dir = ARABIC_LETTER.test(text) ? 'rtl' : 'ltr';
  return isWeb ? { style: { textAlign: 'right' }, props: { dir } } : { style: { writingDirection: dir }, props: {} };
}
/** Une zone de saisie vide n'a pas de texte pour deviner son sens. */
export const inputWay = (): object | null => (isRtl() && isWeb ? { dir: 'rtl' } : null);
/** Traduit le texte de l'interface. `raw` pour ce qu'écrivent les utilisateurs : jamais traduit. */
export function T({ v = 'texte', c = color.encre, style, raw, children, ...rest }: TextProps & { v?: Variant; c?: string; raw?: boolean }) {
  const heading = v === 'geant' || v === 'h1' || v === 'h2';
  const shown = !raw && typeof children === 'string' ? tr(children) : children;
  const way = direction(shown);
  return <Text accessibilityRole={heading ? 'header' : undefined} maxFontSizeMultiplier={1.6} style={[text[v], arabic(text[v].fontFamily), { color: c }, way?.style, style]} {...way?.props} {...rest}>{shown}</Text>;
}

/** Le trait de surligneur. Réservé à ce que l'étudiant peut obtenir. */
export function Mark({ children, tone = color.jaune, v = 'petitFort', style }: { children: ReactNode; tone?: string; v?: Variant; style?: StyleProp<ViewStyle> }) {
  const big = v === 'geant' || v === 'h1';
  return (
    <View style={[s.mark, style]}>
      <View style={[s.markInk, { backgroundColor: tone, top: big ? '14%' : 0, bottom: big ? '8%' : 0 }]} />
      <T v={v} style={{ paddingHorizontal: big ? 8 : 6 }}>{children}</T>
    </View>
  );
}

type ButtonProps = { label: string; onPress: () => void; kind?: 'plein' | 'jaune' | 'contour' | 'danger'; busy?: boolean; disabled?: boolean; icon?: LucideIcon; style?: StyleProp<ViewStyle> };
export function Button({ label, onPress, kind = 'plein', busy, disabled, icon: Icon, style }: ButtonProps) {
  const [bg, fg, border] = {
    plein: [color.tableau, color.papier, color.tableau], jaune: [color.jaune, color.encre, color.jaune],
    contour: ['transparent', color.tableau, color.tableau], danger: ['transparent', color.alerte, color.alerte],
  }[kind] as [string, string, string];
  const off = busy || disabled;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>{Icon ? <Icon size={19} color={fg} /> : null}<T v="fort" c={fg} style={s.center}>{label}</T></>}
    </Pressable>
  );
}
export function LinkText({ label, onPress, c = color.tableau, centered }: { label: string; onPress: () => void; c?: string; centered?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={10} style={({ pressed }) => [s.link, centered && s.linkCentered, pressed && s.pressed]}>
      <T v="fort" c={c} style={s.underline}>{label}</T>
    </Pressable>
  );
}
export function IconButton({ icon: Icon, label, onPress, c = color.tableau, fill, badge }: { icon: LucideIcon; label: string; onPress: () => void; c?: string; fill?: string; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? t`${tr(label)}, ${badge} non lus` : tr(label)} onPress={onPress} hitSlop={4} style={({ pressed }) => [s.icon, pressed && s.pressed]}>
      <Icon size={23} color={c} fill={fill ?? 'none'} />
      {badge ? <View style={s.badge}><Text style={s.badgeText}>{badge > 9 ? '9+' : badge}</Text></View> : null}
    </Pressable>
  );
}

export function Chips<K extends string>({ options, value, onChange }: { options: { key: K; label: string; tone?: string }[]; value: K; onChange: (key: K) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipsBox} contentContainerStyle={s.chips} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.key)}
            style={[s.chip, on && { backgroundColor: o.tone ?? color.jaune, borderColor: o.tone ?? color.jaune }]}>
            <T v={on ? 'petitFort' : 'petit'}>{o.label}</T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Field({ label, hint, error, suffix, style, bare, ...input }: TextInputProps & { label: string; /** Étiquette seulement pour les lecteurs d'écran. */ bare?: boolean; hint?: string; error?: string | null; suffix?: string; style?: StyleProp<TextStyle> }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={s.field}>
      {bare ? null : <T v="fort">{label}</T>}
      {hint ? <T v="petit" c={color.encreDouce}>{hint}</T> : null}
      <View style={[s.inputBox, focus && s.inputFocus, error ? s.inputError : null]}>
        <TextInput {...inputWay()} accessibilityLabel={tr(label)} accessibilityHint={hint ? tr(hint) : undefined} placeholderTextColor={color.encreDouce} selectionColor={color.tableau} {...input} placeholder={input.placeholder ? tr(input.placeholder) : undefined}
          onFocus={(e) => { setFocus(true); input.onFocus?.(e); }} onBlur={(e) => { setFocus(false); input.onBlur?.(e); }}
          style={[s.input, arabic(font.texte), input.multiline && s.inputMulti, style]} />
        {suffix ? <T c={color.encreDouce}>{suffix}</T> : null}
      </View>
      {error ? <T v="petit" c={color.alerte} accessibilityLiveRegion="polite">{error}</T> : null}
    </View>
  );
}

const Chevron = () => { const Icon = isRtl() ? ChevronLeft : ChevronRight; return <Icon size={19} color={color.encreDouce} />; };
export function Row({ title, detail, left, icon: Icon, onPress, right, danger }: { title: string; detail?: string | null; left?: ReactNode; icon?: LucideIcon; onPress?: () => void; right?: ReactNode; danger?: boolean }) {
  const inside = (
    <>
      {left}{Icon ? <Icon size={21} color={danger ? color.alerte : color.tableau} /> : null}
      <View style={s.flex}><T v="fort" c={danger ? color.alerte : color.encre}>{title}</T>{detail ? <T v="petit" c={color.encreDouce}>{detail}</T> : null}</View>
      {right ?? (onPress ? <Chevron /> : null)}
    </>
  );
  // Une ligne sans action n'est pas un bouton désactivé : son interrupteur doit rester utilisable.
  if (!onPress) return <View style={s.row}>{inside}</View>;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, pressed && s.pressed]}>{inside}</Pressable>;
}

export function Notice({ children, tone = color.marge }: { children: ReactNode; tone?: string }) {
  return <View style={[s.notice, { backgroundColor: tone }]}>{typeof children === 'string' ? <T v="petit">{children}</T> : children}</View>;
}
export const FormError = ({ error }: { error: unknown }) => (error ? <View accessibilityLiveRegion="assertive"><Notice tone="#FDE7EC"><T v="petit" c={color.alerte}>{messageOf(error)}</T></Notice></View> : null);
export const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'Une erreur est survenue. Réessayez.');

export function Loading() { return <View style={s.state}><ActivityIndicator color={color.tableau} accessibilityLabel={tr('Chargement')} /></View>; }
export function Empty({ title, body, action, onPress }: { title: string; body: string; action?: string; onPress?: () => void }) {
  return (
    <View style={s.state}>
      <T v="h2" style={s.center}>{title}</T><T c={color.encreDouce} style={s.center}>{body}</T>
      {action && onPress ? <Button label={action} onPress={onPress} style={s.stateButton} /> : null}
    </View>
  );
}
export const Failure = ({ error, retry }: { error: unknown; retry: () => void }) => <Empty title="Impossible de charger" body={messageOf(error)} action="Réessayer" onPress={retry} />;
export function NeedAccount({ why }: { why: string }) {
  const router = useRouter();
  return <Empty title="Un compte est nécessaire" body={why} action="Se connecter ou créer un compte" onPress={() => router.push('/connexion')} />;
}

export const Verified = ({ label }: { label?: string }) => (
  <View style={s.verified} accessible accessibilityLabel={tr('Étudiant vérifié')}><BadgeCheck size={16} color={color.papier} fill={color.tableau} />{label ? <T v="petit" c={color.tableau}>{label}</T> : null}</View>
);
const TONES = [color.jaune, color.bleu, color.menthe, color.rose];
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const tone = TONES[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length]!;
  return <View importantForAccessibility="no" aria-hidden style={[s.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: tone }]}><Text style={[text.h3, { fontSize: size * 0.42, lineHeight: size * 0.56, color: color.encre }]}>{name.trim()[0]?.toUpperCase() ?? '?'}</Text></View>;
}

interface PageProps { children: ReactNode; onRefresh?: () => void; refreshing?: boolean; footer?: ReactNode; padded?: boolean; topInset?: boolean; /** Sur ordinateur, laisse les boutons sous le contenu au lieu d'une colonne à part. */ inline?: boolean }
export function Page(props: PageProps) {
  return useWide() ? <SitePage {...props} /> : <PhonePage {...props} />;
}
/** Sur ordinateur : la page défile en entier et ses boutons restent à droite, toujours visibles. */
function SitePage({ children, footer, padded = true, inline }: PageProps) {
  return (
    <ScrollView style={s.page} contentContainerStyle={s.fill} keyboardShouldPersistTaps="handled">
      <View style={s.fill}>{padded ? (
        <Wrap style={s.siteRow}>
          <View style={s.siteMain}>{children}{footer && inline ? <View style={s.siteInline}>{footer}</View> : null}</View>
          {footer && !inline ? <View style={s.siteAside}>{footer}</View> : null}
        </Wrap>
      ) : children}</View>
      <SiteFooter />
    </ScrollView>
  );
}
function PhonePage({ children, onRefresh, refreshing = false, footer, padded = true, topInset }: PageProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={topInset ? 0 : 90}>
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.tableau} /> : undefined}
        contentContainerStyle={[s.column, { paddingTop: topInset ? insets.top : 0, paddingBottom: footer ? 24 : insets.bottom + 40 }, padded && s.padded]}>
        {children}
      </ScrollView>
      {footer ? <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}><View style={[s.column, s.footerIn]}>{footer}</View></View> : null}
    </KeyboardAvoidingView>
  );
}
export const TabTitle = ({ children, right }: { children: string; right?: ReactNode }) => {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  usePageTitle(tr(children));
  return <View style={[s.tabTitle, { paddingTop: insets.top + (wide ? 36 : 14) }]}><T v="h1" style={s.flex}>{children}</T>{right}</View>;
};
export const Rule = () => <View style={s.rule} />;

export const s = StyleSheet.create({
  flex: { flex: 1 }, center: { textAlign: 'center' }, underline: { textDecorationLine: 'underline' }, pressed: { opacity: 0.55 },
  mark: { alignSelf: 'flex-start' },
  markInk: { position: 'absolute', left: 0, right: 0, borderTopLeftRadius: 3, borderBottomRightRadius: 3, borderTopRightRadius: 8, borderBottomLeftRadius: 6, transform: [{ skewX: '-9deg' }] },
  button: { minHeight: 52, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  link: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  linkCentered: { alignSelf: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 4, end: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: color.alerte, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: color.papier, fontFamily: font.texteFort, fontSize: 11, lineHeight: 14 },
  chipsBox: { flexGrow: 0 }, chips: { gap: 8, paddingHorizontal: GUTTER, paddingVertical: 4 },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: color.ligne, backgroundColor: color.papier },
  field: { gap: 6 },
  inputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: color.ligne, borderRadius: 12, paddingEnd: 14, backgroundColor: color.papier },
  inputFocus: { borderColor: color.tableau }, inputError: { borderColor: color.alerte },
  input: { flex: 1, minHeight: 50, paddingHorizontal: 14, fontFamily: font.texte, fontSize: 16, color: color.encre, ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null) },
  inputMulti: { minHeight: 130, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top', lineHeight: 23 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.ligne },
  notice: { borderRadius: 10, padding: 14, gap: 6 },
  state: { padding: 32, paddingTop: 56, gap: 12, alignItems: 'center' }, stateButton: { marginTop: 8, alignSelf: 'stretch', maxWidth: 420, width: '100%', marginHorizontal: 'auto' },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  page: { flex: 1, backgroundColor: color.papier },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }, site: { maxWidth: SITE_WIDTH }, padded: { paddingHorizontal: GUTTER },
  footer: { borderTopWidth: 1, borderTopColor: color.ligne, backgroundColor: color.papier, paddingTop: 12 }, footerIn: { paddingHorizontal: GUTTER, gap: 8 },
  tabTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: GUTTER, paddingBottom: 12 },
  fill: { flexGrow: 1 }, siteRow: { flexDirection: 'row', gap: 72, alignItems: 'flex-start', paddingTop: 12 }, siteMain: { flex: 1, maxWidth: 720 }, siteInline: { marginTop: 28, gap: 8, alignItems: 'flex-start' },
  siteAside: { position: 'sticky' as never, top: 28, width: 330, gap: 10, padding: 20, borderRadius: 16, backgroundColor: color.marge },
  rule: { height: 1, backgroundColor: color.ligne },
});
