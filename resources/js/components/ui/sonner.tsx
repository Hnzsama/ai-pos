import { useEffect, useState } from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useAppearance } from '@/hooks/use-appearance';
import { useFlashToast } from '@/hooks/use-flash-toast';

function Toaster({ ...props }: ToasterProps) {
    const { appearance } = useAppearance();
    const [isMobile, setIsMobile] = useState(false);

    useFlashToast();

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 767px)');
        const update = () => setIsMobile(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    return (
        <Sonner
            theme={appearance}
            className="toaster group"
            position={isMobile ? 'top-center' : 'bottom-right'}
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    '--success-bg': 'var(--popover)',
                    '--success-text': 'var(--primary)',
                    '--success-border': 'var(--primary)',
                    '--error-bg': 'var(--popover)',
                    '--error-text': 'var(--destructive)',
                    '--error-border': 'var(--destructive)',
                    '--info-bg': 'var(--popover)',
                    '--info-text': 'var(--popover-foreground)',
                    '--info-border': 'var(--border)',
                    '--warning-bg': 'var(--popover)',
                    '--warning-text': 'var(--primary)',
                    '--warning-border': 'var(--primary)',
                } as React.CSSProperties
            }
            toastOptions={{
                classNames: {
                    toast: 'rounded-xl border border-border bg-popover text-popover-foreground shadow-lg',
                    title: 'text-xs font-semibold',
                    description: 'text-[11px] text-muted-foreground',
                    actionButton:
                        'bg-primary text-primary-foreground rounded-lg text-xs font-semibold',
                    cancelButton:
                        'bg-muted text-muted-foreground rounded-lg text-xs font-medium',
                },
            }}
            {...props}
        />
    );
}

export { Toaster };
