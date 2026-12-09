import {
    bootstrapWorker,
    LanguageCode,
    ProductService,
    RequestContextService,
    TaxCategoryService,
    TransactionalConnection,
} from '@vendure/core';

import { buildProducts, CATEGORIES, FILLINGS } from '../data/catalog-data';
import { RECIPE_CATEGORIES, RECIPES_BY_SLUG } from '../data/product-recipes';
import { config } from '../vendure-config';
import { readCatalogFacetRefs, upsertCatalogProduct } from './seed-catalog';

async function run(): Promise<void> {
    const { app } = await bootstrapWorker(config);
    try {
        const ctx = await app.get(RequestContextService).create({
            apiType: 'admin',
            languageCode: LanguageCode.ru,
        });
        await app.get(TransactionalConnection).withTransaction(ctx, async tx => {
            const productService = app.get(ProductService);
            const refs = await readCatalogFacetRefs(app, tx);
            const { items: [taxCategory] } = await app.get(TaxCategoryService).findAll(tx, {});
            if (!taxCategory) throw new Error('В каталоге отсутствует налоговая категория.');

            const products = buildProducts().filter(product => RECIPES_BY_SLUG.has(product.slug));
            for (const product of products) {
                await upsertCatalogProduct(app, tx, refs, product, taxCategory.id);
            }

            // Сохраняем записи и артикулы в истории заказов. Отключаем только
            // исходные заглушки с их старым названием и адресом.
            for (const code of RECIPE_CATEGORIES) {
                const category = CATEGORIES.find(item => item.id === code)!;
                for (const [index, filling] of FILLINGS.entries()) {
                    const slug = `${code}-${index}`;
                    if (RECIPES_BY_SLUG.has(slug)) continue;
                    const product = await productService.findOneBySlug(tx, slug);
                    if (product?.enabled && product.name === `${category.name}, ${filling}`) {
                        await productService.update(tx, { id: product.id, enabled: false });
                    }
                }
            }
        });
        console.log('Рецептурные карточки обновлены.');
    } finally {
        await app.close();
    }
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
