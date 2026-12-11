'use client';

import type { Quiz } from '@api';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/lib/api';

/** Renders `code` spans in quiz text. */
function Rich({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((part, index) =>
    part.startsWith('`') ? <code key={index} className="rounded bg-mint-soft px-1 font-mono text-[0.9em] text-teal-dark">{part.slice(1, -1)}</code> : part);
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
      setSaveError(error instanceof Error ? error.message : 'Skor tidak tersimpan.');
    }
  }

  function retry() {
    setAnswers(quiz.questions.map(() => null));
    setChecked(false);
    setSaveError('');
  }

  return (
    <div className="grid gap-6">
      {!quiz.reviewed && <p className="notice bg-amber/15 text-ink">Soal-soal ini masih draf dan belum diperiksa dosen. Kalau menemukan yang janggal, ceritakan di forum.</p>}
      {best !== null && !checked && <p className="text-sm text-muted">Skor terbaikmu sejauh ini: {best} dari {quiz.questions.length}.</p>}

      {quiz.questions.map((question, index) => {
        const chosen = answers[index];
        return (
          <fieldset key={index} className="panel p-5">
            <legend className="sr-only">Soal {index + 1}</legend>
            <p className="font-semibold"><span className="mr-2 text-teal">{index + 1}.</span><Rich text={question.question} /></p>
            <div className="mt-4 grid gap-2">
              {question.options.map((option, optionIndex) => {
                const correct = checked && optionIndex === question.answer;
                const wrong = checked && optionIndex === chosen && chosen !== question.answer;
                return (
                  <label key={optionIndex} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 has-checked:border-teal ${correct ? 'border-teal bg-mint-soft' : wrong ? 'border-danger/40 bg-danger/5' : 'border-line'} ${checked ? 'cursor-default' : 'hover:border-teal'}`}>
                    <input type="radio" name={`soal-${index}`} className="mt-1 accent-teal" checked={chosen === optionIndex} disabled={checked}
                      onChange={() => setAnswers((current) => current.map((value, i) => (i === index ? optionIndex : value)))} />
                    <span className="flex-1"><Rich text={option} /></span>
                    {correct && <Check className="text-teal" size={20} aria-label="Jawaban benar" />}
                    {wrong && <X className="text-danger" size={20} aria-label="Jawabanmu salah" />}
                  </label>
                );
              })}
            </div>
            {checked && <p className="mt-3 text-sm text-muted"><Rich text={question.explanation} /></p>}
          </fieldset>
        );
      })}

      {checked ? (
        <div className="panel flex flex-wrap items-center gap-4 p-5" role="status">
          <p className="text-lg font-semibold">Skormu {score} dari {quiz.questions.length}.</p>
          {saveError && <p className="notice-error">{saveError}</p>}
          <button type="button" onClick={retry} className="btn-secondary ml-auto">Ulangi kuis</button>
        </div>
      ) : (
        <button type="button" onClick={check} disabled={answers.includes(null)} className="btn-primary justify-self-start">
          {answers.includes(null) ? 'Jawab semua soal dulu' : 'Periksa jawaban'}
        </button>
      )}
    </div>
  );
}
