
'use client';
import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { useAppContext } from '@/contexts/app-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Download, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import type { CompletedSale } from '@/lib/types';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible';
import { CATEGORIES } from '@/lib/constants';

interface SalesReportModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

type AggregatedItem = {
    name: string;
    price: number;
    quantity: number;
    subtotal: number;
    category: string;
}

type CategorySummary = {
    name: string;
    total: number;
    items: AggregatedItem[];
}

function processSalesData(completedSales: CompletedSale[]) {
    const itemsMap: { [productId: string]: AggregatedItem } = {};

    completedSales.forEach(sale => {
      sale.items.forEach(item => {
        if (itemsMap[item.productId]) {
            itemsMap[item.productId].quantity += item.quantity;
            itemsMap[item.productId].subtotal += item.subtotal;
        } else {
            itemsMap[item.productId] = {
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                subtotal: item.subtotal,
                category: item.category || CATEGORIES[0]
            };
        }
      });
    });

    const totalSales = Object.values(itemsMap).reduce((sum, item) => sum + item.subtotal, 0);
    
    const categoriesMap: { [cat: string]: CategorySummary } = {};
    Object.values(itemsMap).forEach(item => {
        const cat = item.category || CATEGORIES[0];
        if (!categoriesMap[cat]) {
            categoriesMap[cat] = { name: cat, total: 0, items: [] };
        }
        categoriesMap[cat].total += item.subtotal;
        categoriesMap[cat].items.push(item);
    });

    const sortedCategories = Object.values(categoriesMap).sort((a, b) => b.total - a.total);
    sortedCategories.forEach(cat => cat.items.sort((a, b) => b.subtotal - a.subtotal));

    return { totalSales, sortedCategories };
}


export function SalesReportModal({ isOpen, onOpenChange }: SalesReportModalProps) {
  const { completedSales, clearCompletedSales } = useAppContext();
  const reportData = useMemo(() => processSalesData(completedSales), [completedSales]);
  const [isAlertOpen, setAlertOpen] = useState(false);
  const [openCategories, setOpenCategories] = useState<{ [key: string]: boolean }>({});

  const toggleCategory = (catName: string) => {
    setOpenCategories(prev => ({ ...prev, [catName]: !prev[catName] }));
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    const today = format(new Date(), 'dd/MM/yyyy');
    
    doc.setFontSize(20);
    doc.text('Tienda "Neye"', 14, 22);
    doc.setFontSize(12);
    doc.text(`Reporte de Ventas - ${today}`, 14, 30);
    doc.setFontSize(14);
    doc.text(`Venta Total: $${reportData.totalSales.toFixed(2)}`, 14, 40);

    let startY = 50;

    reportData.sortedCategories.forEach(cat => {
        if (doc.internal.pageSize.getHeight() - startY < 40) {
            doc.addPage();
            startY = 20;
        }
        
        doc.setFontSize(12);
        doc.text(`Categoría: ${cat.name} - Total: $${cat.total.toFixed(2)}`, 14, startY);
        
        const tableData = cat.items.map(item => [
            item.name,
            `$${item.price.toFixed(2)}`,
            item.quantity,
            `$${item.subtotal.toFixed(2)}`
        ]);

        autoTable(doc, {
            startY: startY + 2,
            head: [['Producto', 'Precio Unit.', 'Cant. Vendida', 'Total']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [36, 56, 99] },
        });

        startY = (doc as any).lastAutoTable.finalY + 10;
    });

    doc.save(`reporte-ventas-neye-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const handleClearReport = () => {
    clearCompletedSales();
    setAlertOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Reporte de Ventas - Neye</DialogTitle>
          <DialogDescription>
            Resumen de ventas agrupado por categorías (Abarrotes, Refrescos, Dulces).
          </DialogDescription>
        </DialogHeader>
        
        {completedSales.length > 0 ? (
          <div className='space-y-4'>
            <Card className="bg-primary/5">
              <CardHeader className="py-4">
                <CardTitle className="text-3xl text-right font-bold text-primary">
                  Venta Total: ${reportData.totalSales.toFixed(2)}
                </CardTitle>
              </CardHeader>
            </Card>
            
            <ScrollArea className="h-[55vh]">
                <div className="space-y-2 pr-4">
                    {reportData.sortedCategories.map(category => (
                        <Collapsible 
                            key={category.name} 
                            open={openCategories[category.name]} 
                            onOpenChange={() => toggleCategory(category.name)}
                            className="border rounded-lg bg-card"
                        >
                            <CollapsibleTrigger asChild>
                                <Button variant="ghost" className="w-full flex justify-between items-center p-4 hover:bg-muted/50">
                                    <div className="flex items-center gap-2">
                                        {openCategories[category.name] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                        <span className="font-bold text-lg">{category.name}</span>
                                    </div>
                                    <span className="font-semibold text-primary">Total: ${category.total.toFixed(2)}</span>
                                </Button>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="p-2 pt-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                        <TableHead>Producto</TableHead>
                                        <TableHead className="text-right">Precio Unit.</TableHead>
                                        <TableHead className="text-right">Cant.</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {category.items.map(item => (
                                        <TableRow key={item.name}>
                                            <TableCell className="font-medium">{item.name}</TableCell>
                                            <TableCell className="text-right">${item.price.toFixed(2)}</TableCell>
                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                            <TableCell className="text-right font-semibold">${item.subtotal.toFixed(2)}</TableCell>
                                        </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CollapsibleContent>
                        </Collapsible>
                    ))}
                </div>
            </ScrollArea>
            
             <DialogFooter className='items-center justify-between w-full flex-row gap-2'>
                <AlertDialog open={isAlertOpen} onOpenChange={setAlertOpen}>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Reiniciar Reporte
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción borrará todas las ventas de Neye guardadas localmente y en la nube. No se puede deshacer.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearReport}>Sí, reiniciar reporte</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                <Button onClick={exportToPDF}>
                    <Download className="mr-2 h-4 w-4" />
                    Exportar a PDF
                </Button>
            </DialogFooter>
          </div>
        ) : (
            <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground italic">No hay ventas registradas en Neye.</p>
            </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
