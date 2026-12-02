import React, { Suspense } from 'react';
import ResultsClient from '@/components/results/ResultsClient';

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
          Loading results...
        </div>
      }
    >
      <ResultsClient />
    </Suspense>
  );
}
