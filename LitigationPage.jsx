import { useState, useEffect, useRef } from 'react'
import { litigationAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  Gavel, Scale, ShieldCheck, ShieldX, BookOpenCheck,
  Award, AlertCircle, ChevronDown, ChevronUp, Clock, Play
} from 'lucide-react'
import { PageHeader, StatusBadge, ConfidenceBar, Spinner, EmptyState } from '../components/ui'
import clsx from 'clsx'

function ArgumentCard({ title, icon: Icon, color, data, fields }) {
  const [open, setOpen] = useState(true)
  const colorMap = {
    blue:   { border: 'border-blue-200',   bg: 'bg-blue-50',    icon: 'bg-blue-100 text-blue-600',   header: 'text-blue-900' },
    red:    { border: 'border-red-200',     bg: 'bg-red-50',     icon: 'bg-red-100 text-red-600',     header: 'text-red-900' },
    amber:  { border: 'border-amber-200',   bg: 'bg-amber-50',   icon: 'bg-amber-100 text-amber-600', header: 'text-amber-900' },
    ink:    { border: 'border-ink-200',     bg: 'bg-ink-50',     icon: 'bg-ink-100 text-ink-600',     header: 'text-ink-900' },
  }
  const c = colorMap[color]
  return (
    <div className={clsx('border rounded-2xl overflow-hidden shadow-legal', c.border)}>
      <button
        onClick={() => setOpen(o => !o)}
        className={clsx('w-full flex items-center gap-3 px-5 py-4', c.bg)}
      >
        <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0', c.icon)}>
          <Icon className="w-4 h-4" />
        </div>
        <h3 className={clsx('flex-1 text-left font-display font-semibold text-base', c.header)}>{title}</h3>
        {data?.strength_score != null && (
          <span className="text-xs font-mono text-ink-500">{Math.round(data.strength_score * 100)}% strength</span>
        )}
        {open ? <ChevronUp className="w-4 h-4 text-ink-400" /> : <ChevronDown className="w-4 h-4 text-ink-400" />}
      </button>
      {open && data && (
        <div className="p-5 bg-white space-y-4">
          {fields.map(({ key, label, type }) => {
            const val = data[key]
            if (!val) return null
            return (
              <div key={key}>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1.5 font-body">{label}</p>
                {type === 'list' && Array.isArray(val) ? (
                  <ul className="space-y-1.5">
                    {val.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-ink-700 font-body">
                        <span className="text-gold-400 mt-1">◆</span>{item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-700 font-body leading-relaxed">{val}</p>
                )}
              </div>
            )
          })}
          {data.strength_score != null && (
            <ConfidenceBar score={data.strength_score} label="Case Strength" />
          )}
          {data.citations?.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1.5 font-body">Citations</p>
              <div className="flex flex-wrap gap-1.5">
                {data.citations.map((c, i) => (
                  <span key={i} className="px-2.5 py-0.5 bg-gold-50 border border-gold-200 text-gold-800 text-xs font-body rounded-md">{c}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function JudgmentBanner({ judgment }) {
  const isPlaintiff = judgment.winner?.toLowerCase() === 'plaintiff'
  const isDefendant = judgment.winner?.toLowerCase() === 'defendant'

  return (
    <div className={clsx(
      'rounded-2xl border-2 overflow-hidden shadow-legal-lg animate-fade-in',
      isPlaintiff ? 'border-blue-300 bg-gradient-to-br from-blue-50 to-white'
      : isDefendant ? 'border-red-300 bg-gradient-to-br from-red-50 to-white'
      : 'border-ink-300 bg-gradient-to-br from-ink-50 to-white'
    )}>
      <div className={clsx(
        'px-6 py-5 flex items-center gap-4',
        isPlaintiff ? 'bg-blue-100/60' : isDefendant ? 'bg-red-100/60' : 'bg-ink-100/60'
      )}>
        <div className={clsx(
          'w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0',
          isPlaintiff ? 'bg-blue-200' : isDefendant ? 'bg-red-200' : 'bg-ink-200'
        )}>
          <Gavel className={clsx('w-7 h-7', isPlaintiff ? 'text-blue-700' : isDefendant ? 'text-red-700' : 'text-ink-700')} />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-500 font-body mb-0.5">Court Judgment</p>
          <h2 className={clsx(
            'font-display text-2xl font-bold capitalize',
            isPlaintiff ? 'text-blue-900' : isDefendant ? 'text-red-900' : 'text-ink-900'
          )}>
            {judgment.winner === 'undetermined' ? 'Undetermined' : `${judgment.winner} Prevails`}
          </h2>
        </div>
        <div className="ml-auto">
          <ConfidenceBar score={judgment.confidence_score} label={false} />
          <p className="text-xs text-ink-500 font-body text-right mt-1">{Math.round((judgment.confidence_score || 0) * 100)}% confidence</p>
        </div>
      </div>

      <div className="px-6 py-5 space-y-4">
        {judgment.verdict && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1.5 font-body">Verdict</p>
            <p className="text-sm text-ink-800 font-body leading-relaxed">{judgment.verdict}</p>
          </div>
        )}
        {judgment.reasoning && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-1.5 font-body">Judicial Reasoning</p>
            <p className="text-sm text-ink-700 font-body leading-relaxed">{judgment.reasoning}</p>
          </div>
        )}
        {judgment.key_findings?.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400 mb-2 font-body">Key Findings</p>
            <ul className="space-y-1.5">
              {judgment.key_findings.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-ink-700 font-body">
                  <Award className="w-3.5 h-3.5 text-gold-500 flex-shrink-0 mt-0.5" />{f}
                </li>
              ))}
            </ul>
          </div>
        )}
        {judgment.damages_or_relief && judgment.damages_or_relief !== 'N/A' && (
          <div className="p-3 bg-gold-50 border border-gold-200 rounded-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-700 mb-1 font-body">Relief / Damages</p>
            <p className="text-sm text-gold-900 font-body">{judgment.damages_or_relief}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function LitigationPage() {
  const [caseFacts, setCaseFacts] = useState('')
  const [loading, setLoading] = useState(false)
  const [polling, setPolling] = useState(false)
  const [simulation, setSimulation] = useState(null)
  const [history, setHistory] = useState([])
  const pollRef = useRef(null)

  useEffect(() => {
    litigationAPI.list().then(r => setHistory(r.data || [])).catch(console.error)
    return () => clearInterval(pollRef.current)
  }, [])

  async function handleSimulate(e) {
    e.preventDefault()
    if (!caseFacts.trim()) return
    clearInterval(pollRef.current)
    setLoading(true)
    setSimulation(null)

    try {
      const r = await litigationAPI.simulate({ case_facts: caseFacts })
      setSimulation(r.data)
      startPolling(r.data.id)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to start simulation')
      setLoading(false)
    }
  }

  function startPolling(id) {
    setPolling(true)
    pollRef.current = setInterval(async () => {
      try {
        const r = await litigationAPI.result(id)
        setSimulation(r.data)
        if (r.data.status === 'completed' || r.data.status === 'failed') {
          clearInterval(pollRef.current)
          setPolling(false)
          setLoading(false)
          litigationAPI.list().then(r => setHistory(r.data || [])).catch(console.error)
        }
      } catch {
        clearInterval(pollRef.current)
        setPolling(false)
        setLoading(false)
      }
    }, 3000)
  }

  async function loadSimulation(id) {
    try {
      const r = await litigationAPI.result(id)
      setSimulation(r.data)
      setCaseFacts(r.data.case_facts)
    } catch { toast.error('Could not load simulation') }
  }

  const result = simulation?.result

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <PageHeader
        title="Litigation Simulation"
        subtitle="AI courtroom with Plaintiff, Defendant, Evidence, and Judge agents."
      />

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: input + history */}
        <div className="lg:col-span-1 space-y-5">
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-ink-900 mb-4 flex items-center gap-2">
              <Scale className="w-5 h-5 text-gold-500" /> Case Input
            </h2>
            <form onSubmit={handleSimulate} className="space-y-4">
              <div>
                <label className="label">Case Facts</label>
                <textarea
                  className="textarea min-h-[180px]"
                  placeholder="Describe the case facts in detail. Include parties, events, damages, and relevant context..."
                  value={caseFacts}
                  onChange={e => setCaseFacts(e.target.value)}
                  disabled={loading}
                />
              </div>
              <button type="submit" disabled={loading || !caseFacts.trim()} className="btn-gold w-full justify-center">
                {loading
                  ? <><Spinner className="w-4 h-4" /> Simulating…</>
                  : <><Play className="w-4 h-4" /> Run Simulation</>
                }
              </button>
            </form>
            {loading && (
              <div className="mt-4 text-center">
                <p className="text-xs text-ink-400 font-body">Plaintiff → Defendant → Evidence → Judge</p>
              </div>
            )}
          </div>

          {/* History */}
          <div className="card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-ink-100">
              <h3 className="font-display font-semibold text-ink-900">Past Simulations</h3>
            </div>
            <div className="divide-y divide-ink-50 max-h-64 overflow-y-auto">
              {history.length === 0 ? (
                <p className="text-xs text-ink-400 text-center px-4 py-5 font-body">No simulations yet.</p>
              ) : history.map(s => (
                <button
                  key={s.id}
                  onClick={() => loadSimulation(s.id)}
                  className={clsx(
                    'w-full text-left px-4 py-3 hover:bg-ink-50 transition-colors',
                    simulation?.id === s.id && 'bg-gold-50 border-l-2 border-l-gold-400'
                  )}
                >
                  <p className="text-xs text-ink-700 truncate font-body">{s.case_facts?.slice(0, 70)}…</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <StatusBadge status={s.status} />
                    <span className="text-xs text-ink-400 font-body">{new Date(s.created_at).toLocaleDateString()}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: results */}
        <div className="lg:col-span-2 space-y-5">
          {loading && !result && (
            <div className="card p-10 text-center">
              <div className="relative w-14 h-14 mx-auto mb-4">
                <div className="w-14 h-14 rounded-full border-2 border-ink-100" />
                <div className="absolute inset-0 w-14 h-14 rounded-full border-2 border-t-gold-500 animate-spin" />
                <Gavel className="absolute inset-0 m-auto w-5 h-5 text-ink-400" />
              </div>
              <p className="text-sm font-semibold text-ink-700 font-body mb-1">Court is in session…</p>
              <p className="text-xs text-ink-400 font-body">Agents are building their cases and deliberating.</p>
            </div>
          )}

          {result && (
            <div className="space-y-4 animate-fade-in">
              {/* Judgment banner first */}
              {result.judgment && <JudgmentBanner judgment={result.judgment} />}

              {/* Plaintiff */}
              <ArgumentCard
                title="Plaintiff's Case"
                icon={ShieldCheck}
                color="blue"
                data={result.plaintiff}
                fields={[
                  { key: 'opening_statement', label: 'Opening Statement' },
                  { key: 'legal_theory', label: 'Legal Theory' },
                  { key: 'key_arguments', label: 'Key Arguments', type: 'list' },
                  { key: 'relief_sought', label: 'Relief Sought' },
                ]}
              />

              {/* Defendant */}
              <ArgumentCard
                title="Defendant's Defense"
                icon={ShieldX}
                color="red"
                data={result.defendant}
                fields={[
                  { key: 'opening_statement', label: 'Opening Statement' },
                  { key: 'defense_theory', label: 'Defense Theory' },
                  { key: 'key_defenses', label: 'Key Defenses', type: 'list' },
                  { key: 'counter_relief', label: 'Counter Relief' },
                ]}
              />

              {/* Evidence */}
              {result.evidence && (
                <ArgumentCard
                  title="Evidence Analysis"
                  icon={BookOpenCheck}
                  color="amber"
                  data={result.evidence}
                  fields={[
                    { key: 'evidence_summary', label: 'Summary' },
                    { key: 'evidentiary_issues', label: 'Evidentiary Issues', type: 'list' },
                  ]}
                />
              )}
            </div>
          )}

          {!loading && !simulation && (
            <EmptyState
              icon={Gavel}
              title="No simulation yet"
              description="Enter case facts to run an AI-powered courtroom simulation with Plaintiff, Defendant, Evidence, and Judge agents."
            />
          )}
        </div>
      </div>
    </div>
  )
}
