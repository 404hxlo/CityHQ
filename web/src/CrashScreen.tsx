import { RotateCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { api } from './api';
import { ReportButton } from './Report';
import { Button } from './ui';

const pageName = () => window.location.hash.replace(/^#/, '') || 'home';

/**
 * If a screen breaks, CityHQ shows this across the whole window instead of going blank, with a way
 * back (Reload CityHQ) and a way to tell us (Report a problem). The error also goes into CityHQ's
 * log, so a report's technical details include it.
 */
export class CrashGuard extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const stack = [error.stack, info.componentStack].filter(Boolean).join('\n');
    api.clientError(error.message, stack, pageName()).catch(() => {});
  }

  render() {
    return this.state.error ? <CrashScreen error={this.state.error} /> : this.props.children;
  }
}

function CrashScreen({ error }: { error: Error }) {
  const page = pageName();
  // Home, so a page that breaks every time it opens doesn't come straight back.
  const reload = () => window.location.replace('/');
  return (
    <div className="crash-screen" data-crash="">
      <div className="titlebar titlebar-min"><img src="/logo.svg" alt="" width={18} height={18} /><span>CityHQ</span></div>
      <main className="crash-body">
        <section className="crash-card">
          <h1>CityHQ hit a problem</h1>
          <p className="muted-note">Your server isn&apos;t affected; only this window is. Reload CityHQ to carry on.</p>
          <div className="button-row crash-actions">
            <Button variant="primary" icon={<RotateCw size={15} />} onClick={reload}>Reload CityHQ</Button>
            <ReportButton what={`CityHQ showed "CityHQ hit a problem" on the ${page} page.\n\n${error.message}`} />
          </div>
          <details className="crash-details">
            <summary>What went wrong</summary>
            {/* A stack already starts with the message; an error without one shows just the message. */}
            <pre>{error.stack?.includes(error.message) ? error.stack : `${error.message}\n\n${error.stack || ''}`.trim()}</pre>
          </details>
        </section>
      </main>
    </div>
  );
}

/** A page that breaks on purpose (#crash-check), so the start-up test can see the crash screen work. */
export function CrashCheck(): ReactNode {
  throw new Error('CityHQ is checking its crash screen. This page breaks on purpose.');
}
