import type { Quiz } from '@api';
import { Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api, errorText } from '@/lib/api';
import colors from '@/lib/colors.json';
import { Button, MONO, Notice, Panel, Text } from './ui';

/** Quiz text with `code` spans. */
function Rich({ text, className = '' }: { text: string; className?: string }) {
  return (
    <Text className={className}>
      {text.split(/(`[^`]+`)/).map((part, index) =>
        part.startsWith('`')
          ? <Text key={index} className="bg-mint-soft text-teal-dark" style={{ fontFamily: MONO }}>{part.slice(1, -1)}</Text>
          : part)}
    </Text>
  );
}

type Props = { slug: string; quiz: Quiz; best: number | null; onScored: () => void };

export function QuizView({ slug, quiz, best, onScored }: Props) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const [saveError, setSaveError] = useState('');
  const score = answers.filter((answer, index) => answer === quiz.questions[index].answer).length;

  async function check() {
    setChecked(true);
    try {
      await api(`/progress/${slug}/quiz`, { method: 'PUT', json: { score } });
      onScored();
    } catch (error) {
      setSaveError(errorText(error));
    }
  }

  function retry() {
    setAnswers(quiz.questions.map(() => null));
    setChecked(false);
    setSaveError('');
  }

  return (
    <View className="gap-5">
      {!quiz.reviewed && <Notice tone="info">Soal-soal ini masih draf dan belum diperiksa dosen. Kalau menemukan yang janggal, ceritakan di forum.</Notice>}
      {best !== null && !checked && <Text className="text-sm text-muted">Skor terbaikmu sejauh ini: {best} dari {quiz.questions.length}.</Text>}

      {quiz.questions.map((question, index) => {
        const chosen = answers[index];
        return (
          <Panel key={index} className="gap-3 p-4">
            <Rich className="font-poppins-semibold" text={`${index + 1}. ${question.question}`} />
            <View className="gap-2" accessibilityRole="radiogroup">
              {question.options.map((option, optionIndex) => {
                const selected = chosen === optionIndex;
                const correct = checked && optionIndex === question.answer;
                const wrong = checked && selected && chosen !== question.answer;
                const border = correct ? 'border-teal bg-mint-soft' : wrong ? 'border-danger/40 bg-danger/5' : selected ? 'border-teal' : 'border-line';
                return (
                  <Pressable key={optionIndex} disabled={checked} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: checked }}
                    onPress={() => setAnswers((current) => current.map((value, i) => (i === index ? optionIndex : value)))}
                    className={`flex-row items-start gap-3 rounded-lg border px-3 py-2.5 ${border}`}>
                    <View className={`mt-1 size-4 items-center justify-center rounded-full border-2 ${selected ? 'border-teal' : 'border-line'}`}>
                      {selected && <View className="size-2 rounded-full bg-teal" />}
                    </View>
                    <Rich className="flex-1" text={option} />
                    {correct && <Check size={20} color={colors.teal} accessibilityLabel="Jawaban benar" />}
                    {wrong && <X size={20} color={colors.danger} accessibilityLabel="Jawabanmu salah" />}
                  </Pressable>
                );
              })}
            </View>
            {checked && <Rich className="text-sm text-muted" text={question.explanation} />}
          </Panel>
        );
      })}

      {checked ? (
        <Panel className="gap-3 p-4">
          <Text className="font-poppins-semibold text-lg" accessibilityLiveRegion="polite">Skormu {score} dari {quiz.questions.length}.</Text>
          {saveError !== '' && <Notice tone="error">{saveError}</Notice>}
          <Button label="Ulangi kuis" variant="secondary" onPress={retry} className="self-start" />
        </Panel>
      ) : (
        <Button label={answers.includes(null) ? 'Jawab semua soal dulu' : 'Periksa jawaban'} onPress={check}
          disabled={answers.includes(null)} className="self-start" />
      )}
    </View>
  );
}
