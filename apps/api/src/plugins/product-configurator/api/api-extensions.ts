import gql from 'graphql-tag';

/**
 * Витрине нужен справочник опций (подписи, подсказки, наценки, поправки к БЖУ),
 * чтобы не дублировать его у себя в коде. Дублирование — прямой путь к тому,
 * что цена на карточке разойдётся с ценой в заказе.
 */
export const shopApiExtensions = gql`
    type ConfiguratorBju {
        protein: Float!
        fat: Float!
        carbs: Float!
        kcal: Float!
    }

    type ConfiguratorChoice {
        id: String!
        label: String!
        "Наценка в минорных единицах (копейках)"
        delta: Int!
        hint: String!
        "Название опции в составе продукта; пустая строка — в состав не входит"
        ingredient: String!
        bju: ConfiguratorBju!
    }

    type ConfiguratorGroup {
        code: String!
        label: String!
        choices: [ConfiguratorChoice!]!
    }

    type ConfiguratorAddon {
        id: String!
        name: String!
        "Цена в минорных единицах (копейках)"
        price: Int!
        productVariantId: ID
    }

    type ConfiguratorRecipe {
        dough: [String!]!
        filling: [String!]!
    }

    type ProductConfigurator {
        groups: [ConfiguratorGroup!]!
        recipe: ConfiguratorRecipe
        "Базовые БЖУ на 100 г товара либо категории"
        baseBju: ConfiguratorBju
        "Дополнения для блока «С чем подать?»"
        addons: [ConfiguratorAddon!]!
    }

    extend type Query {
        """
        Справочник опций конфигуратора. Если передан productId — вернёт также
        базовые БЖУ категории и релевантные дополнения для этого товара.
        """
        productConfigurator(productId: ID): ProductConfigurator!
    }
`;
