import React from 'react';
import { HardDrive, AlertTriangle, CheckCircle2, RefreshCw, Clock, FileArchive } from 'lucide-react';
import Button from '../shared/Button';

function formatBytes(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTimestamp(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function BackupPrompt({ onBackup, backupPath, backupTimestamp, backupSize, isLoading }) {
  const hasBackup = !!backupPath;

  return (
    <div>
      {/* Status card */}
      {!hasBackup ? (
        <div
          style={{
            padding: 20,
            borderRadius: 16,
            backgroundColor: '#FFFBEB',
            border: '2px solid #FDE68A',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
            <AlertTriangle size={22} color="#F59E0B" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#92400E', marginBottom: 4 }}>
                No ROM backup found
              </div>
              <div style={{ fontSize: 12, color: '#B45309', lineHeight: 1.5 }}>
                Before flashing, create a backup of the original ECU ROM. This is your only
                recovery path if something goes wrong. Without a backup you cannot restore
                the factory tune.
              </div>
            </div>
          </div>
          <Button
            variant="primary"
            size="md"
            loading={isLoading}
            icon={<HardDrive size={16} />}
            onClick={onBackup}
          >
            Create Backup Now
          </Button>
        </div>
      ) : (
        <div
          style={{
            padding: 20,
            borderRadius: 16,
            backgroundColor: '#F0FDF4',
            border: '2px solid #BBF7D0',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
            <CheckCircle2 size={22} color="#16A34A" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#15803D', marginBottom: 8 }}>
                Backup verified
              </div>

              {/* File path */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  marginBottom: 6,
                }}
              >
                <FileArchive size={13} color="#16A34A" />
                <span
                  style={{
                    fontFamily: 'monospace',
                    fontSize: 11,
                    color: '#166534',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={backupPath}
                >
                  {backupPath}
                </span>
              </div>

              {/* Metadata row */}
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={12} color="#9E9E9E" />
                  <span style={{ fontSize: 11, color: '#6B7280' }}>
                    {formatTimestamp(backupTimestamp)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <HardDrive size={12} color="#9E9E9E" />
                  <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#6B7280' }}>
                    {formatBytes(backupSize)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Always-visible secondary backup button */}
      <Button
        variant="secondary"
        size="sm"
        loading={isLoading && !hasBackup ? false : isLoading}
        icon={<RefreshCw size={14} />}
        onClick={onBackup}
      >
        {hasBackup ? 'Create New Backup' : 'Retry Backup'}
      </Button>

      {hasBackup && (
        <p style={{ fontSize: 11, color: '#9E9E9E', marginTop: 8 }}>
          Creating a new backup will overwrite the current backup file.
        </p>
      )}
    </div>
  );
}
