import React, { useState } from 'react';
import { Rule } from '../pages/Organizer';

export default function RulesEditor({ rules, onChange }: { rules: Rule[]; onChange: (r: Rule[]) => void }) {
  const [newKeyword, setNewKeyword] = useState('');
  const [newFolder, setNewFolder] = useState('');

  function addRule() {
    if (!newKeyword.trim() || !newFolder.trim()) return;
    onChange([...rules, { keywords: newKeyword.split(',').map(k => k.trim()).filter(Boolean), folder: newFolder.trim() }]);
    setNewKeyword(''); setNewFolder('');
  }

  function removeRule(i: number) {
    onChange(rules.filter((_, idx) => idx !== i));
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: 12, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e8eaed' }}>
            <th style={{ textAlign: 'left', padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#666', width: '55%' }}>Keywords (comma-separated)</th>
            <th style={{ textAlign: 'left', padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#666' }}>Target Folder</th>
            <th style={{ width: 48 }} />
          </tr>
        </thead>
        <tbody>
          {rules.map((rule, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #f1f3f4' }}>
              <td style={{ padding: '10px 16px', fontSize: 14, color: '#444' }}>
                {rule.keywords.join(', ')}
              </td>
              <td style={{ padding: '10px 16px', fontSize: 14 }}>
                <span style={{ background: '#e8f0fe', color: '#1a73e8', borderRadius: 6, padding: '3px 10px', fontSize: 13, fontWeight: 500 }}>
                  {rule.folder}
                </span>
              </td>
              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                <button onClick={() => removeRule(i)} style={{ background: 'none', border: 'none', color: '#ccc', fontSize: 18, lineHeight: 1 }}>×</button>
              </td>
            </tr>
          ))}
          {/* Add row */}
          <tr style={{ background: '#fafafa' }}>
            <td style={{ padding: '10px 16px' }}>
              <input
                value={newKeyword}
                onChange={e => setNewKeyword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addRule()}
                placeholder="e.g. invoice, receipt, bill"
                style={{ width: '100%', border: '1px solid #dadce0', borderRadius: 6, padding: '7px 10px', fontSize: 14, outline: 'none' }}
              />
            </td>
            <td style={{ padding: '10px 16px' }}>
              <input
                value={newFolder}
                onChange={e => setNewFolder(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addRule()}
                placeholder="Finance"
                style={{ width: '100%', border: '1px solid #dadce0', borderRadius: 6, padding: '7px 10px', fontSize: 14, outline: 'none' }}
              />
            </td>
            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
              <button
                onClick={addRule}
                style={{ background: '#1a73e8', color: '#fff', border: 'none', borderRadius: 6, width: 28, height: 28, fontSize: 18, lineHeight: 1 }}
              >+</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
