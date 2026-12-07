import Screen from './Screen.jsx'
import LcdScreen from './LcdScreen.jsx'

function TestResult({ r, showScreen }) {
  return (
    <li className="rounded border border-slate-700 p-2">
      <div className={r.passed ? 'text-emerald-400' : 'text-red-400'}>
        {r.passed ? '✓' : '✗'} {r.name}
      </div>
      {r.error && <div className="mt-1 text-red-300">{r.error}</div>}
      {(r.output || r.frame) && (
        <details className="mt-1" open={showScreen}>
          <summary className="cursor-pointer text-xs text-slate-400">{r.frame ? 'Screen and output' : 'Output'}</summary>
          <div className="space-y-2">
            {r.frame && <LcdScreen frame={r.frame} />}
            {r.output && <Screen output={r.output} />}
          </div>
        </details>
      )}
      {r.failures.map((f) => (
        <div key={f.what} className="mt-1 text-xs text-slate-300">
          <div>{f.what}</div>
          <pre className="whitespace-pre-wrap text-emerald-300">expected: {f.expected}</pre>
          <pre className="whitespace-pre-wrap text-red-300">actual: {f.actual}</pre>
        </div>
      ))}
    </li>
  )
}

export default function OutputPanel({ result }) {
  return (
    <section aria-label="Results" aria-live="polite" className="h-[30%] min-h-24 shrink-0 overflow-y-auto md:h-[min(14rem,35%)] md:min-h-0 border-t border-slate-700 bg-slate-950 p-3 font-mono text-sm">
      {!result && <p className="text-slate-400">Press Run to test your program.</p>}
      {result && !result.ok && (
        <p role="alert" className="text-red-400">
          Assembly error: {result.error}
        </p>
      )}
      {result?.ok && (
        <>
          <p className={`mb-2 font-semibold ${result.passed ? 'text-emerald-400' : 'text-amber-300'}`}>
            {result.passed ? 'All tests passed. Well done!' : 'Some tests failed.'}
          </p>
          <ul className="space-y-2">
            {result.results.map((r, i) => (
              <TestResult key={r.name} r={r} showScreen={i === 0} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
