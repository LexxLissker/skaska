import { INestApplicationContext } from '@nestjs/common';
import { GlobalFlag } from '@vendure/common/lib/generated-types';
import {
    CollectionService,
    FacetService,
    FacetValueService,
    ID,
    LanguageCode,
    ProductOptionGroupService,
    ProductOptionService,
    ProductService,
    ProductVariantService,
    RequestContext,
    TaxCategoryService,
} from '@vendure/core';

import {
    ADDON_CATEGORY_ID,
    ADDON_SUBCATEGORY,
    ADDONS,
    buildProducts,
    buildSubDescription,
    BUNDLES,
    CATEGORIES,
    FILLINGS,
    ProductDef,
    toMinorUnits,
    WEIGHT_OPTIONS,
} from '../data/catalog-data';
import { PRODUCT_RECIPES, RECIPES_BY_SLUG } from '../data/product-recipes';

/** Латинизация для slug-ов: Vendure требует уникальный ASCII-slug. */
function slugify(input: string): string {
    const map: Record<string, string> = {
        а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
        й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
        у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
        э: 'e', ю: 'yu', я: 'ya',
    };
    return input
        .toLowerCase()
        .split('')
        .map(ch => map[ch] ?? ch)
        .join('')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

interface FacetValueRefs {
    category: Map<string, ID>;
    /** Ключ — `${categoryId}:${subIndex}`. */
    subcategory: Map<string, ID>;
    filling: Map<string, ID>;
}

export async function seedCatalog(app: INestApplicationContext, ctx: RequestContext): Promise<void> {
    const facetService = app.get(FacetService);
    const facetValueService = app.get(FacetValueService);
    const collectionService = app.get(CollectionService);
    const productService = app.get(ProductService);
    const productVariantService = app.get(ProductVariantService);
    const taxCategoryService = app.get(TaxCategoryService);

    const taxCategories = await taxCategoryService.findAll(ctx, {});
    const taxCategoryId = taxCategories.items[0].id;

    const refs = await seedFacets(ctx, facetService, facetValueService);
    await seedCollections(ctx, collectionService, refs);

    // ─── Товары категорий ─────────────────────────────────────────────────────
    const products = buildProducts();
    let created = 0;

    for (const def of products) {
        await upsertCatalogProduct(app, ctx, refs, def, taxCategoryId);
        created++;
        if (created % 20 === 0) console.log(`    … ${created}/${products.length} товаров`);
    }

    // ─── Гастролавка: дополнения без опций ────────────────────────────────────
    for (const addon of ADDONS) {
        const subIndex = ADDON_SUBCATEGORY[addon.id] ?? 0;
        const facetValueIds = [
            refs.category.get(ADDON_CATEGORY_ID),
            refs.subcategory.get(`${ADDON_CATEGORY_ID}:${subIndex}`),
        ].filter((id): id is ID => id != null);

        const product = await productService.create(ctx, {
            facetValueIds,
            translations: [
                {
                    languageCode: LanguageCode.ru,
                    name: addon.name,
                    slug: slugify(addon.name),
                    description: 'Дополнение к основным блюдам из «Гастролавки».',
                },
            ],
            customFields: { categoryCode: ADDON_CATEGORY_ID, filling: null },
        });

        await productVariantService.create(ctx, [
            {
                productId: product.id,
                // Артикул `addon-<id>` — по нему конфигуратор находит вариант
                // для блока «С чем подать?».
                sku: `addon-${addon.id}`,
                price: toMinorUnits(addon.price),
                taxCategoryId,
                optionIds: [],
                stockOnHand: 100,
                trackInventory: GlobalFlag.FALSE,
                translations: [{ languageCode: LanguageCode.ru, name: addon.name }],
            },
        ]);
    }

    // ─── Наборы для дома ──────────────────────────────────────────────────────
    // На главной это отдельная лента с кнопкой «В корзину», поэтому наборы —
    // обычные товары без опций, а не витринная заглушка.
    for (const bundle of BUNDLES) {
        const product = await productService.create(ctx, {
            facetValueIds: [],
            translations: [
                {
                    languageCode: LanguageCode.ru,
                    name: bundle.title,
                    slug: bundle.slug,
                    description: bundle.desc,
                },
            ],
            customFields: { categoryCode: 'bundle', filling: null },
        });

        await productVariantService.create(ctx, [
            {
                productId: product.id,
                sku: bundle.slug,
                price: toMinorUnits(bundle.price),
                taxCategoryId,
                optionIds: [],
                stockOnHand: 100,
                trackInventory: GlobalFlag.FALSE,
                translations: [{ languageCode: LanguageCode.ru, name: bundle.title }],
            },
        ]);
    }

    console.log(`  ✓ товаров: ${products.length} + ${ADDONS.length} дополнений + ${BUNDLES.length} набора`);
}

export async function upsertCatalogProduct(
    app: INestApplicationContext,
    ctx: RequestContext,
    refs: FacetValueRefs,
    def: ProductDef,
    taxCategoryId: ID,
): Promise<void> {
    const productService = app.get(ProductService);
    const productVariantService = app.get(ProductVariantService);
    const optionGroupService = app.get(ProductOptionGroupService);
    const optionService = app.get(ProductOptionService);
    const category = CATEGORIES.find(c => c.id === def.categoryId)!;

    const facetValueIds = [
        refs.category.get(def.categoryId),
        refs.subcategory.get(`${def.categoryId}:${def.subcategory}`),
        refs.filling.get(def.filling),
    ].filter((id): id is ID => id != null);

    const recipe = RECIPES_BY_SLUG.get(def.slug);
    const input = {
        facetValueIds,
        translations: [
            {
                languageCode: LanguageCode.ru,
                name: def.name,
                slug: def.slug,
                description: recipe ? 'Замороженный полуфабрикат ручной лепки.' : category.desc,
            },
        ],
        customFields: { categoryCode: def.categoryId, filling: def.filling },
    };
    const existing = await productService.findOneBySlug(ctx, def.slug);
    if (existing) {
        if ((existing.customFields as { categoryCode?: string }).categoryCode !== def.categoryId) {
            throw new Error(`Карточка ${def.slug} уже используется другой категорией.`);
        }
        await productService.update(ctx, { ...input, id: existing.id, enabled: true });
        const variants = await productVariantService.findAll(ctx, {
            filter: { sku: { in: [`${def.slug}-500`, `${def.slug}-1000`] } },
            take: 2,
        });
        await productVariantService.update(ctx, variants.items.map(variant => ({
            id: variant.id,
            translations: [{
                languageCode: LanguageCode.ru,
                name: `${def.name}, ${variant.sku.endsWith('-1000') ? '1 кг' : '0.5 кг'}`,
            }],
        })));
        return;
    }
    const product = await productService.create(ctx, input);

    // Вариантами остаётся только вес — остальные опции живут
    // как custom fields на позиции заказа (см. ProductConfiguratorPlugin).
    const group = await optionGroupService.create(ctx, {
        code: `${def.slug}-weight`,
        translations: [{ languageCode: LanguageCode.ru, name: 'Вес' }],
    });

    const optionIds: Record<string, ID> = {};
    for (const weight of WEIGHT_OPTIONS) {
        const option = await optionService.create(ctx, group.id, {
            code: `${def.slug}-${weight.id}`,
            translations: [{ languageCode: LanguageCode.ru, name: weight.label }],
        });
        optionIds[weight.id] = option.id;
    }

    await productService.addOptionGroupToProduct(ctx, product.id, group.id);

    await productVariantService.create(ctx, [
        {
            productId: product.id,
            sku: `${def.slug}-500`,
            price: toMinorUnits(def.price500),
            taxCategoryId,
            optionIds: [optionIds['500']],
            stockOnHand: 100,
            trackInventory: GlobalFlag.FALSE,
            translations: [{ languageCode: LanguageCode.ru, name: `${def.name}, 0.5 кг` }],
        },
        {
            productId: product.id,
            sku: `${def.slug}-1000`,
            price: toMinorUnits(def.price1000),
            taxCategoryId,
            optionIds: [optionIds['1000']],
            stockOnHand: 100,
            trackInventory: GlobalFlag.FALSE,
            translations: [{ languageCode: LanguageCode.ru, name: `${def.name}, 1 кг` }],
        },
    ]);
}

export async function readCatalogFacetRefs(
    app: INestApplicationContext,
    ctx: RequestContext,
): Promise<FacetValueRefs> {
    const facetService = app.get(FacetService);
    const facetValueService = app.get(FacetValueService);
    const category = await facetService.findByCode(ctx, 'category', LanguageCode.ru);
    const subcategory = await facetService.findByCode(ctx, 'subcategory', LanguageCode.ru);
    const filling = await facetService.findByCode(ctx, 'filling', LanguageCode.ru);
    if (!category || !subcategory || !filling) {
        throw new Error('В базе отсутствуют фасеты каталога. Сначала заполните пустую базу.');
    }

    const categories = await facetValueService.findByFacetId(ctx, category.id);
    const subcategories = await facetValueService.findByFacetId(ctx, subcategory.id);
    const fillings = await facetValueService.findByFacetId(ctx, filling.id);
    const refs: FacetValueRefs = {
        category: new Map(categories.map(value => [value.code, value.id])),
        subcategory: new Map(subcategories.map(value => [value.code.replace('-sub-', ':'), value.id])),
        filling: new Map(fillings.map(value => [value.name, value.id])),
    };
    for (const name of new Set(PRODUCT_RECIPES.map(recipe => recipe.filling))) {
        if (refs.filling.has(name)) continue;
        const value = await facetValueService.create(ctx, filling, {
            facetId: filling.id,
            code: slugify(name),
            translations: [{ languageCode: LanguageCode.ru, name }],
        });
        refs.filling.set(name, value.id);
    }
    return refs;
}

async function seedFacets(
    ctx: RequestContext,
    facetService: FacetService,
    facetValueService: FacetValueService,
): Promise<FacetValueRefs> {
    const refs: FacetValueRefs = { category: new Map(), subcategory: new Map(), filling: new Map() };

    const categoryFacet = await facetService.create(ctx, {
        code: 'category',
        isPrivate: false,
        translations: [{ languageCode: LanguageCode.ru, name: 'Категория' }],
    });
    const subcategoryFacet = await facetService.create(ctx, {
        code: 'subcategory',
        isPrivate: false,
        translations: [{ languageCode: LanguageCode.ru, name: 'Подкатегория' }],
    });
    const fillingFacet = await facetService.create(ctx, {
        code: 'filling',
        isPrivate: false,
        translations: [{ languageCode: LanguageCode.ru, name: 'Начинка' }],
    });

    for (const cat of CATEGORIES) {
        const value = await facetValueService.create(ctx, categoryFacet, {
            facetId: categoryFacet.id,
            code: cat.id,
            translations: [{ languageCode: LanguageCode.ru, name: cat.name }],
        });
        refs.category.set(cat.id, value.id);

        // Подкатегории повторяются между категориями («Классика» есть
        // и у пельменей, и у хинкали), поэтому код включает id категории.
        for (const [i, sub] of cat.subs.entries()) {
            const subValue = await facetValueService.create(ctx, subcategoryFacet, {
                facetId: subcategoryFacet.id,
                code: `${cat.id}-sub-${i}`,
                translations: [{ languageCode: LanguageCode.ru, name: sub }],
            });
            refs.subcategory.set(`${cat.id}:${i}`, subValue.id);
        }
    }

    for (const filling of new Set([...FILLINGS, ...PRODUCT_RECIPES.map(recipe => recipe.filling)])) {
        const value = await facetValueService.create(ctx, fillingFacet, {
            facetId: fillingFacet.id,
            code: slugify(filling),
            translations: [{ languageCode: LanguageCode.ru, name: filling }],
        });
        refs.filling.set(filling, value.id);
    }

    console.log('  ✓ фасеты: категория, подкатегория, начинка');
    return refs;
}

function facetValueFilter(facetValueIds: ID[], combineWithAnd: boolean) {
    return {
        code: 'facet-value-filter',
        arguments: [
            { name: 'facetValueIds', value: JSON.stringify(facetValueIds.map(String)) },
            { name: 'containsAny', value: 'false' },
            { name: 'combineWithAnd', value: String(combineWithAnd) },
        ],
    };
}

async function seedCollections(
    ctx: RequestContext,
    collectionService: CollectionService,
    refs: FacetValueRefs,
): Promise<void> {
    for (const cat of CATEGORIES) {
        const categoryValueId = refs.category.get(cat.id)!;

        const collection = await collectionService.create(ctx, {
            isPrivate: false,
            filters: [facetValueFilter([categoryValueId], true)],
            translations: [
                {
                    languageCode: LanguageCode.ru,
                    name: cat.name,
                    slug: cat.id,
                    description: cat.desc,
                },
            ],
        });

        for (const [i, sub] of cat.subs.entries()) {
            const subValueId = refs.subcategory.get(`${cat.id}:${i}`)!;
            await collectionService.create(ctx, {
                isPrivate: false,
                parentId: collection.id,
                // Товар должен иметь и категорию, и подкатегорию — отсюда combineWithAnd.
                filters: [facetValueFilter([categoryValueId, subValueId], true)],
                translations: [
                    {
                        languageCode: LanguageCode.ru,
                        name: sub,
                        slug: `${cat.id}-${slugify(sub)}`,
                        description: buildSubDescription(cat, sub),
                    },
                ],
            });
        }
    }

    console.log(`  ✓ коллекции: ${CATEGORIES.length} категорий с подкатегориями`);
}
