'use client';

import { useState } from 'react';
import { useNexoraState } from '@/lib/sandbox-store';

interface StoredFile {
  id: string;
  orgId: string;
  name: string;
  ext: string;
  category: string;
  size: number;
  dataUrl: string;
  textPreview?: string;
}

const TEXT_EXTS = new Set(['sql', 'py', 'json', 'csv', 'txt', 'xml']);

function detectCategory(ext: string): string {
  if (ext === 'sql') return 'قواعد بيانات SQL';
  if (ext === 'py') return 'سكريبتات Python';
  if (['xlsx', 'xls', 'csv'].includes(ext)) return 'كشوف Excel';
  if (ext === 'pdf') return 'فواتير PDF';
  return 'مستندات عامة';
}

export default function FilesPage() {
  const { state } = useNexoraState();
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [filter, setFilter] = useState('الكل');
  const [preview, setPreview] = useState<StoredFile | null>(null);

  function processFiles(fileList: FileList | null) {
    if (!fileList) return;
    Array.from(fileList).forEach((file) => {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = String(ev.target?.result || '');
        const newFile: StoredFile = {
          id: 'FIL-' + Date.now().toString().slice(-5) + '-' + Math.random().toString(36).slice(2, 5),
          orgId: state.activeOrgId,
          name: file.name,
          ext,
          category: detectCategory(ext),
          size: file.size,
          dataUrl,
        };
        if (TEXT_EXTS.has(ext)) {
          const textReader = new FileReader();
          textReader.onload = (tev) => {
            newFile.textPreview = String(tev.target?.result || '');
            setFiles((prev) => [newFile, ...prev]);
          };
          textReader.readAsText(file);
        } else {
          setFiles((prev) => [newFile, ...prev]);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function downloadFile(f: StoredFile) {
    const a = document.createElement('a');
    a.href = f.dataUrl;
    a.download = f.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const visible = files.filter((f) => f.orgId === state.activeOrgId && (filter === 'الكل' || f.category === filter));

  return (
    <div className="space-y-6 text-xs">
      <h1 className="text-2xl font-extrabold">📁 مركز رفع وتنزيل الملفات الشامل</h1>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          processFiles(e.dataTransfer.files);
        }}
        className="bg-white dark:bg-navy-900 border-2 border-dashed border-emerald-500/40 rounded-2xl p-8 text-center space-y-3"
      >
        <div className="font-extrabold text-sm">اسحب وأفلت الملفات هنا (PDF, Excel, SQL, Python, Word, JSON, صور)</div>
        <label className="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">
          اختيار ملفات من الجهاز
          <input
            type="file"
            multiple
            accept=".pdf,.xlsx,.xls,.csv,.docx,.txt,.sql,.py,.json,.xml,.zip,.png,.jpg,.jpeg,.webp"
            onChange={(e) => processFiles(e.target.files)}
            className="hidden"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {['الكل', 'قواعد بيانات SQL', 'سكريبتات Python', 'كشوف Excel', 'فواتير PDF', 'مستندات عامة'].map((cat) => (
          <button key={cat} onClick={() => setFilter(cat)} className={`px-3 py-1.5 rounded-xl font-bold ${filter === cat ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800'}`}>
            {cat}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-right">
          <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 font-bold">
            <tr><th className="p-3">اسم الملف</th><th className="p-3">التصنيف</th><th className="p-3">الحجم</th><th className="p-3">الإجراءات</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {visible.length === 0 ? (
              <tr><td colSpan={4} className="p-4 text-center text-slate-400">لا توجد ملفات مرفوعة بعد.</td></tr>
            ) : visible.map((f) => (
              <tr key={f.id}>
                <td className="p-3 font-mono font-bold">{f.name}</td>
                <td className="p-3">{f.category}</td>
                <td className="p-3 font-mono">{(f.size / 1024).toFixed(1)} KB</td>
                <td className="p-3 space-x-1 space-x-reverse">
                  <button onClick={() => setPreview(f)} className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold">معاينة</button>
                  <button onClick={() => downloadFile(f)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">تنزيل</button>
                  <button onClick={() => setFiles((p) => p.filter((x) => x.id !== f.id))} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold">حذف</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {preview && (
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex justify-between items-center">
            <span className="font-extrabold font-mono">{preview.name}</span>
            <button onClick={() => setPreview(null)} className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-800 font-bold">إغلاق</button>
          </div>
          {preview.textPreview !== undefined ? (
            <pre className="p-4 rounded-xl bg-slate-900 text-emerald-400 font-mono overflow-x-auto max-h-80" dir="ltr">{preview.textPreview}</pre>
          ) : ['png', 'jpg', 'jpeg', 'webp'].includes(preview.ext) ? (
            <img src={preview.dataUrl} alt={preview.name} className="max-h-80 rounded-xl mx-auto" />
          ) : preview.ext === 'pdf' ? (
            <iframe src={preview.dataUrl} className="w-full h-96 rounded-xl" title={preview.name} />
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950 text-slate-500">المعاينة غير متاحة لهذا الامتداد — يمكنك تنزيل الملف مباشرة.</div>
          )}
        </div>
      )}
    </div>
  );
}
