type Ingredient = readonly [name: string, gramsPer100g: number];

export const RECIPE_CATEGORIES = ['pelmeni', 'vareniki', 'hinkali', 'manty'] as const;
type RecipeCategory = (typeof RECIPE_CATEGORIES)[number];

export interface ProductRecipe {
    slug: string;
    name: string;
    filling: string;
    categoryId: RecipeCategory;
    subcategory: number;
    priceIndex: number;
    fillingIngredients: readonly Ingredient[];
    bju: { p: number; f: number; c: number; k: number };
    meat: boolean;
}

// Рабочие рецептуры. Масса теста и начинки указана в граммах на 100 г
// замороженного продукта. КБЖУ оценено по составу сырья и пропорциям замеса.
// Референсы для рецептур:
// https://kmpp.ru/product/pelmeni/pelmeni-domashnie/
// https://narodny-konditer.ru/catalog/domashnyaya-kuhnya/pelmeni-s-kuricej-i-indejkoj/
// https://irkompit.ru/proizvodstvo/polufabrikaty/
// https://zabstol.ru/vareniki/tproduct/867438873282-vareniki-s-tvorogom-i-vishnei
// https://soglasiesk.ru/products/polufabrikaty/hinkali/hinkali-gruzinskie/
// https://hot-fish.ru/catalog/fermerskie_produkty/khinkali_s_syrom_i_gribami_450_g_ferma_na_stole/
// https://toidumanproducts.kz/
export const RECIPE_DOUGH: Record<RecipeCategory, readonly Ingredient[]> = {
    pelmeni: [["мука пшеничная высшего сорта",27],["вода",16.5],["яйцо куриное",3],["соль",0.5]],
    vareniki: [["мука пшеничная высшего сорта",27],["вода",15.5],["яйцо куриное",3],["соль",0.5]],
    hinkali: [["мука пшеничная высшего сорта",28],["вода",18],["соль",0.6]],
    manty: [["мука пшеничная высшего сорта",25],["вода",10.5],["яйцо куриное",3],["соль",0.5]],
};

export const PRODUCT_RECIPES: readonly ProductRecipe[] = [
    {
        slug: 'pelmeni-0', categoryId: 'pelmeni', subcategory: 0, priceIndex: 0,
        name: "Пельмени с говядиной и свининой", filling: "говядиной и свининой",
        fillingIngredients: [["говядина",21],["свинина",20],["лук репчатый",8],["вода",2.5],["соль",1.3],["перец чёрный",0.2]],
        bju: { p: 10.9, f: 7.7, c: 20.0, k: 193 }, meat: true,
    },
    {
        slug: 'pelmeni-1', categoryId: 'pelmeni', subcategory: 1, priceIndex: 1,
        name: "Пельмени с курицей и индейкой", filling: "курицей и индейкой",
        fillingIngredients: [["мясо куриного бедра",22],["мясо бедра индейки",21],["лук репчатый",7],["вода",1.7],["соль",1.1],["перец чёрный",0.2]],
        bju: { p: 11.4, f: 3.9, c: 19.9, k: 160 }, meat: true,
    },
    {
        slug: 'pelmeni-2', categoryId: 'pelmeni', subcategory: 0, priceIndex: 2,
        name: "Пельмени с телятиной", filling: "телятиной",
        fillingIngredients: [["телятина",43],["лук репчатый",7],["вода",1.7],["соль",1.1],["перец чёрный",0.2]],
        bju: { p: 11.9, f: 4.1, c: 19.9, k: 163 }, meat: true,
    },
    {
        slug: 'pelmeni-3', categoryId: 'pelmeni', subcategory: 2, priceIndex: 3,
        name: "Пельмени с шампиньонами", filling: "шампиньонами",
        fillingIngredients: [["шампиньоны",40],["лук репчатый",9],["масло подсолнечное",2.8],["соль",1],["перец чёрный",0.2]],
        bju: { p: 4.5, f: 3.6, c: 21.4, k: 136 }, meat: false,
    },
    {
        slug: 'pelmeni-4', categoryId: 'pelmeni', subcategory: 2, priceIndex: 4,
        name: "Пельмени со шпинатом и сулугуни", filling: "шпинатом и сулугуни",
        fillingIngredients: [["сыр сулугуни",29],["шпинат",19],["лук репчатый",3],["масло подсолнечное",1],["соль",0.8],["перец чёрный",0.2]],
        bju: { p: 9.9, f: 8.1, c: 20.5, k: 194 }, meat: false,
    },
    {
        slug: 'pelmeni-8', categoryId: 'pelmeni', subcategory: 0, priceIndex: 8,
        name: "Пельмени с бараниной", filling: "бараниной",
        fillingIngredients: [["баранина",40],["лук репчатый",10],["вода",1.6],["соль",1.1],["зира",0.2],["перец чёрный",0.1]],
        bju: { p: 10.5, f: 8.7, c: 20.2, k: 201 }, meat: true,
    },
    {
        slug: 'pelmeni-beef', categoryId: 'pelmeni', subcategory: 0, priceIndex: 0,
        name: "Пельмени с говядиной", filling: "говядиной",
        fillingIngredients: [["говядина",43],["лук репчатый",7],["вода",1.6],["соль",1.2],["перец чёрный",0.2]],
        bju: { p: 11.9, f: 5.8, c: 19.9, k: 179 }, meat: true,
    },
    {
        slug: 'vareniki-potato-onion', categoryId: 'vareniki', subcategory: 0, priceIndex: 0,
        name: "Вареники с картофелем и луком", filling: "картофелем и луком",
        fillingIngredients: [["картофель отварной",42],["лук репчатый",8],["масло подсолнечное",2.8],["соль",1.1],["перец чёрный",0.1]],
        bju: { p: 4.1, f: 3.5, c: 27.0, k: 156 }, meat: false,
    },
    {
        slug: 'vareniki-potato-mushroom', categoryId: 'vareniki', subcategory: 0, priceIndex: 3,
        name: "Вареники с картофелем и шампиньонами", filling: "картофелем и шампиньонами",
        fillingIngredients: [["картофель отварной",32],["шампиньоны",13],["лук репчатый",5],["масло подсолнечное",2.8],["соль",1.1],["перец чёрный",0.1]],
        bju: { p: 4.2, f: 3.5, c: 25.5, k: 150 }, meat: false,
    },
    {
        slug: 'vareniki-cottage-cheese', categoryId: 'vareniki', subcategory: 1, priceIndex: 2,
        name: "Вареники с творогом", filling: "творогом",
        fillingIngredients: [["творог 5%",47],["сахар",4],["яйцо куриное",2.8],["соль",0.2]],
        bju: { p: 11.5, f: 3.3, c: 24.5, k: 173 }, meat: false,
    },
    {
        slug: 'vareniki-cherry', categoryId: 'vareniki', subcategory: 2, priceIndex: 4,
        name: "Вареники с вишней", filling: "вишней",
        fillingIngredients: [["вишня без косточек",45],["сахар",7],["крахмал картофельный",2]],
        bju: { p: 3.6, f: 0.8, c: 33.1, k: 154 }, meat: false,
    },
    {
        slug: 'vareniki-curd-cherry', categoryId: 'vareniki', subcategory: 1, priceIndex: 5,
        name: "Вареники с творогом и вишней", filling: "творогом и вишней",
        fillingIngredients: [["творог 5%",30],["вишня без косточек",17],["сахар",5],["крахмал картофельный",2]],
        bju: { p: 8.4, f: 2.2, c: 28.7, k: 168 }, meat: false,
    },
    {
        slug: 'hinkali-0', categoryId: 'hinkali', subcategory: 0, priceIndex: 0,
        name: "Хинкали с говядиной и свининой", filling: "говядиной и свининой",
        fillingIngredients: [["говядина",22],["свинина",17],["лук репчатый",9],["вода",2.2],["кинза",1.5],["соль",1.4],["перец чёрный",0.3]],
        bju: { p: 10.3, f: 6.9, c: 20.9, k: 187 }, meat: true,
    },
    {
        slug: 'hinkali-8', categoryId: 'hinkali', subcategory: 0, priceIndex: 8,
        name: "Хинкали с бараниной", filling: "бараниной",
        fillingIngredients: [["баранина",39],["лук репчатый",9],["вода",2],["кинза",1.5],["соль",1.5],["перец чёрный",0.4]],
        bju: { p: 10.1, f: 8.1, c: 20.9, k: 197 }, meat: true,
    },
    {
        slug: 'hinkali-sulguni', categoryId: 'hinkali', subcategory: 1, priceIndex: 4,
        name: "Хинкали с сулугуни", filling: "сулугуни",
        fillingIngredients: [["сыр сулугуни",49],["сливки 20%",4.3],["перец чёрный",0.1]],
        bju: { p: 13.3, f: 12.0, c: 20.5, k: 243 }, meat: false,
    },
    {
        slug: 'hinkali-3', categoryId: 'hinkali', subcategory: 2, priceIndex: 3,
        name: "Хинкали с шампиньонами", filling: "шампиньонами",
        fillingIngredients: [["шампиньоны",41],["лук репчатый",7],["масло подсолнечное",3.5],["соль",0.9],["кинза",0.8],["перец чёрный",0.2]],
        bju: { p: 4.3, f: 3.9, c: 21.9, k: 140 }, meat: false,
    },
    {
        slug: 'hinkali-mushroom-cheese', categoryId: 'hinkali', subcategory: 2, priceIndex: 5,
        name: "Хинкали с шампиньонами и сулугуни", filling: "шампиньонами и сулугуни",
        fillingIngredients: [["шампиньоны",23],["сыр сулугуни",21],["лук репчатый",6],["масло подсолнечное",2],["соль",1.2],["перец чёрный",0.2]],
        bju: { p: 8.1, f: 7.0, c: 21.4, k: 181 }, meat: false,
    },
    {
        slug: 'manty-8', categoryId: 'manty', subcategory: 0, priceIndex: 8,
        name: "Манты с бараниной и луком", filling: "бараниной и луком",
        fillingIngredients: [["баранина",36],["лук репчатый",23.4],["соль",1.3],["зира",0.15],["перец чёрный",0.15]],
        bju: { p: 9.7, f: 7.9, c: 20.0, k: 190 }, meat: true,
    },
    {
        slug: 'manty-beef', categoryId: 'manty', subcategory: 0, priceIndex: 0,
        name: "Манты с говядиной и луком", filling: "говядиной и луком",
        fillingIngredients: [["говядина",39],["лук репчатый",19],["масло сливочное",1.5],["соль",1.2],["зира",0.2],["перец чёрный",0.1]],
        bju: { p: 11.0, f: 6.6, c: 19.6, k: 182 }, meat: true,
    },
    {
        slug: 'manty-pumpkin', categoryId: 'manty', subcategory: 1, priceIndex: 2,
        name: "Манты с тыквой и луком", filling: "тыквой и луком",
        fillingIngredients: [["тыква",44],["лук репчатый",12],["масло подсолнечное",3.5],["соль",1.2],["зира",0.2],["перец чёрный",0.1]],
        bju: { p: 3.6, f: 4.2, c: 21.8, k: 139 }, meat: false,
    },
    {
        slug: 'manty-beef-pumpkin', categoryId: 'manty', subcategory: 1, priceIndex: 4,
        name: "Манты с говядиной и тыквой", filling: "говядиной и тыквой",
        fillingIngredients: [["говядина",27],["тыква",21],["лук репчатый",10],["масло подсолнечное",1.5],["соль",1.2],["зира",0.2],["перец чёрный",0.1]],
        bju: { p: 8.7, f: 5.4, c: 20.1, k: 164 }, meat: true,
    },
    {
        slug: 'manty-chicken', categoryId: 'manty', subcategory: 2, priceIndex: 1,
        name: "Манты с курицей и луком", filling: "курицей и луком",
        fillingIngredients: [["мясо куриного бедра",39],["лук репчатый",19],["масло сливочное",1.5],["соль",1.2],["зира",0.2],["перец чёрный",0.1]],
        bju: { p: 10.6, f: 5.0, c: 19.6, k: 166 }, meat: true,
    },
];

export const RECIPES_BY_SLUG = new Map(PRODUCT_RECIPES.map(recipe => [recipe.slug, recipe]));
