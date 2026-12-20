import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icon';
import { Spinner } from './feedback';

export const buttonVariants = cva('sf-btn', {
  variants: {
    variant: { primary: 'sf-btn-primary', secondary: 'sf-btn-secondary', ghost: 'sf-btn-ghost', danger: 'sf-btn-danger' },
    size: { sm: 'sf-btn-sm', md: '', lg: 'sf-btn-lg' },
    block: { true: 'sf-btn-block' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { icon?: IconName; loading?: boolean; loadingText?: string };

export function Button({ variant, size, block, icon, loading, loadingText, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button" {...rest} disabled={disabled || loading} aria-busy={loading || undefined} data-state={loading ? 'loading' : undefined}
      className={cn(buttonVariants({ variant, size, block }), className)}
    >
      {loading ? <Spinner size={16} /> : icon && <Icon name={icon} />}
      {loading ? (loadingText ?? children) : children}
    </button>
  );
}

export function IconButton({ icon, label, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest} className={cn('sf-iconbtn', className)}>
      <Icon name={icon} />
    </button>
  );
}
