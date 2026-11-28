'use client';

import { ClipboardCopy } from 'lucide-react';
import { useState } from 'react';

export function CiteButton({ citation }: { citation: string }) {
  const [copied, setCopied] = useState(false);
  return <button className="button button-outline" type="button" onClick={() => {
    void navigator.clipboard.writeText(citation).then(() => setCopied(true)).catch(() => setCopied(false));
  }}><ClipboardCopy size={17} /> {copied ? 'Citation copied' : 'Cite this'}</button>;
}
