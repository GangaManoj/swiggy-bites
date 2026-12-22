import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  UploadCloud,
  Database,
  ShieldCheck,
  Film,
  UserCheck,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';

const CANONICAL_TABLES = [
  'campuses',
  'customers',
  'restaurants',
  'dishes',
  'bites_media',
  'delivery_estimates',
  'orders',
  'order_items',
  'student_rewards',
];

export const DataControlCentre: React.FC = () => {
  const navigate = useNavigate();
  const { customerId, customers, switchCustomer, bumpDataVersion, showToast } = useApp();

  const [statusData, setStatusData] = useState<any>(null);
  const [schemaData, setSchemaData] = useState<any>(null);
  const [mediaData, setMediaData] = useState<any>(null);

  // SQL Staging state
  const [sqlText, setSqlText] = useState('');
  const [staged, setStaged] = useState<any>(null);
  const [tableMappings, setTableMappings] = useState<Record<string, { targetTable: string; columnMap: Record<string, string> }>>({});
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [sqlBusy, setSqlBusy] = useState(false);

  // Media Upload state
  const [selectedDishId, setSelectedDishId] = useState('DISH_01');
  const [selectedRestId, setSelectedRestId] = useState('REST_01');
  const [mediaCaption, setMediaCaption] = useState('');
  const [remoteVideoUrl, setRemoteVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);

  const loadAll = () => {
    api.getAdminStatus().then(setStatusData).catch(() => {});
    api.getAdminSchema().then(setSchemaData).catch(() => {});
    api.getAdminMedia().then((res) => {
      setMediaData(res);
      if (res?.dishes?.length > 0 && !res.dishes.some((d: any) => d.dish_id === selectedDishId)) {
        setSelectedDishId(res.dishes[0].dish_id);
        setSelectedRestId(res.dishes[0].restaurant_id);
      }
    }).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleStageResponse = (res: any) => {
    setStaged(res);
    setSqlError(null);
    const initMaps: typeof tableMappings = {};
    for (const tbl of res.tables || []) {
      initMaps[tbl.tableName] = {
        targetTable: tbl.suggestedCanonicalTable || '',
        columnMap: { ...tbl.suggestedColumnMap },
      };
    }
    setTableMappings(initMaps);
  };

  const handleFileUpload = async (file: File) => {
    setSqlBusy(true);
    setSqlError(null);
    try {
      const fd = new FormData();
      fd.append('sqlFile', file);
      const res = await api.stageSqlFile(fd);
      handleStageResponse(res);
      showToast(`Staged ${file.name} (${res.detectedDialect})`);
    } catch (err: any) {
      setSqlError(err?.data?.validationWarnings?.join(' · ') || err?.message || 'SQL staging rejected');
      setStaged(null);
    } finally {
      setSqlBusy(false);
    }
  };

  const handleStagePasted = async () => {
    if (!sqlText.trim()) return;
    setSqlBusy(true);
    setSqlError(null);
    try {
      const res = await api.stageSqlText(sqlText, 'pasted_dataset.sql');
      handleStageResponse(res);
      showToast(`Staged SQL (${res.detectedDialect})`);
    } catch (err: any) {
      setSqlError(err?.data?.validationWarnings?.join(' · ') || err?.message || 'SQL staging rejected');
      setStaged(null);
    } finally {
      setSqlBusy(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!staged) return;
    setSqlBusy(true);
    try {
      const mappings = Object.entries(tableMappings)
        .filter(([, m]) => Boolean(m.targetTable))
        .map(([sourceTable, m]) => ({
          sourceTable,
          targetTable: m.targetTable,
          columnMap: m.columnMap,
        }));
      const res = await api.confirmSqlImport({
        stagingId: staged.stagingId,
        fileName: staged.fileName,
        detectedDialect: staged.detectedDialect,
        mappings,
        replaceExisting,
      });
      showToast(`Imported ${res.recordsImported} records cleanly!`);
      setStaged(null);
      setSqlText('');
      bumpDataVersion();
      loadAll();
    } catch (err: any) {
      setSqlError(err?.message || 'Import promotion failed');
    } finally {
      setSqlBusy(false);
    }
  };

  const handleUploadMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('dishId', selectedDishId);
    fd.append('restaurantId', selectedRestId);
    fd.append('caption', mediaCaption);
    if (remoteVideoUrl) fd.append('remoteVideoUrl', remoteVideoUrl);
    if (videoFile) fd.append('video', videoFile);
    if (posterFile) fd.append('poster', posterFile);
    try {
      await api.uploadAdminMedia(fd);
      showToast('Bite media uploaded & activated in feed!');
      setVideoFile(null);
      setPosterFile(null);
      setMediaCaption('');
      setRemoteVideoUrl('');
      bumpDataVersion();
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Media upload failed');
    }
  };

  const selectedCustomerObj = customers.find((c) => c.customer_id === customerId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <header className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/bites')}
              className="px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-bold flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Bites
            </button>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
              /admin/data · Isolated SQL &amp; Media Layer
            </span>
          </div>
          <h1 className="text-2xl font-black text-[#202020] mt-1">SWIGGY BITES DATA CONTROL CENTRE</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/judge')}
            className="px-3.5 py-2 rounded-xl bg-[#202020] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#FC8019]" /> Judge Dashboard
          </button>
          <button
            type="button"
            onClick={async () => {
              await api.resetDemoDatabase();
              bumpDataVersion();
              loadAll();
              showToast('Demo database reset to pristine seed');
            }}
            className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Demo Reset
          </button>
        </div>
      </header>

      {/* Active Source + MCP Status + Availability Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-black text-[#202020] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#FC8019]" /> MCP &amp; Active Data Source
          </h2>
          <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-500">MCP Status</span>
              <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 text-white text-[10px] font-extrabold">
                {statusData?.mcp?.status || 'DEMO_MODE'}
              </span>
            </div>
            <p className="font-bold text-[#202020]">{statusData?.mcp?.dataSourceLabel}</p>
            <p className="text-zinc-600 leading-relaxed">{statusData?.mcp?.truthfulNote}</p>
          </div>

          {/* Customer Simulator */}
          <div className="pt-2 border-t border-zinc-100 space-y-2">
            <h3 className="text-xs font-extrabold text-[#202020] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#FC8019]" /> Anonymised Customer Simulator
            </h3>
            <select
              value={customerId}
              onChange={(e) => switchCustomer(e.target.value)}
              className="w-full bg-zinc-100 rounded-xl px-3 py-2 text-xs font-bold border border-zinc-200"
            >
              {customers.map((c) => (
                <option key={c.customer_id} value={c.customer_id}>
                  {c.anonymous_display_label}
                </option>
              ))}
            </select>
            {selectedCustomerObj && (
              <div className="text-[11px] text-zinc-600 bg-[#FFF8F1] p-2.5 rounded-xl border border-[#FC8019]/20 space-y-0.5">
                <p><strong>Segment:</strong> {selectedCustomerObj.customer_segment}</p>
                <p><strong>Cuisines:</strong> {selectedCustomerObj.preferred_cuisines || 'None (Cold Start)'}</p>
                <p><strong>Budget / Time:</strong> {selectedCustomerObj.budget_preference ? `₹${selectedCustomerObj.budget_preference}` : 'N/A'} · {selectedCustomerObj.preferred_order_time || 'N/A'}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => navigate('/bites')}
              className="w-full py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-extrabold"
            >
              OPEN PERSONALISED BITES
            </button>
          </div>
        </section>

        {/* Data Availability Matrix */}
        <section className="lg:col-span-2 bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-black text-[#202020] flex items-center gap-1.5">
            <Database className="w-4 h-4 text-[#FC8019]" /> Data Availability Matrix
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {(statusData?.availabilityMatrix || []).map((row: any) => (
              <div key={row.domain} className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-zinc-50 border border-zinc-200">
                <div className="min-w-0">
                  <p className="font-bold text-[#202020]">{row.domain}</p>
                  <p className="text-[11px] text-zinc-500 truncate">{row.details}</p>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    row.status === 'Available'
                      ? 'bg-emerald-100 text-[#16845B]'
                      : row.status === 'Derivable'
                      ? 'bg-sky-100 text-sky-800'
                      : row.status === 'Simulated'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-zinc-200 text-zinc-700'
                  }`}
                >
                  {row.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* SQL Upload & Isolated Staging Mapping */}
      <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-black text-[#202020] flex items-center gap-1.5">
            <UploadCloud className="w-4 h-4 text-[#FC8019]" /> SQL Dataset Importer (Staging + Schema Mapping)
          </h2>
          <p className="text-xs text-zinc-500">
            Supports SQLite, PostgreSQL &amp; MySQL exports. Untrusted SQL runs in an isolated staging database and dangerous statements are blocked.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileUpload(f);
            }}
            className="border-2 border-dashed border-zinc-300 hover:border-[#FC8019] rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-zinc-50 transition"
          >
            <UploadCloud className="w-8 h-8 text-[#FC8019] mb-2" />
            <p className="text-xs font-extrabold text-[#202020]">Drag &amp; drop a .sql file here, or click to pick</p>
            <p className="text-[11px] text-zinc-500 mt-1">Never executes directly against the primary database</p>
            <input
              type="file"
              accept=".sql,.txt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
            />
          </label>

          <div className="space-y-2">
            <textarea
              value={sqlText}
              onChange={(e) => setSqlText(e.target.value)}
              rows={4}
              placeholder="Or paste SQL statements here to stage & inspect schema…"
              className="w-full border border-zinc-200 rounded-2xl p-3 text-xs font-mono bg-zinc-50 focus:outline-none focus:border-[#FC8019]"
            />
            <button
              type="button"
              disabled={sqlBusy || !sqlText.trim()}
              onClick={handleStagePasted}
              className="px-4 py-2 rounded-xl bg-[#202020] text-white text-xs font-bold disabled:opacity-40"
            >
              Stage &amp; Introspect SQL
            </button>
          </div>
        </div>

        {sqlError && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{sqlError}</span>
          </div>
        )}

        {staged && (
          <div className="rounded-2xl border border-[#FC8019]/40 bg-[#FFF8F1] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <span className="font-black text-[#202020]">Staged: {staged.fileName}</span> · Dialect:{' '}
                <span className="px-2 py-0.5 rounded bg-[#FC8019] text-white font-bold">{staged.detectedDialect}</span>
              </div>
              <label className="text-xs font-bold flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                />
                Replace existing dataset tables
              </label>
            </div>

            {staged.validationWarnings?.length > 0 && (
              <p className="text-[11px] text-amber-800">{staged.validationWarnings.join(' · ')}</p>
            )}

            <div className="space-y-3">
              {staged.tables.map((t: any) => (
                <div key={t.tableName} className="bg-white rounded-xl p-3 border border-zinc-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#202020]">
                      Source Table: <code>{t.tableName}</code> ({t.rowCount} rows)
                    </span>
                    <select
                      value={tableMappings[t.tableName]?.targetTable || ''}
                      onChange={(e) =>
                        setTableMappings((prev) => ({
                          ...prev,
                          [t.tableName]: { ...prev[t.tableName], targetTable: e.target.value },
                        }))
                      }
                      className="border border-zinc-300 rounded-lg px-2 py-1 text-xs font-bold"
                    >
                      <option value="">Skip table</option>
                      {CANONICAL_TABLES.map((ct) => (
                        <option key={ct} value={ct}>
                          Map to → {ct}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-600">
                    {t.columns.map((c: any) => (
                      <span key={c.name} className="px-2 py-0.5 rounded bg-zinc-100">
                        {c.name} → <strong>{tableMappings[t.tableName]?.columnMap?.[c.name] || 'unmapped'}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={sqlBusy}
              onClick={handleConfirmImport}
              className="px-5 py-2.5 rounded-xl bg-[#16845B] hover:bg-[#126e4b] text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Confirm &amp; Promote to Primary Database
            </button>
          </div>
        )}
      </section>

      {/* Media Manager (Upload real video or poster & map to dish) */}
      <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-4">
        <h2 className="text-base font-black text-[#202020] flex items-center gap-1.5">
          <Film className="w-4 h-4 text-[#FC8019]" /> Media Manager (Video-to-Dish Mapping)
        </h2>

        <form onSubmit={handleUploadMedia} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-zinc-50 p-4 rounded-2xl border border-zinc-200">
          <label className="space-y-1">
            <span className="font-bold text-zinc-600">Dish</span>
            <select
              value={selectedDishId}
              onChange={(e) => {
                setSelectedDishId(e.target.value);
                const found = mediaData?.dishes?.find((d: any) => d.dish_id === e.target.value);
                if (found) setSelectedRestId(found.restaurant_id);
              }}
              className="w-full border border-zinc-200 rounded-xl px-3 py-2 bg-white font-semibold"
            >
              {(mediaData?.dishes || []).map((d: any) => (
                <option key={d.dish_id} value={d.dish_id}>
                  {d.dish_name} ({d.restaurant_name} · ₹{d.price})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-zinc-600">Video File (.mp4 / .webm)</span>
            <input
              type="file"
              accept="video/mp4,video/webm"
              onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              className="w-full text-xs"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-zinc-600">Poster Image (optional)</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
              className="w-full text-xs"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-zinc-600">Caption</span>
            <input
              type="text"
              value={mediaCaption}
              onChange={(e) => setMediaCaption(e.target.value)}
              placeholder="e.g. Fresh off the charcoal grill!"
              className="w-full border border-zinc-200 rounded-xl px-3 py-2 bg-white"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-zinc-600">Or Authorised Remote Video URL</span>
            <input
              type="url"
              value={remoteVideoUrl}
              onChange={(e) => setRemoteVideoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full border border-zinc-200 rounded-xl px-3 py-2 bg-white"
            />
          </label>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E85D04] text-white font-extrabold"
            >
              Save &amp; Activate Bite
            </button>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 text-[10px] uppercase">
                <th className="py-2 pr-3">Bite ID</th>
                <th className="py-2 pr-3">Dish &amp; Restaurant</th>
                <th className="py-2 pr-3">Type / Source</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(mediaData?.bites || []).slice(0, 12).map((b: any) => (
                <tr key={b.bite_id}>
                  <td className="py-2 pr-3 font-mono text-[11px]">{b.bite_id}</td>
                  <td className="py-2 pr-3 font-bold">
                    {b.dish_name} <span className="text-zinc-500 font-normal">({b.restaurant_name})</span>
                  </td>
                  <td className="py-2 pr-3">
                    <span className="px-2 py-0.5 rounded bg-zinc-100 font-semibold">{b.media_type}</span>{' '}
                    <span className="text-zinc-500">{b.source}</span>
                  </td>
                  <td className="py-2 pr-3">
                    <span className={b.active ? 'text-[#16845B] font-bold' : 'text-zinc-400 font-bold'}>
                      {b.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.toggleAdminMedia(b.bite_id, !b.active);
                        bumpDataVersion();
                        loadAll();
                      }}
                      className="px-2.5 py-1 rounded-lg border border-zinc-200 hover:bg-zinc-50 font-bold"
                    >
                      {b.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Schema Explorer & Import History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-2.5">
          <h2 className="text-sm font-black text-[#202020]">Live Database Schema Explorer</h2>
          <div className="grid grid-cols-2 gap-2 text-xs max-h-60 overflow-y-auto">
            {(schemaData?.tables || []).map((t: any) => (
              <div key={t.tableName} className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200">
                <p className="font-mono font-bold text-[#202020]">{t.tableName}</p>
                <p className="text-[11px] text-zinc-500">{t.rowCount} rows · {t.columns.length} cols</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-2.5">
          <h2 className="text-sm font-black text-[#202020]">SQL Import Audit History</h2>
          {(statusData?.importHistory || []).length === 0 ? (
            <p className="text-xs text-zinc-500">No external SQL files imported yet in this session.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {statusData.importHistory.map((imp: any) => (
                <div key={imp.import_id} className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 flex justify-between">
                  <div>
                    <p className="font-bold">{imp.file_name}</p>
                    <p className="text-[11px] text-zinc-500">{imp.detected_dialect} · {imp.records_imported} records</p>
                  </div>
                  <span className="text-[10px] font-extrabold text-[#16845B]">{imp.import_status}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
