import type { ButtonHTMLAttributes } from 'react'

type Variant = 'gold' | 'ghost' | 'tiny'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
}

/** shadcn-style button: one focusable control, variants for the sky HUD. */
export function Button({ variant = 'ghost', className = '', type = 'button', ...props }: ButtonProps) {
  const variantClass = variant === 'gold' ? 'btn btn-gold' : variant === 'tiny' ? 'btn btn-tiny' : 'btn'
  return <button type={type} className={`${variantClass} ${className}`.trim()} {...props} />
}
