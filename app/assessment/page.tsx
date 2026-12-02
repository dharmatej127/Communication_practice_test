import React, { Suspense } from 'react';
import AssessmentRunner from '@/components/assessment/AssessmentRunner';

export default function AssessmentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
          Loading assessment...
        </div>
      }
    >
      <AssessmentRunner />
    </Suspense>
  );
}
