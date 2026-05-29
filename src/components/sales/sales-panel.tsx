'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Plus, Minus, X } from 'lucide-react';
import { useAppContext } from '@/contexts/app-context';
import type { Product } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const normalizeString = (str: string) => {
    if (!str) return '';
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function SalesPanel() {
  const { inventory, addItemToSale, saleItems } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState<number | string>(1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (saleItems.length === 0) {
      resetSearch();
    }
  }, [saleItems]);

  const filteredProducts = useMemo(() => {
    if (!searchQuery || selectedProduct) return [];
    
    const normalizedQuery = normalizeString(searchQuery);
    
    return inventory.filter(product =>
      normalizeString(product.name).includes(normalizedQuery)
    ).slice(0, 10);
  }, [searchQuery, inventory, selectedProduct]);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setSearchQuery(product.name);
  };

  const handleAddToSale = () => {
    if (selectedProduct && Number(quantity) > 0) {
      addItemToSale(selectedProduct, Number(quantity));
      resetSearch();
    }
  };
  
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    if(selectedProduct) {
        setSelectedProduct(null);
    }
  }

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '') {
        setQuantity('');
    } else {
        const numValue = parseInt(value);
        if (!isNaN(numValue) && numValue > 0) {
            setQuantity(numValue);
        }
    }
  }

  const resetSearch = () => {
    setSearchQuery('');
    setSelectedProduct(null);
    setQuantity(1);
    if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.blur();
    }
  };

  const isPopoverOpen = searchQuery.length > 0 && filteredProducts.length > 0 && !selectedProduct;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Registrar Venta</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <label htmlFor="product-search" className="text-sm font-medium">Buscar Producto</label>
            <Popover open={isPopoverOpen}>
                <PopoverTrigger asChild>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            id="product-search"
                            ref={inputRef}
                            placeholder="Escribe el nombre del producto..."
                            value={searchQuery}
                            onChange={handleSearchChange}
                            className="pl-10 pr-10"
                            autoComplete="off"
                        />
                        {searchQuery && (
                            <Button 
                                type="button"
                                variant="ghost" 
                                size="icon" 
                                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground"
                                onClick={resetSearch}
                            >
                                <X className="h-4 w-4" />
                                <span className="sr-only">Limpiar búsqueda</span>
                            </Button>
                        )}
                    </div>
                </PopoverTrigger>
                <PopoverContent 
                    className="w-[--radix-popover-trigger-width] p-0" 
                    align="start"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                >
                    <div className="flex flex-col">
                        {filteredProducts.map(product => (
                        <Button
                            key={product.id}
                            variant="ghost"
                            className="justify-start h-auto py-2"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectProduct(product);
                            }}
                        >
                            <div className='flex flex-col items-start'>
                                <div>{product.name}</div>
                                <div className='text-xs text-muted-foreground'>${product.price.toFixed(2)}</div>
                            </div>
                        </Button>
                        ))}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
        
        {selectedProduct && (
            <div className="p-4 bg-secondary rounded-md space-y-4 animate-in fade-in-50">
                <div className="flex justify-between items-center">
                    <div>
                        <p className="font-semibold text-secondary-foreground">{selectedProduct.name}</p>
                        <p className="text-sm text-muted-foreground">${selectedProduct.price.toFixed(2)} / unidad</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setQuantity(q => Math.max(1, Number(q) - 1))}>
                            <Minus className="h-4 w-4" />
                        </Button>
                        <Input 
                            type="text" 
                            className="w-16 h-8 text-center" 
                            value={quantity}
                            onChange={handleQuantityChange}
                            onBlur={() => {
                                if (quantity === '' || Number(quantity) < 1) {
                                    setQuantity(1);
                                }
                            }}
                        />
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setQuantity(q => Number(q) + 1)}>
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
                 <Button onClick={handleAddToSale} className="w-full" disabled={!quantity || Number(quantity) < 1}>
                    <Plus className="mr-2 h-4 w-4" /> Agregar a la Venta
                </Button>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
