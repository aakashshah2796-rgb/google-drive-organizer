import React, { useState } from 'react';
import { PlannedMove } from '../pages/Organizer';

export default function ScanPreview({ moves }: { moves: PlannedMove[] }) {
  const [openFolder, setOpenFolder] = useState<string | null>(null);

  const byFolder = moves.reduce<Record<string, PlannedMove[]>>((acc, m) => {
    (acc[m.targetFolderName] ??= []).push(m);
    return acc;
  }, {});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {Object.entries(byFolder).sort(([a], [b]) => a.localeCompare(b)).map(([folder, files]) => (
        <div key={folder} style={{ background: '#fff', border: '1px solid #e8eaed', borderRadius: 10, overflow: 'hidden' }}>
          <button
            onClick={() => setOpenFolder(openFolder === folder ? null : folder)}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>📁</span>
              <span style={{ fontWeight: 600, fontSize: 15 }}>{folder}</span>
              <span style={{ background: '#f1f3f4', color: '#666', borderRadius: 20, padding: '2px 10px', fontSize: 13 }}>{files.length} files</span>
            </div>
            <span style={{ color: '#aaa', fontSize: 18 }}>{openFolder === folder ? '▴' : '▾'}</span>
          </button>
          {openFolder === folder && (
            <div style={{ borderTop: '1px solid #f1f3f4' }}>
              {files.map((f, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 18px', borderBottom: i < files.length - 1 ? '1px solid #f8f9fa' : undefined }}>
                  <span style={{ fontSize: 15 }}>{fileIcon(f.mimeType)}</span>
                  <span style={{ fontSize: 14, color: '#444', flex: 1 }}>{f.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function fileIcon(mime: string) {
  if (mime.startsWith('image/')) return '🖼️';
  if (mime.startsWith('video/')) return '🎬';
  if (mime === 'application/pdf') return '📄';
  if (mime.includes('spreadsheet') || mime.includes('excel') || mime === 'text/csv') return '📊';
  if (mime.includes('presentation') || mime.includes('powerpoint')) return '📊';
  if (mime.includes('document') || mime.includes('word')) return '📝';
  if (mime === 'application/zip') return '🗜️';
  return '📄';
}
