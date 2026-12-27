"use client";

import ErrorMessage from "@/components/ui/ErrorMessage/ErrorMessage";
import "./globals.css";

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

// Запасна сторінка на випадок збою в самому каркасі сайту та в адмінці
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  return (
    <html lang="uk">
      <body>
        <title>Щось пішло не так — Барська Олія</title>
        <main>
          <ErrorMessage error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
