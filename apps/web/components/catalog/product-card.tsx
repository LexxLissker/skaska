'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { addToCart } from '@/app/actions/cart';
import type { ProductCard as ProductCardType } from '@/lib/api/catalog';
import { flyToCart } from '@/lib/fly-to-cart';
import { formatAmount } from '@/lib/format';
import { ImagePlaceholder } from './image-placeholder';
import { WeightToggle } from './weight-toggle';

/**
 * Карточка каталога: фото, название, переключатель веса и кнопка добавления
 * с ценой. Товар кладётся в корзину прямо из сетки, без захода в карточку —
 * с настройками по умолчанию.
 */
export function ProductCard({ product, href }: { product: ProductCardType; href: string }) {
    const router = useRouter();
    const [weight, setWeight] = useState<'500' | '1000'>('500');
    const [pending, startTransition] = useTransition();
    const buttonRef = useRef<HTMLButtonElement>(null);

    // У дополнений «Гастролавки» веса нет — обе цены совпадают.
    const hasWeights = !!product.variantIds['1000'] && product.prices['500'] !== product.prices['1000'];
    const pieces = /^menu-v2-(khinkali|manty)-/.test(product.slug);
    const price = product.prices[weight] || product.prices['500'];
    const variantId = product.variantIds[weight] || product.variantIds['500'];

    function add() {
        if (!variantId) return;
        flyToCart(buttonRef.current);
        startTransition(async () => {
            await addToCart(variantId, 1);
            router.refresh();
        });
    }

    return (
        <article className="panel flex flex-col overflow-hidden">
            {product.isAddon ? (
                <button type="button" onClick={add} className="block w-full text-left">
                    <ImagePlaceholder
                        src={product.assetUrl}
                        alt={product.name}
                        className="aspect-square w-full"
                    />
                </button>
            ) : (
                <Link href={href} className="block">
                    <ImagePlaceholder
                        src={product.assetUrl}
                        alt={product.name}
                        className="aspect-square w-full"
                    />
                </Link>
            )}

            <div className="flex min-w-0 flex-col gap-2 px-2 pb-3 pt-2.5 lg:gap-3 lg:px-4 lg:pb-4 lg:pt-3.5">
                {product.isAddon ? (
                    <button type="button" onClick={add} className="text-left">
                        <h3 className="min-h-[34px] text-[13px] font-normal leading-[1.3] text-text lg:min-h-[42px] lg:text-[16px]">
                            {product.name}
                        </h3>
                    </button>
                ) : (
                    <Link href={href}>
                        <h3 className="min-h-[34px] text-[13px] font-normal leading-[1.3] text-text lg:min-h-[42px] lg:text-[16px]">
                            {product.name}
                        </h3>
                    </Link>
                )}

                <div className="-mr-1 flex min-w-0 items-center gap-1 lg:mr-0 lg:grid lg:grid-cols-2 lg:gap-2">
                    {hasWeights && (
                        <div className="shrink-0 lg:min-w-0 lg:w-full">
                            <WeightToggle value={weight} onChange={setWeight} pieces={pieces} />
                        </div>
                    )}

                    {product.slug.startsWith('menu-v2-khanum-') && <span>1 рулет</span>}
                    <button
                        ref={buttonRef}
                        type="button"
                        onClick={add}
                        disabled={pending || !variantId}
                        aria-label={`Добавить в корзину: ${product.name}`}
                        className="btn btn-primary h-8 min-w-0 flex-1 overflow-hidden whitespace-nowrap
                            rounded-full px-1 text-[clamp(11px,3.25vw,13px)] font-semibold lg:h-10
                            lg:w-full lg:px-3 lg:text-[14px]
                            tracking-[-0.02em] tabular-nums disabled:is-disabled"
                    >
                        + {formatAmount(price)} ₽
                    </button>
                </div>
            </div>
        </article>
    );
}
