import { useEffect, useState } from "react";
import {
  getMovements,
  getProducts,
  type Movement,
  type Product,
} from "@/lib/db";

export function useProducts(): Product[] {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const products = await getProducts();
        if (mounted) setItems(products);
      } catch (error) {
        console.error("Erro ao carregar produtos:", error);
        if (mounted) setItems([]);
      }
    };

    load();
    window.addEventListener("estoque:changed", load);

    return () => {
      mounted = false;
      window.removeEventListener("estoque:changed", load);
    };
  }, []);

  return items;
}

export function useMovements(): Movement[] {
  const [items, setItems] = useState<Movement[]>([]);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const movements = await getMovements();
        if (mounted) setItems(movements);
      } catch (error) {
        console.error("Erro ao carregar movimentacoes:", error);
        if (mounted) setItems([]);
      }
    };

    load();
    window.addEventListener("estoque:changed", load);

    return () => {
      mounted = false;
      window.removeEventListener("estoque:changed", load);
    };
  }, []);

  return items;
}
