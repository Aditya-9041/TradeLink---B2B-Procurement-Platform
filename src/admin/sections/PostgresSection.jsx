import React, { useState, useEffect } from 'react';
import {
  Database,
  Play,
  Download,
  RefreshCw,
  Trash2,
  Server,
  Table,
  FileCode
} from 'lucide-react';
import { adminApi, getAdminApiBase, setAdminApiBase } from '../../services/adminApi';

const SAMPLE_QUERIES = [
  { label: 'List Tables', sql: 'SHOW TABLES;' },
  { label: 'All Admins', sql: "SELECT id, name, email, role, verified FROM users WHERE role = 'admin';" },
  { label: 'Top Priced Materials', sql: 'SELECT id, title, category, price, stock, status FROM materials ORDER BY price DESC LIMIT 5;' },
  { label: 'Active RFQs', sql: 'SELECT id, title, materialName, quantity, targetPrice, status FROM rfqs;' },
  { label: 'Orders Summary', sql: 'SELECT id, orderNumber, buyerName, sellerName, totalAmount, status FROM orders;' },
];

export default function PostgresSection({ showToast, onRefresh }) {
  const [pgInfo, setPgInfo] = useState(null);
  const [selectedTable, setSelectedTable] = useState('users');
  const [tableData, setTableData] = useState(null);
  const [sqlText, setSqlText] = useState('SELECT id, name, email, role, verified FROM users;');
  const [sqlResult, setSqlResult] = useState(null);
  const [sqlError, setSqlError] = useState('');
  const [schemaSql, setSchemaSql] = useState('');
  const [subView, setSubView] = useState('tables'); // 'tables' | 'sql' | 'schema' | 'connection'
  const [apiBaseInput, setApiBaseInput] = useState(getAdminApiBase());
  const [pgForm, setPgForm] = useState({ host: 'localhost', port: 5432, database: 'tradelink_db', user: 'postgres', sslMode: 'prefer' });

  useEffect(() => {
    loadPostgresState();
  }, []);

  useEffect(() => {
    if (selectedTable) {
      loadTableRows(selectedTable);
    }
  }, [selectedTable]);

  const loadPostgresState = async () => {
    try {
      const [info, ddl] = await Promise.all([
        adminApi.getPostgresInfo(),
        adminApi.getPostgresSchemaSql().catch(() => ''),
      ]);
      setPgInfo(info);
      if (info?.postgres) {
        setPgForm({
          host: info.postgres.host || 'localhost',
          port: info.postgres.port || 5432,
          database: info.postgres.database || 'tradelink_db',
          user: info.postgres.user || 'postgres',
          sslMode: info.postgres.sslMode || 'prefer',
        });
      }
      if (ddl) setSchemaSql(ddl);
    } catch (err) {
      showToast('Failed to inspect PostgreSQL metadata: ' + err.message, 'danger');
    }
  };

  const loadTableRows = async (tableName) => {
    try {
      const data = await adminApi.getPostgresTableRows(tableName);
      setTableData(data);
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleDeleteRow = async (id) => {
    if (!id) return;
    if (!window.confirm(`Delete row ${id} from PostgreSQL table "${selectedTable}"?`)) return;
    try {
      await adminApi.deletePostgresRow(selectedTable, id);
      showToast(`Deleted row ${id} from ${selectedTable}`, 'info');
      await loadTableRows(selectedTable);
      await loadPostgresState();
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleRunSql = async (queryToRun) => {
    const q = queryToRun || sqlText;
    setSqlError('');
    try {
      const res = await adminApi.runSqlQuery(q);
      setSqlResult(res);
    } catch (err) {
      setSqlError(err.message);
      setSqlResult(null);
    }
  };

  const handleSaveConnection = async (e) => {
    e.preventDefault();
    try {
      setAdminApiBase(apiBaseInput);
      await adminApi.updatePostgresConfig({
        ...pgForm,
        port: Number(pgForm.port),
      });
      showToast('Saved PostgreSQL connection & backend endpoint settings!', 'success');
      loadPostgresState();
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleDownloadSchema = () => {
    const blob = new Blob([schemaSql], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tradelink_postgres_schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportTableJson = () => {
    if (!tableData) return;
    const blob = new Blob([JSON.stringify(tableData.rows, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTable}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* POSTGRES SUB-TABS */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className={`btn btn-sm ${subView === 'tables' ? 'btn-primary' : ''}`} onClick={() => setSubView('tables')}>
            <Table size={14} /> Table Explorer
          </button>
          <button className={`btn btn-sm ${subView === 'sql' ? 'btn-primary' : ''}`} onClick={() => setSubView('sql')}>
            <Play size={14} /> SQL Query Runner
          </button>
          <button className={`btn btn-sm ${subView === 'schema' ? 'btn-primary' : ''}`} onClick={() => setSubView('schema')}>
            <FileCode size={14} /> PostgreSQL Schema (.sql)
          </button>
          <button className={`btn btn-sm ${subView === 'connection' ? 'btn-primary' : ''}`} onClick={() => setSubView('connection')}>
            <Server size={14} /> Backend & PG Connection
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="badge badge-emerald">
            <Database size={12} /> {pgInfo?.postgres?.database || 'tradelink_db'} ({pgInfo?.tables?.length || 9} tables)
          </span>
          <button className="btn btn-sm" onClick={loadPostgresState}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {subView === 'tables' && (
        <div className="admin-grid-sidebar">
          <div className="card card-pad" style={{ height: 'fit-content' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px' }}>PostgreSQL Relations</h3>
            {(pgInfo?.tables || []).map((t) => (
              <button
                key={t.table}
                className={`admin-pg-table-btn ${selectedTable === t.table ? 'active' : ''}`}
                onClick={() => setSelectedTable(t.table)}
              >
                <span>{t.table}</span>
                <span className="badge badge-blue" style={{ fontSize: '10.5px' }}>{t.rowCount}</span>
              </button>
            ))}
          </div>

          <div className="card card-pad" style={{ minWidth: 0 }}>
            <div className="admin-toolbar">
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800 }}>
                  Table: <code>{selectedTable}</code>
                </h3>
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  {(tableData?.rows || []).length} rows · Columns: {(tableData?.columns || []).join(', ')}
                </p>
              </div>
              <button className="btn btn-sm btn-outline-primary" onClick={handleExportTableJson}>
                <Download size={13} /> Export JSON
              </button>
            </div>

            <div className="table-container">
              <table className="tl-table">
                <thead>
                  <tr>
                    {(tableData?.columns || []).map((col) => <th key={col}>{col}</th>)}
                    {selectedTable !== 'platform_settings' && <th>Drop Row</th>}
                  </tr>
                </thead>
                <tbody>
                  {(tableData?.rows || []).map((row, idx) => (
                    <tr key={row.id || row.key || idx}>
                      {(tableData?.columns || []).map((col) => {
                        const val = row[col];
                        const display = typeof val === 'object' && val !== null
                          ? JSON.stringify(val)
                          : String(val ?? '');
                        return (
                          <td key={col} style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={display}>
                            {display}
                          </td>
                        );
                      })}
                      {selectedTable !== 'platform_settings' && (
                        <td>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteRow(row.id)}
                            disabled={selectedTable === 'users' && row.email === 'anvi@admin.in'}
                            title="Delete row"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subView === 'sql' && (
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Interactive PostgreSQL Query Console</h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Execute read-only <code>SELECT</code>, <code>SHOW TABLES</code>, or <code>\dt</code> diagnostics against TradeLink tables.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {SAMPLE_QUERIES.map((q) => (
                <button
                  key={q.label}
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => { setSqlText(q.sql); handleRunSql(q.sql); }}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            className="admin-sql-textarea"
            value={sqlText}
            onChange={(e) => setSqlText(e.target.value)}
            placeholder="SELECT * FROM users;"
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', marginBottom: '16px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Endpoint: <code>POST {getAdminApiBase()}/admin/postgres/query</code>
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => handleRunSql()}>
              <Play size={14} /> Run Query
            </button>
          </div>

          {sqlError && (
            <div style={{ background: 'var(--accent-rose-light)', color: 'var(--accent-rose)', padding: '12px 14px', borderRadius: 'var(--radius-md)', fontSize: '13px', fontWeight: 600 }}>
              {sqlError}
            </div>
          )}

          {sqlResult && (
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--accent-emerald)', marginBottom: '10px' }}>
                ✓ {sqlResult.command} returned {sqlResult.rowCount} rows in {sqlResult.durationMs} ms
              </div>
              <div className="table-container">
                <table className="tl-table">
                  <thead>
                    <tr>
                      {sqlResult.columns.map((c) => <th key={c}>{c}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {sqlResult.rows.map((r, i) => (
                      <tr key={i}>
                        {sqlResult.columns.map((c) => (
                          <td key={c}>{typeof r[c] === 'object' ? JSON.stringify(r[c]) : String(r[c] ?? '')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {subView === 'schema' && (
        <div className="card card-pad">
          <div className="admin-toolbar">
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>PostgreSQL DDL Schema (`server/schema.sql`)</h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Complete relational schema & Anvi Super Admin seed ready for your teammate's PostgreSQL backend.
              </p>
            </div>
            <button className="btn btn-primary btn-sm" onClick={handleDownloadSchema}>
              <Download size={14} /> Download schema.sql
            </button>
          </div>
          <pre className="admin-ddl-box">{schemaSql}</pre>
        </div>
      )}

      {subView === 'connection' && (
        <div className="admin-grid-2">
          <div className="card card-pad">
            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>Teammate PostgreSQL Backend & Endpoint Configuration</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>
              Point the Admin Portal directly to your teammate&apos;s Express + PostgreSQL REST server URL and save PostgreSQL metadata.
            </p>

            <form onSubmit={handleSaveConnection}>
              <div className="form-group">
                <label className="form-label">Backend REST API Base URL</label>
                <input
                  className="form-control"
                  value={apiBaseInput}
                  onChange={(e) => setApiBaseInput(e.target.value)}
                  placeholder="/api or http://localhost:5000/api"
                />
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Use <code>/api</code> for local proxy, or enter your teammate&apos;s backend URL (e.g. <code>http://192.168.1.25:5000/api</code>).
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">PostgreSQL Host</label>
                  <input className="form-control" value={pgForm.host} onChange={(e) => setPgForm({ ...pgForm, host: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Port</label>
                  <input type="number" className="form-control" value={pgForm.port} onChange={(e) => setPgForm({ ...pgForm, port: e.target.value })} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Database Name</label>
                  <input className="form-control" value={pgForm.database} onChange={(e) => setPgForm({ ...pgForm, database: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">DB Username</label>
                  <input className="form-control" value={pgForm.user} onChange={(e) => setPgForm({ ...pgForm, user: e.target.value })} />
                </div>
              </div>

              <button type="submit" className="btn btn-primary">Save Connection & Test API</button>
            </form>
          </div>

          <div className="card card-pad" style={{ background: '#f8fafc', borderLeft: '4px solid var(--primary-blue)', height: 'fit-content' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <Database size={18} color="var(--primary-blue)" />
              <h3 style={{ fontSize: '16px', fontWeight: 800 }}>PostgreSQL &amp; Security Architecture</h3>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '14px' }}>
              Accounts, bcrypt password hashes, catalogs, sealed quotations, Escrow orders, and audit logs persist in PostgreSQL (<code>server/schema.sql</code>).
            </p>

            <div style={{ background: 'white', border: '1px solid var(--border-light)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', fontSize: '12px', marginBottom: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Live API Readiness Endpoints:</span>
              <div style={{ fontWeight: 700, marginTop: '4px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <a href={`${getAdminApiBase()}/health`} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-blue)' }}>
                  /api/health →
                </a>
                <a href={`${getAdminApiBase()}/ready`} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-blue)' }}>
                  /api/ready →
                </a>
              </div>
            </div>

            <div style={{ background: 'white', border: '1px solid var(--border-light)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Active Database Engine:</span>
              <div style={{ fontWeight: 700, marginTop: '4px', color: 'var(--primary-navy)' }}>
                {pgInfo?.targetDialect || 'PostgreSQL'} · {pgForm.host}:{pgForm.port}/{pgForm.database}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
