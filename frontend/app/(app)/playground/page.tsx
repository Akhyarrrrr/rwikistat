'use client';

import { useState } from 'react';
import { RCell } from '@/components/r-cell';

const EXAMPLES = [
  { title: 'Statistik deskriptif', code: 'nilai <- c(78, 85, 62, 90, 71, 88, 95, 67, 80, 74)\nsummary(nilai)\nsd(nilai)\nboxplot(nilai, horizontal = TRUE, col = "#38B68D")' },
  { title: 'Distribusi normal', code: 'x <- seq(-4, 4, length.out = 200)\nplot(x, dnorm(x), type = "l", lwd = 2, col = "#00726B",\n     main = "Distribusi normal baku", ylab = "f(x)")\npnorm(1.96) - pnorm(-1.96)' },
  { title: 'Uji t satu sampel', code: 'tinggi <- c(171, 160, 173, 162, 155, 165, 169, 151, 159, 153)\nt.test(tinggi, mu = 160)' },
  { title: 'Regresi linear', code: 'model <- lm(mpg ~ wt, data = mtcars)\nsummary(model)\nplot(mpg ~ wt, data = mtcars, pch = 19, col = "#00726B")\nabline(model, lwd = 2, col = "#F2B33D")' },
];
const STORAGE_KEY = 'rwikistat:playground';

export default function PlaygroundPage() {
  // The last code stays on this device, so a refresh does not lose work.
  // Signed-in pages render only in the browser, so localStorage is available here.
  const [code, setCode] = useState(() => localStorage.getItem(STORAGE_KEY) ?? EXAMPLES[0].code);
  const [version, setVersion] = useState(0);

  function load(example: string) {
    setCode(example);
    localStorage.setItem(STORAGE_KEY, example);
    setVersion((value) => value + 1);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Playground R</h1>
      <p className="mt-1 text-muted">Tulis kode R apa saja. Semua berjalan di browsermu, dan kodemu tersimpan di perangkat ini.</p>
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Contoh kode">
        {EXAMPLES.map((example) => (
          <button key={example.title} type="button" onClick={() => load(example.code)} className="btn-secondary py-1.5">{example.title}</button>
        ))}
      </div>
      <RCell key={version} code={code} minHeight="16rem" label="Playground"
        onCodeChange={(value) => localStorage.setItem(STORAGE_KEY, value)} />
    </>
  );
}
