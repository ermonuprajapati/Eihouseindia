import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#0B1528] text-white hover:bg-[#16233B]',
        brand: 'bg-[#172D4D] text-white hover:bg-[#0B1528] shadow-sm',
        primary: 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]',
        heroPrimary: 'bg-white text-[#0B1528] hover:bg-slate-100 font-semibold shadow-md',
        heroOutline: 'border border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white',
        destructive: 'bg-red-700 text-white hover:bg-red-800',
        outline: 'border border-slate-200 bg-white text-[#0B1528] hover:bg-slate-50',
        secondary: 'bg-slate-100 text-[#0B1528] hover:bg-slate-200',
        ghost: 'text-slate-700 hover:bg-slate-100 hover:text-[#0B1528]',
        link: 'text-[#1D4ED8] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 px-3 text-xs',
        lg: 'h-11 px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
