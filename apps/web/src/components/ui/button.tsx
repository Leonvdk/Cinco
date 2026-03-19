import { cn } from "@/lib/utils";
import { type VariantProps, cva } from "class-variance-authority";
import { forwardRef } from "react";

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium font-mono tracking-wider uppercase transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
	{
		variants: {
			variant: {
				default:
					"bg-primary text-primary-foreground border border-primary hover:bg-primary/90 hover:shadow-[0_0_12px_rgba(255,140,0,0.3)]",
				secondary:
					"bg-secondary text-secondary-foreground border border-surface-border hover:bg-[rgba(255,140,0,0.08)] hover:border-amber-dim",
				outline:
					"border-2 border-amber-dim bg-transparent text-foreground hover:border-primary hover:bg-[rgba(255,140,0,0.06)]",
				ghost:
					"text-muted-foreground hover:bg-[rgba(255,140,0,0.06)] hover:text-foreground",
				destructive:
					"bg-destructive text-destructive-foreground border border-destructive hover:bg-destructive/90 hover:shadow-[0_0_12px_rgba(220,20,60,0.3)]",
			},
			size: {
				default: "h-10 px-4 py-2",
				sm: "h-8 px-3 text-xs",
				lg: "h-12 px-6",
				icon: "h-10 w-10",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

export interface ButtonProps
	extends React.ButtonHTMLAttributes<HTMLButtonElement>,
		VariantProps<typeof buttonVariants> {}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
	({ className, variant, size, ...props }, ref) => {
		return (
			<button
				className={cn(buttonVariants({ variant, size, className }))}
				ref={ref}
				{...props}
			/>
		);
	},
);
Button.displayName = "Button";

export { Button, buttonVariants };
