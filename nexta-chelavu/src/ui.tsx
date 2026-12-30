import DateTimePicker from '@react-native-community/datetimepicker';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

export const C = {
  bg: '#F4F5F1', card: '#FFFFFF', ink: '#1C2B26', soft: '#5F6E68', line: '#DDE2DC',
  main: '#14614B', mainSoft: '#E0EEE8', bad: '#B3372F', warn: '#FFF3D6', warnInk: '#6B4A00',
};

export const Card = ({ children, style }: { children: ReactNode; style?: object }) => <View style={[s.card, style]}>{children}</View>;
export const H = ({ children }: { children: ReactNode }) => <Text style={s.h} accessibilityRole="header">{children}</Text>;
export const P = ({ children, style }: { children: ReactNode; style?: object }) => <Text style={[s.p, style]}>{children}</Text>;
export const Label = ({ children }: { children: ReactNode }) => <Text style={s.label}>{children}</Text>;

export function Button({ title, onPress, kind = 'main', disabled }: { title: string; onPress: () => void; kind?: 'main' | 'plain' | 'bad'; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={({ pressed }) => [s.btn, kind === 'main' && s.btnMain, { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}>
      <Text style={[s.btnText, { color: kind === 'main' ? '#fff' : kind === 'bad' ? C.bad : C.main }]}>{title}</Text>
    </Pressable>
  );
}

export const Input = (props: TextInputProps) => <TextInput placeholderTextColor="#7E8A85" {...props} style={[s.input, props.style]} />;

export function Choices<T extends string>({ value, options, onChange }: { value: T | null; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <View style={s.choices}>
      {options.map((o) => (
        <Pressable key={o.id} accessibilityRole="button" accessibilityState={{ selected: o.id === value }} onPress={() => onChange(o.id)}
          style={[s.choice, o.id === value && s.choiceOn]}>
          <Text style={[s.choiceText, o.id === value && { color: '#fff' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function DateField({ value, mode, onChange, max }: { value: number; mode: 'date' | 'time' | 'datetime'; onChange: (ts: number) => void; max?: Date }) {
  return (
    <View style={{ alignItems: 'flex-start' }}>
      <DateTimePicker value={new Date(value)} mode={mode} display="compact" themeVariant="light" accentColor={C.main}
        maximumDate={max} onValueChange={(_, d) => onChange(+d)} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 12 },
  h: { fontSize: 18, lineHeight: 28, fontWeight: '700', color: C.ink, marginBottom: 8 },
  p: { fontSize: 15, lineHeight: 24, color: C.ink },
  label: { fontSize: 14, lineHeight: 22, color: C.soft, marginTop: 14, marginBottom: 6 },
  btn: { minHeight: 48, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  btnMain: { backgroundColor: C.main },
  btnText: { fontSize: 16, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 17, color: C.ink, backgroundColor: '#fff' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: C.mainSoft },
  choiceOn: { backgroundColor: C.main },
  choiceText: { fontSize: 15, lineHeight: 23, color: C.ink },
});
