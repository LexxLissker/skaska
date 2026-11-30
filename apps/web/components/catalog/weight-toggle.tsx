'use client';

/**
 * Переключатель веса из макета: пилюля-дорожка, по которой ездит круглая
 * золотая шайба. Активная сторона показывает вес внутри шайбы, неактивная —
 * только цифру приглушённым цветом.
 *
 * Обе половины по 34px. Золотая шайба — 40px: она намеренно выше дорожки
 * (32px) и немного заходит на соседнюю неактивную половину.
 */
export function WeightToggle({
    value,
    onChange,
    pieces = false,
}: {
    pieces?: boolean;
    value: '500' | '1000';
    onChange: (weight: '500' | '1000') => void;
}) {
    return (
        <div
            className="relative flex h-8 w-[68px] shrink-0 rounded-full border border-divider bg-surface-2
                lg:h-10 lg:w-full"
            role="radiogroup"
            aria-label="Фасовка"
        >
            {(['500', '1000'] as const).map(option => {
                const active = value === option;
                const label = pieces ? (option === '500' ? '6' : '12') : option === '500' ? '0.5' : '1';

                return (
                    <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={label + (pieces ? ' шт.' : ' кг')}
                        onClick={() => onChange(option)}
                        className="relative flex flex-1 cursor-pointer items-center justify-center"
                    >
                        {active ? (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute left-1/2 top-1/2 z-[2] flex
                                    h-10 w-10 -translate-x-1/2 -translate-y-1/2 flex-col items-center
                                    justify-center rounded-full border-2 border-surface bg-accent
                                    text-bg shadow-[0_4px_14px_rgba(0,0,0,0.45)] lg:h-12 lg:w-12"
                            >
                                <span className="text-[11px] font-bold leading-[1.1] lg:text-[14px]">{label}</span>
                                <span className="text-[7.5px] font-medium leading-none opacity-70 lg:text-[9px]">
                                    {pieces ? 'шт.' : 'кг'}
                                </span>
                            </span>
                        ) : (
                            <span className="pointer-events-none text-[11px] text-[#a5b8de] lg:text-[14px]">
                                {label}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
