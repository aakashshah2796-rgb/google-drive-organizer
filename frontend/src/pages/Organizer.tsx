import React, { useEffect, useState } from 'react';
import RulesEditor from '../components/RulesEditor';
import ScanPreview from '../components/ScanPreview';

export interface Rule { keywords: string[]; folder: string; }
export interface PlannedMove { fileId: string; name: string; mimeType: string; targetFolderName: string; reason: string; }
export interface Plan { moves: PlannedMove[]; newFoldersToCreate: string[]; totalScanned: number; }

type Stage = 'rules' | 'scanning' | 'preview' | 'applying' | 'done';

export default function Organizer({ onLogout }: { onLogout: () => void }) {
  const [rules, setRules] = useState<Rule[]>([]);
  const [stage, setStage] = useState<Stage>('rules');
  const [plan, setPlan] = useState<Plan | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState<{ succeeded: number; failed: number; errors: string[] } | null>(null);

  useEffect(() => {
    fetch('/api/rules/default').then(r => r.json()).then(setRules);
  }, []);

  async function handleScan() {
    setStage('scanning');
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ rules }),
    });
    const data = await res.json();
    setPlan(data);
    setStage('preview');
  }

  async function handleApply() {
    if (!plan) return;
    setStage('applying');
    setProgress({ done: 0, total: plan.moves.length });

    const res = await fetch('/api/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ moves: plan.moves, newFoldersToCreate: plan.newFoldersToCreate }),
    });

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value);
      const lines = buf.split('\n');
      buf = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const event = JSON.parse(line.slice(6));
        if (event.type === 'progress') setProgress({ done: event.done, total: event.total });
        if (event.type === 'done') { setResult(event); setStage('done'); }
      }
    }
  }

  async function handleLogout() {
    await fetch('/auth/logout', { method: 'POST', credentials: 'include' });
    onLogout();
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fa' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e8eaed', padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 22 }}>📂</span>
          <span style={{ fontWeight: 700, fontSize: 18 }}>Google Drive Organizer</span>
        </div>
        <button onClick={handleLogout} style={{ background: 'none', border: '1px solid #dadce0', borderRadius: 6, padding: '6px 14px', fontSize: 14, color: '#666' }}>
          Sign out
        </button>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px' }}>

        {/* Rules stage */}
        {stage === 'rules' && (
          <>
            <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 8 }}>Set your organization rules</h2>
            <p style={{ color: '#666', marginBottom: 24 }}>
              Files whose names contain any keyword will be moved into that folder. Drag to reorder priority.
            </p>
            <RulesEditor rules={rules} onChange={setRules} />
            <button
              onClick={handleScan}
              disabled={rules.length === 0}
              style={{ marginTop: 24, background: '#1a73e8', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 28px', fontSize: 16, fontWeight: 600 }}
            >
              Scan my Drive →
            </button>
          </>
        )}

        {/* Scanning */}
        {stage === 'scanning' && (
          <div style={{ textAlign: 'center', paddingTop: 80 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
            <h2 style={{ fontSize: 22, fontWeight: 600 }}>Scanning your Drive…</h2>
            <p style={{ color: '#666', marginTop: 8 }}>This may take a moment for large drives.</p>
          </div>
        )}

        {/* Preview */}
        {stage === 'preview' && plan && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 600 }}>Review your plan</h2>
                <p style={{ color: '#666', marginTop: 4 }}>
                  Scanned <strong>{plan.totalScanned}</strong> items — <strong>{plan.moves.length}</strong> will be organised into <strong>{new Set(plan.moves.map(m => m.targetFolderName)).size}</strong> folders.
                  {plan.newFoldersToCreate.length > 0 && ` ${plan.newFoldersToCreate.length} new folder(s) will be created.`}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setStage('rules')} style={{ background: '#fff', border: '1px solid #dadce0', borderRadius: 8, padding: '10px 20px', fontSize: 14 }}>
                  ← Edit rules
                </button>
                <button onClick={handleApply} style={{ background: '#1a73e8', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
                  Organise now
                </button>
              </div>
            </div>
            <ScanPreview moves={plan.moves} />
          </>
        )}

        {/* Applying */}
        {stage === 'applying' && (
          <div style={{ textAlign: 'center', paddingTop: 80 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⚙️</div>
            <h2 style={{ fontSize: 22, fontWeight: 600 }}>Organising your Drive…</h2>
            <div style={{ margin: '24px auto', maxWidth: 400 }}>
              <div style={{ background: '#e8eaed', borderRadius: 99, height: 8, overflow: 'hidden' }}>
                <div style={{ background: '#1a73e8', height: '100%', width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%`, transition: 'width 0.3s' }} />
              </div>
              <p style={{ color: '#666', marginTop: 10, fontSize: 14 }}>{progress.done} / {progress.total} files</p>
            </div>
          </div>
        )}

        {/* Done */}
        {stage === 'done' && result && (
          <div style={{ textAlign: 'center', paddingTop: 80 }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
            <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>All done!</h2>
            <p style={{ color: '#666', fontSize: 16 }}>
              <strong>{result.succeeded}</strong> files organised successfully.
              {result.failed > 0 && ` ${result.failed} could not be moved.`}
            </p>
            <button
              onClick={() => { setStage('rules'); setPlan(null); setResult(null); }}
              style={{ marginTop: 32, background: '#1a73e8', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 28px', fontSize: 16, fontWeight: 600 }}
            >
              Run again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
