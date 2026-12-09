import React from 'react';
import PracticePanel from '@/components/PracticePanel';
import { Page } from '@/components/ui';

const code = { kind: 'code', title: 'R Compiler', defaultInputs: {}, starterCode: '' };

export default function Compiler() {
  return <Page title="R Compiler"><PracticePanel practice={code}/></Page>;
}
