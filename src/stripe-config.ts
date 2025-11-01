export interface Product {
  id: string;
  priceId: string;
  name: string;
  description: string;
  mode: 'payment' | 'subscription';
  price?: number;
  currency?: string;
}

export const products: Product[] = [
  {
    id: 'prod_Sj3cVh2AqF7fqR',
    priceId: 'price_1RnbVXBHrd8gJAhPPgvfU828',
    name: 'DTF Sheet {0.10m} 560*100mm',
    description: 'Transfers sheet 560x100mm',
    mode: 'payment',
    price: 1.00,
    currency: 'GBP'
  },
  {
    id: 'prod_SjNb35aqCjtqpZ',
    priceId: 'price_1RnuqXBHrd8gJAhP87BfxCoo',
    name: 'DTF Sheet {0.20m} 560*200mm',
    description: 'Transfers sheet 560x200mm',
    mode: 'payment',
    price: 2.00,
    currency: 'GBP'
  },
  {
    id: 'prod_Sj3ZBfP9tGxHCo',
    priceId: 'price_1RnbSJBHrd8gJAhP9L3cOlrO',
    name: 'DTF Sheet {0.25m} 560*250mm',
    description: 'Transfers sheet 560x250mm',
    mode: 'payment',
    price: 2.50,
    currency: 'GBP'
  },
  {
    id: 'prod_Sj3Z5bZdvIkV9g',
    priceId: 'price_1RnbSFBHrd8gJAhPqjHveOTq',
    name: 'DTF Sheet {0.35m} 560*350mm',
    description: 'Transfers sheet 560x350mm',
    mode: 'payment',
    price: 3.50,
    currency: 'GBP'
  },
  {
    id: 'prod_Sj3ZCD5Da7OHHQ',
    priceId: 'price_1RnbSLBHrd8gJAhP9bbv6zel',
    name: 'DTF Sheet {0.5m} 560*500mm',
    description: 'Transfers sheet 560x500mm',
    mode: 'payment',
    price: 4.00,
    currency: 'GBP'
  },
  {
    id: 'prod_Sj3ZpYdoiVwPsz',
    priceId: 'price_1RnbSUBHrd8gJAhPbi7oTi0G',
    name: 'DTF Sheet {1m} 560*1000mm',
    description: 'Transfers sheet 560x1000mm',
    mode: 'payment',
    price: 6.55,
    currency: 'GBP'
  },
  {
    id: 'prod_Sj3Znm3kETvQsr',
    priceId: 'price_1RnbSRBHrd8gJAhPdjh4LwFV',
    name: 'DTF Sheet {2m} 560*2000mm',
    description: 'Transfers sheet 560x2000mm',
    mode: 'payment',
    price: 13.10,
    currency: 'GBP'
  },
  {
    id: 'prod_Sj3ZgI42b6CA5y',
    priceId: 'price_1RnbSNBHrd8gJAhPsPdUFj74',
    name: 'DTF Sheet {3m} 560*3000mm',
    description: 'Transfers sheet 560x3000mm',
    mode: 'payment',
    price: 19.65,
    currency: 'GBP'
  }
];

export const getProductById = (id: string): Product | undefined => {
  return products.find(product => product.id === id);
};

export const getProductByPriceId = (priceId: string): Product | undefined => {
  return products.find(product => product.priceId === priceId);
};