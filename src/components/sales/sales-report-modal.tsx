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
import { Download, Trash2 } from 'lucide-react';
import type { CompletedSale } from '@/lib/types';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';

interface SalesReportModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

type AggregatedItem = {
    name: string;
    price: number;
    quantity: number;
    subtotal: number;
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
                subtotal: item.subtotal
            };
        }
      });
    });

    const totalSales = Object.values(itemsMap).reduce((sum, item) => sum + item.subtotal, 0);
    const sortedItems = Object.values(itemsMap).sort((a, b) => b.subtotal - a.subtotal);

    return { totalSales, sortedItems };
}


export function SalesReportModal({ isOpen, onOpenChange }: SalesReportModalProps) {
  const { completedSales, clearCompletedSales } = useAppContext();
  const reportData = useMemo(() => processSalesData(completedSales), [completedSales]);
  const [isAlertOpen, setAlertOpen] = useState(false);

  const exportToPDF = () => {
    const doc = new jsPDF();
    const today = format(new Date(), 'dd/MM/yyyy');
    
    doc.setFontSize(20);
    doc.text('Tienda "Neye"', 14, 22);
    doc.setFontSize(12);
    doc.text(`Reporte de Ventas - ${today}`, 14, 30);
    doc.setFontSize(14);
    doc.text(`Venta Total: $${reportData.totalSales.toFixed(2)}`, 14, 40);

    const tableData = reportData.sortedItems.map(item => [
        item.name,
        `$${item.price.toFixed(2)}`,
        item.quantity,
        `$${item.subtotal.toFixed(2)}`
    ]);

    autoTable(doc, {
        startY: 50,
        head: [['Producto', 'Precio Unit.', 'Cant. Vendida', 'Total']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [36, 56, 99] }, // Primary color
    });

    doc.save(`reporte-ventas-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const handleClearReport = () => {
    clearCompletedSales();
    setAlertOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Reporte de Ventas</DialogTitle>
          <DialogDescription>
            Resumen de productos vendidos y total recaudado.
          </DialogDescription>
        </DialogHeader>
        
        {completedSales.length > 0 ? (
          <div className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle className="text-3xl text-right">
                  Venta Total: ${reportData.totalSales.toFixed(2)}
                </CardTitle>
              </CardHeader>
            </Card>
            <ScrollArea className="h-[55vh]">
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead className="text-right">Precio Unit.</TableHead>
                        <TableHead className="text-right">Cant. Vendida</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {reportData.sortedItems.map(item => (
                        <TableRow key={item.name}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell className="text-right">${item.price.toFixed(2)}</TableCell>
                            <TableCell className="text-right">{item.quantity}</TableCell>
                            <TableCell className="text-right">${item.subtotal.toFixed(2)}</TableCell>
                        </TableRow>
                        ))}
                    </TableBody>
                </Table>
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
                                Esta acción no se puede deshacer. Esto eliminará permanentemente todas las ventas completadas y reiniciará el reporte.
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
                <p className="text-muted-foreground">No hay ventas completadas para mostrar.</p>
            </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
