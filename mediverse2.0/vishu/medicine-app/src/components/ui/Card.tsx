import { cn } from '../../lib/utils'

interface CardProps {
  className?: string
  children: React.ReactNode
  onClick?: () => void
  hoverable?: boolean
}

export function Card({ className, children, onClick, hoverable = false }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-slate-900/60 backdrop-blur-sm border border-white/10 rounded-2xl',
        hoverable && 'cursor-pointer transition-all duration-300 hover:border-white/20 hover:bg-slate-800/60 hover:shadow-xl hover:shadow-black/30 hover:-translate-y-0.5',
        className
      )}
    >
      {children}
    </div>
  )
}

interface CardHeaderProps { className?: string; children: React.ReactNode }
export function CardHeader({ className, children }: CardHeaderProps) {
  return <div className={cn('px-6 py-4 border-b border-white/10', className)}>{children}</div>
}

interface CardBodyProps { className?: string; children: React.ReactNode }
export function CardBody({ className, children }: CardBodyProps) {
  return <div className={cn('p-6', className)}>{children}</div>
}
