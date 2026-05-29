
'use client';
import React, { useState, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { useAppContext } from '@/contexts/app-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Search, MoreVertical, Pencil, Trash2, Download } from 'lucide-react';
import { Product } from '@/lib/types';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EditProductModal } from './edit-product-modal';
import { DeleteProductDialog } from './delete-product-dialog';

interface InventoryModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function InventoryModal({ isOpen, onOpenChange }: InventoryModalProps) {
  const { inventory } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const filteredInventory = useMemo(() => {
    return inventory
      .filter(product => product.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [inventory, searchTerm]);

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
  }

  const handleDelete = (product: Product) => {
    setDeletingProduct(product);
  }

  const exportToPDF = () => {
    const doc = new jsPDF();
    const today = format(new Date(), 'dd/MM/yyyy');
    
    doc.setFontSize(20);
    doc.text('Inventario - Neye', 14, 22);
    doc.setFontSize(12);
    doc.text(`Fecha: ${today}`, 14, 30);
    
    const tableData = inventory.map(product => [
      product.name,
      product.category || 'Sin Categoría',
      `$${product.price.toFixed(2)}`
    ]);

    autoTable(doc, {
      startY: 40,
      head: [['Producto', 'Categoría', 'Precio']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [36, 56, 99] },
    });

    doc.save(`inventario-neye-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };


  return (
    <>
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw] md:w-full">
        <DialogHeader>
          <DialogTitle>Inventario de Productos</DialogTitle>
          <DialogDescription>
            Aquí puedes ver, editar y eliminar los productos de Neye.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-grow">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Buscar producto por nombre..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                />
            </div>
             <Button onClick={exportToPDF} variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Exportar a PDF
            </Button>
        </div>
        <ScrollArea className="h-[60vh]">
          <Table>
            <TableHeader className='sticky top-0 bg-card z-10'>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead className="text-right">Precio</TableHead>
                <TableHead className="w-16 text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInventory.length > 0 ? (
                filteredInventory.map(product => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{product.category}</TableCell>
                    <TableCell className="text-right">${product.price.toFixed(2)}</TableCell>
                    <TableCell className="text-center">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                    <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onClick={() => handleEdit(product)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDelete(product)} className="text-destructive">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Eliminar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                 <TableRow>
                  <TableCell colSpan={4} className="text-center h-24">
                    No se encontraron productos o el inventario está vacío.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </DialogContent>
    </Dialog>
    
    <EditProductModal 
        product={editingProduct} 
        isOpen={!!editingProduct} 
        onOpenChange={(open) => !open && setEditingProduct(null)} 
    />
    
    <DeleteProductDialog
        product={deletingProduct}
        isOpen={!!deletingProduct}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
    />
    </>
  );
}
