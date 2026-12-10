import { cn } from '../../lib/utils'

interface BadgeProps {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'new' | 'trending' | 'emergency' | 'updated'
  size?: 'sm' | 'md'
  pulse?: boolean
  className?: string
  children: React.ReactNode
}

export function Badge({ variant = 'neutral', size = 'sm', pulse = false, className, children }: BadgeProps) {
  const variants = {
    success: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    danger: 'bg-red-500/20 text-red-400 border-red-500/30',
    info: 'bg-sky-500/20 text-sky-400 border-sky-500/30',
    neutral: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
    new: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    trending: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    emergency: 'bg-red-500/20 text-red-300 border-red-500/40',
    updated: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  }

  const sizes = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  }

  return (
    <span className={cn(
      'inline-flex items-center gap-1 font-bold uppercase tracking-wider rounded-full border',
      variants[variant], sizes[size], className
    )}>
      {pulse && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
      {children}
    </span>
  )
}
