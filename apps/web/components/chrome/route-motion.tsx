'use client';

import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Animate the committed view, never hold navigation waiting for an exit animation.
export function RouteMotion() {
    const path = usePathname();
    const previous = useRef<{ path: string; catalog: boolean } | null>(null);
    useLayoutEffect(() => {
        const main = document.getElementById('storefront-main');
        if (!main) return;
        const panels = Array.from(main.querySelectorAll<HTMLElement>('[data-catalog-motion]'));
        const last = previous.current;
        previous.current = { path, catalog: panels.length > 0 };
        if (!last || last.path === path || !main.animate ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const targets = last.catalog && panels.length ? panels : [main];
        const animations = targets.map(el => el.animate(
            [{ opacity: 0.45 }, { opacity: 1 }],
            { duration: 240, easing: 'cubic-bezier(.2,.65,.3,1)' },
        ));
        return () => animations.forEach(animation => animation.cancel());
    }, [path]);
    return null;
}
