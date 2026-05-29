
'use server';

/**
 * @fileOverview An AI agent that suggests new products for Neye store.
 *
 * - suggestNewProducts - A function that suggests new products based on current inventory.
 * - SuggestNewProductsInput - The input type for the suggestNewProducts function.
 * - SuggestNewProductsOutput - The return type for the suggestNewProducts function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestNewProductsInputSchema = z.object({
  currentInventory: z.string().describe('A list of the store\'s current inventory, including names, prices and categories.'),
  salesData: z.string().describe('A summary of recent sales data.'),
});
export type SuggestNewProductsInput = z.infer<typeof SuggestNewProductsInputSchema>;

const SuggestNewProductsOutputSchema = z.object({
  suggestedProducts: z.string().describe('A list of suggested new products to stock for Neye.'),
});
export type SuggestNewProductsOutput = z.infer<typeof SuggestNewProductsOutputSchema>;

export async function suggestNewProducts(input: SuggestNewProductsInput): Promise<SuggestNewProductsOutput> {
  return suggestNewProductsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestNewProductsPrompt',
  input: {schema: SuggestNewProductsInputSchema},
  output: {schema: SuggestNewProductsOutputSchema},
  prompt: `Eres un asistente experto para el dueño de la tienda "Neye". 
  Tu tarea es sugerir nuevos productos para las categorías existentes: Abarrotes, Refrescos y Dulces.

  Inventario Actual: {{{currentInventory}}}
  Datos de Ventas: {{{salesData}}}

  Basado en esta información, ¿qué nuevos productos debería considerar el dueño para aumentar sus ventas?
  Explica por qué cada producto sugerido encajaría bien en las categorías de Abarrotes, Refrescos o Dulces.
  
  Retorna las sugerencias en este formato:
  Producto: [nombre del producto]
  Categoría: [Abarrotes/Refrescos/Dulces]
  Razón: [por qué se sugiere]
`,
});

const suggestNewProductsFlow = ai.defineFlow(
  {
    name: 'suggestNewProductsFlow',
    inputSchema: SuggestNewProductsInputSchema,
    outputSchema: SuggestNewProductsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
