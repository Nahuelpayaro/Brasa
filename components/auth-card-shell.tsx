import { Flame } from 'lucide-react'

type AuthCardShellProps = {
  tagline: string
  title: string
  children: React.ReactNode
  footer?: React.ReactNode
}

export function AuthCardShell({ tagline, title, children, footer }: AuthCardShellProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-8 w-8 text-primary" aria-hidden />
            <span className="font-headline text-3xl font-extrabold tracking-tighter text-foreground">Brasa</span>
          </div>
          <p className="text-sm text-muted-foreground">{tagline}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h1 className="mb-6 font-headline text-xl font-bold text-foreground">{title}</h1>
          {children}
        </div>

        {footer ? <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </div>
  )
}
