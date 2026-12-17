import { useEffect, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { fetchDjangoSourceFiles } from '../services/api.ts';
import type { DjangoSourceFile } from '../types/healthcare.ts';

export function DjangoSourceView() {
  const [files, setFiles] = useState<DjangoSourceFile[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetchDjangoSourceFiles()
      .then((res) => {
        if (!active) return;
        setFiles(res.files);
        if (res.files.length > 0) {
          const preferred =
            res.files.find((f) => f.path === 'healthcare/views.py') ?? res.files[0];
          setSelectedPath(preferred.path);
        }
      })
      .catch(() => {
        if (active) setError('Unable to load Django assignment files.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentFile = files.find((f) => f.path === selectedPath) ?? null;

  async function handleCopy() {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="h-8 bg-slate-100 rounded animate-pulse w-1/3" />
        <div className="h-64 bg-slate-100 rounded animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"
      >
        {error}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-200">
          django_backend/ ({files.length} files)
        </h2>
        <div className="mt-3 space-y-1 max-h-48 lg:max-h-[540px] overflow-y-auto">
          {files.map((file) => (
            <button
              key={file.path}
              type="button"
              onClick={() => setSelectedPath(file.path)}
              className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-mono flex items-center gap-2 transition-colors ${
                selectedPath === file.path
                  ? 'bg-teal-50 text-teal-900 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{file.path}</span>
            </button>
          ))}
        </div>
      </aside>

      <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <span className="text-xs font-mono font-semibold text-slate-800 truncate min-w-0">
            django_backend/{currentFile?.path ?? ''}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!currentFile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy File</span>
              </>
            )}
          </button>
        </div>

        <pre className="p-4 sm:p-5 bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-[60dvh] lg:max-h-[540px] leading-relaxed">
          {currentFile?.content ?? ''}
        </pre>
      </section>
    </div>
  );
}
